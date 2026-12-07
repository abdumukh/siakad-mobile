/// Helper parsing JSON yang aman terhadap nilai null / tipe tak terduga.
typedef JsonMap = Map<String, dynamic>;

JsonMap? asJsonMap(Object? value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);

  return null;
}

List<JsonMap> asJsonMapList(Object? value) {
  if (value is! List) return const <JsonMap>[];

  final result = <JsonMap>[];

  for (final item in value) {
    final map = asJsonMap(item);

    if (map != null) result.add(map);
  }

  return result;
}

String readString(JsonMap json, String key, {String fallback = ''}) {
  final value = json[key];

  return value is String ? value : fallback;
}

String? readNullableString(JsonMap json, String key) {
  final value = json[key];

  if (value is String && value.trim().isNotEmpty) return value;

  return null;
}

int readInt(JsonMap json, String key, {int fallback = 0}) {
  final value = json[key];

  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? fallback;

  return fallback;
}

double readDouble(JsonMap json, String key, {double fallback = 0}) {
  final value = json[key];

  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? fallback;

  return fallback;
}

bool readBool(JsonMap json, String key, {bool fallback = false}) {
  final value = json[key];

  return value is bool ? value : fallback;
}

DateTime? readDateTime(JsonMap json, String key) {
  final raw = readNullableString(json, key);

  if (raw == null) return null;

  return DateTime.tryParse(raw)?.toLocal();
}
