import 'dart:async';

import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../models/jadwal.dart';
import '../../models/json_utils.dart';
import '../../models/presensi.dart';
import '../../services/api_service.dart';
import '../../services/location_service.dart';
import '../../utils/formatters.dart';
import '../../widgets/common_widgets.dart';

/// Membuat sesi presensi, menampilkan QR dinamis, dan memantau kehadiran.
class SesiPresensiPage extends StatefulWidget {
  const SesiPresensiPage({super.key, required this.jadwal});

  final Jadwal jadwal;

  @override
  State<SesiPresensiPage> createState() => _SesiPresensiPageState();
}

class _SesiPresensiPageState extends State<SesiPresensiPage> {
  SesiPresensi? _sesi;
  List<LogPresensi> _logs = const <LogPresensi>[];

  bool _initializing = true;
  String? _initError;
  bool _canOpenSettings = false;

  bool _closed = false;
  bool _refreshingQr = false;
  bool _closing = false;
  bool _loadingRekap = false;
  String? _rekapError;

  int _secondsLeft = 25;

  Timer? _qrTimer;
  Timer? _rekapTimer;
  Timer? _countdownTimer;

  @override
  void initState() {
    super.initState();
    _startSession();
  }

  @override
  void dispose() {
    _cancelTimers();
    super.dispose();
  }

  void _cancelTimers() {
    _qrTimer?.cancel();
    _rekapTimer?.cancel();
    _countdownTimer?.cancel();
  }

