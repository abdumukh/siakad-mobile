import 'dart:async';
import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/json_utils.dart';
import '../models/user.dart';

/// Error dari API dengan pesan siap ditampilkan ke pengguna.
class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode, this.data = const {}});

  final String message;
  final int? statusCode;
  final Map<String, dynamic> data;

  bool get isUnauthorized => statusCode == 401;

  bool get isConflict => statusCode == 409;

  @override
  String toString() => message;
}

/// Klien HTTP tunggal untuk seluruh aplikasi.
///
/// Menyimpan token JWT di secure storage dan otomatis mengirim header
/// `Authorization: Bearer <token>` pada request terautentikasi.
class ApiService {
  const ApiService._();

  static const String _tokenKey = 'siakad_auth_token';
  static const String _userKey = 'siakad_auth_user';
  static const FlutterSecureStorage _storage = FlutterSecureStorage();

  // ----------------------------------------------------------
  // Sesi
  // ----------------------------------------------------------

  static Future<String?> getToken() => _storage.read(key: _tokenKey);

  static Future<void> saveSession(String token, AppUser user) async {
    await _storage.write(key: _tokenKey, value: token);
    await _storage.write(key: _userKey, value: jsonEncode(user.toJson()));
  }

  static Future<AppUser?> getStoredUser() async {
    final raw = await _storage.read(key: _userKey);

    if (raw == null || raw.isEmpty) return null;

    try {
      final decoded = jsonDecode(raw);
      final map = asJsonMap(decoded);

      return map == null ? null : AppUser.fromJson(map);
    } catch (_) {
      return null;
    }
  }

  static Future<void> clearSession() async {
    await _storage.delete(key: _tokenKey);
    await _storage.delete(key: _userKey);
  }

  // ----------------------------------------------------------
  // HTTP
  // ----------------------------------------------------------

  static Future<Map<String, dynamic>> get(
    String path, {
    Map<String, String>? query,
    bool authenticated = true,
  }) {
    return request('GET', path, query: query, authenticated: authenticated);
  }

  static Future<Map<String, dynamic>> post(
    String path, {
    Map<String, dynamic>? body,
    bool authenticated = true,
  }) {
    return request('POST', path, body: body, authenticated: authenticated);
  }

  static Future<Map<String, dynamic>> patch(
    String path, {
    Map<String, dynamic>? body,
    bool authenticated = true,
  }) {
    return request('PATCH', path, body: body, authenticated: authenticated);
  }

  static Future<Map<String, dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool authenticated = true,
  }) async {
    final baseUri = Uri.parse('${ApiConfig.baseUrl}$path');
    final uri = query == null
        ? baseUri
        : baseUri.replace(
            queryParameters: <String, String>{
              ...baseUri.queryParameters,
              ...query,
            },
          );

    final headers = <String, String>{'Accept': 'application/json'};

    if (body != null) {
      headers['Content-Type'] = 'application/json';
    }

    if (authenticated) {
      final token = await getToken();

      if (token != null && token.isNotEmpty) {
        headers['Authorization'] = 'Bearer $token';
      }
    }

    http.Response response;

    try {
      final request = http.Request(method, uri)..headers.addAll(headers);

      if (body != null) request.body = jsonEncode(body);

      final streamed = await request.send().timeout(ApiConfig.requestTimeout);
      response = await http.Response.fromStream(streamed);
    } on TimeoutException {
      throw const ApiException(
        'Waktu koneksi habis. Pastikan server berjalan dan jaringan stabil.',
      );
    } catch (_) {
      throw ApiException(
        'Tidak dapat terhubung ke server (${ApiConfig.baseUrl}). '
        'Periksa koneksi, base URL, dan apakah backend sudah berjalan.',
      );
    }

    Map<String, dynamic> data = const <String, dynamic>{};

    if (response.body.trim().isNotEmpty) {
      try {
        final decoded = jsonDecode(response.body);
        final map = asJsonMap(decoded);

        if (map != null) data = map;
      } catch (_) {
        // Body bukan JSON; tetap gunakan pesan default.
      }
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return data;
    }

    final message = readNullableString(data, 'message');

    throw ApiException(
      message ?? 'Permintaan gagal (HTTP ${response.statusCode}).',
      statusCode: response.statusCode,
      data: data,
    );
  }

  // ----------------------------------------------------------
  // Auth
  // ----------------------------------------------------------

  /// Login dan simpan token + user. Mengembalikan user yang berhasil masuk.
  static Future<AppUser> login({
    required String username,
    required String password,
    required String deviceId,
  }) async {
    final data = await post(
      '/api/auth/login',
      authenticated: false,
      body: <String, dynamic>{
        'username': username,
        'password': password,
        'deviceId': deviceId,
      },
    );

    final token = readNullableString(data, 'token');
    final userJson = asJsonMap(data['user']);

    if (token == null || userJson == null) {
      throw const ApiException('Respons login dari server tidak valid.');
    }

    final user = AppUser.fromJson(userJson);

    await saveSession(token, user);

    return user;
  }

  static Future<AppUser> me() async {
    final data = await get('/api/auth/me');
    final userJson = asJsonMap(data['user']);

    if (userJson == null) {
      throw const ApiException('Data sesi tidak valid.');
    }

    return AppUser.fromJson(userJson);
  }
}