  Future<void> _startSession() async {
    setState(() {
      _initializing = true;
      _initError = null;
      _canOpenSettings = false;
    });

    try {
      final position = await LocationService.getCurrentPosition();
      final data = await ApiService.post(
        '/api/presensi/sesi',
        body: <String, dynamic>{
          'jadwalId': widget.jadwal.id,
          'latKampus': position.latitude,
          'lngKampus': position.longitude,
          'radiusMeter': 30,
        },
      );

      if (!mounted) return;

      final sesiJson = asJsonMap(data['sesi']);

      if (sesiJson == null) {
        throw const ApiException('Respons sesi presensi tidak valid.');
      }

      setState(() {
        _sesi = SesiPresensi.fromJson(sesiJson);
        _closed = false;
      });

      _startTimers();
      await _loadRekap();
    } on LocationException catch (error) {
      if (!mounted) return;
      setState(() {
        _initError = error.message;
        _canOpenSettings = error.canOpenSettings;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _initError = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(
        () => _initError = 'Gagal membuat sesi presensi. Silakan coba lagi.',
      );
    } finally {
      if (mounted) setState(() => _initializing = false);
    }
  }

  void _startTimers() {
    _cancelTimers();

    _updateCountdown();

    // Token QR diperbarui otomatis setiap 20 detik (berlaku 25 detik).
    _qrTimer = Timer.periodic(const Duration(seconds: 20), (_) => _refreshQr());

    // Daftar hadir disegarkan berkala setiap 5 detik.
    _rekapTimer = Timer.periodic(
      const Duration(seconds: 5),
      (_) => _loadRekap(silent: true),
    );

    _countdownTimer = Timer.periodic(
      const Duration(seconds: 1),
      (_) => _updateCountdown(),
    );
  }

  void _updateCountdown() {
    if (!mounted) return;

    final sesi = _sesi;

    if (sesi == null) return;

    final remaining = sesi.expiresAt.difference(DateTime.now()).inSeconds;
    final seconds = remaining.clamp(0, 25).toInt();

    if (seconds != _secondsLeft) {
      setState(() => _secondsLeft = seconds);
    }
  }

  Future<void> _refreshQr({bool manual = false}) async {
    final sesi = _sesi;

    if (sesi == null || _closed || _refreshingQr) return;

    setState(() => _refreshingQr = true);

    try {
      final data = await ApiService.patch(
        '/api/presensi/sesi/${sesi.id}/refresh',
      );

      if (!mounted) return;

      final updated = asJsonMap(data['sesi']);

      if (updated != null) {
        setState(() => _sesi = SesiPresensi.fromJson(updated));
        _updateCountdown();
      }

      if (manual) {
        showAppSnackBar(context, 'QR Code berhasil diperbarui.');
      }
    } on ApiException catch (error) {
      if (!mounted) return;

      if (error.statusCode == 400) {
        _markClosed();
      }

      showAppSnackBar(context, error.message, isError: true);
    } catch (_) {
      if (!mounted) return;
      showAppSnackBar(
        context,
        'Gagal memperbarui QR Code. Periksa koneksi.',
        isError: true,
      );
    } finally {
      if (mounted) setState(() => _refreshingQr = false);
    }
  }

  void _markClosed() {
    _qrTimer?.cancel();
    _countdownTimer?.cancel();

    if (mounted && !_closed) {
      setState(() => _closed = true);
    }
  }

  Future<void> _closeSession() async {
    final sesi = _sesi;

    if (sesi == null || _closed) return;

    final confirmed = await showConfirmDialog(
      context,
      title: 'Tutup sesi presensi',
      message:
          'Setelah ditutup, mahasiswa tidak dapat melakukan presensi lagi. '
          'Lanjutkan?',
      confirmLabel: 'Tutup Sesi',
      destructive: true,
    );

    if (!confirmed || !mounted) return;

    setState(() => _closing = true);

    try {
      await ApiService.patch('/api/presensi/sesi/${sesi.id}/tutup');

      if (!mounted) return;

      _markClosed();
      showAppSnackBar(context, 'Sesi presensi ditutup.');
      await _loadRekap();
    } on ApiException catch (error) {
      if (!mounted) return;
      showAppSnackBar(context, error.message, isError: true);
    } catch (_) {
      if (!mounted) return;
      showAppSnackBar(
        context,
        'Gagal menutup sesi. Periksa koneksi.',
        isError: true,
      );
    } finally {
      if (mounted) setState(() => _closing = false);
    }
  }

  Future<void> _loadRekap({bool silent = false}) async {
    final sesi = _sesi;

    if (sesi == null) return;

    if (!silent) {
      setState(() => _loadingRekap = true);
    }

    try {
      final data = await ApiService.get('/api/presensi/sesi/${sesi.id}/rekap');

      final logs = asJsonMapList(data['logPresensi'])
          .map(LogPresensi.fromJson)
          .toList();

      if (!mounted) return;

      setState(() {
        _logs = logs;
        _rekapError = null;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      if (!silent) setState(() => _rekapError = error.message);
    } catch (_) {
      if (!mounted) return;
      if (!silent) {
        setState(() => _rekapError = 'Gagal memuat daftar hadir.');
      }
    } finally {
      if (mounted && !silent) {
        setState(() => _loadingRekap = false);
      }
    }
  }

  Future<void> _refreshAll() async {
    if (!_closed) await _refreshQr(manual: true);
    await _loadRekap();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Sesi Presensi'),
        actions: <Widget>[
          if (_sesi != null && !_closed)
            IconButton(
              tooltip: 'Tutup sesi',
              onPressed: _closing ? null : _closeSession,
              icon: const Icon(Icons.stop_circle_outlined),
            ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_initializing) {
      return const LoadingView(
        message: 'Mengambil lokasi dan membuat sesi presensi...',
      );
    }

    if (_initError != null) {
      return ErrorView(
        message: _initError!,
        onRetry: _startSession,
        secondaryLabel: _canOpenSettings ? 'Buka Pengaturan Lokasi' : null,
        onSecondary: _canOpenSettings
            ? () async {
                await LocationService.openSettings();
              }
            : null,
      );
    }

    final sesi = _sesi;

    if (sesi == null) {
      return const EmptyStateView(
        title: 'Sesi presensi tidak tersedia',
        description: 'Coba buat sesi kembali.',
        icon: Icons.qr_code_2_rounded,
      );
    }

    return RefreshIndicator(
      onRefresh: _refreshAll,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          _buildQrCard(sesi),
          const SizedBox(height: 16),
          _buildInfoCard(sesi),
          const SizedBox(height: 16),
          _buildAttendanceCard(),
        ],
      ),
    );
  }

  Widget _buildQrCard(SesiPresensi sesi) {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: <Widget>[
            SectionTitle(
              title: 'QR Code Presensi',
              subtitle: 'Tunjukkan QR ini kepada mahasiswa di kelas.',
              trailing: StatusChip(
                status: _closed ? 'DITOLAK' : 'DISETUJUI',
                label: _closed ? 'DITUTUP' : 'AKTIF',
              ),
            ),
            const SizedBox(height: 18),
            if (_closed)
              Container(
                width: 230,
                height: 230,
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: <Widget>[
                    Icon(
                      Icons.lock_clock_rounded,
                      size: 52,
                      color: scheme.onSurfaceVariant,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Sesi ditutup',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              )
            else
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: scheme.outlineVariant),
                ),
                child: QrImageView(
                  data: sesi.tokenDinamis,
                  size: 220,
                  backgroundColor: Colors.white,
                  padding: EdgeInsets.zero,
                ),
              ),
            const SizedBox(height: 14),
            if (!_closed) ...<Widget>[
              Text(
                'Sisa waktu token: $_secondsLeft detik',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: _secondsLeft <= 5 ? scheme.error : scheme.onSurface,
                ),
              ),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: _secondsLeft / 25,
                  minHeight: 8,
                  backgroundColor: scheme.surfaceContainerHighest,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Token diperbarui otomatis setiap 20 detik.',
                style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant),
              ),
            ] else ...<Widget>[
              Text(
                'Presensi untuk sesi ini sudah ditutup.',
                style: TextStyle(color: scheme.onSurfaceVariant),
              ),
            ],
            const SizedBox(height: 18),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              alignment: WrapAlignment.center,
              children: <Widget>[
                if (!_closed)
                  OutlinedButton.icon(
                    onPressed: _refreshingQr
                        ? null
                        : () => _refreshQr(manual: true),
                    icon: _refreshingQr
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.refresh_rounded, size: 18),
                    label: const Text('Perbarui QR'),
                  ),
                if (!_closed)
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: scheme.error,
                      foregroundColor: scheme.onError,
                    ),
                    onPressed: _closing ? null : _closeSession,
                    icon: _closing
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.stop_circle_outlined, size: 18),
                    label: const Text('Tutup Sesi'),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoCard(SesiPresensi sesi) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const SectionTitle(title: 'Informasi Sesi'),
            const SizedBox(height: 8),
            InfoRow(
              icon: Icons.menu_book_rounded,
              label: 'Mata kuliah',
              value:
                  '${widget.jadwal.mataKuliah.kodeMk} · '
                  '${widget.jadwal.mataKuliah.namaMk}',
            ),
            InfoRow(
              icon: Icons.schedule_rounded,
              label: 'Waktu & ruangan',
              value: '${widget.jadwal.waktuLabel} · ${widget.jadwal.ruangan}',
            ),
            InfoRow(
              icon: Icons.groups_2_outlined,
              label: 'Kelas',
              value: widget.jadwal.kelas.label,
            ),
            InfoRow(
              icon: Icons.my_location_rounded,
              label: 'Radius presensi',
              value: '${sesi.radiusMeter} meter dari titik kelas',
            ),
            InfoRow(
              icon: Icons.place_outlined,
              label: 'Koordinat sesi',
              value:
                  '${sesi.latKampus.toStringAsFixed(6)}, '
                  '${sesi.lngKampus.toStringAsFixed(6)}',
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAttendanceCard() {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 8, 8),
            child: SectionTitle(
              title: 'Daftar Hadir',
              subtitle: '${_logs.length} mahasiswa sudah presensi',
              trailing: IconButton(
                tooltip: 'Muat ulang daftar hadir',
                onPressed: _loadingRekap ? null : () => _loadRekap(),
                icon: _loadingRekap
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.refresh_rounded),
              ),
            ),
          ),
          if (_rekapError != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
              child: Text(
                _rekapError!,
                style: TextStyle(fontSize: 12, color: scheme.error),
              ),
            ),
          if (_logs.isEmpty)
            Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: EmptyStateView(
                title: 'Belum ada mahasiswa',
                description: 'Minta mahasiswa memindai QR Code untuk mencatat kehadiran.',
                icon: Icons.how_to_reg_rounded,
              ),
            )
          else
            for (final log in _logs)
              ListTile(
                leading: CircleAvatar(
                  backgroundColor: scheme.primary.withValues(alpha: 0.12),
                  child: Text(
                    log.initials,
                    style: TextStyle(
                      color: scheme.primary,
                      fontWeight: FontWeight.w800,
                      fontSize: 12,
                    ),
                  ),
                ),
                title: Text(
                  log.mahasiswaNama,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                subtitle: Text(
                  '@${log.mahasiswaUsername} · '
                  '${formatClock(log.waktuScan)}',
                  style: TextStyle(
                    fontSize: 12,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                trailing: StatusChip(status: log.status),
              ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 14),
            child: Text(
              'Daftar hadir diperbarui otomatis setiap 5 detik.',
              style: TextStyle(fontSize: 11, color: scheme.outline),
            ),
          ),
        ],
      ),
    );
  }
}
