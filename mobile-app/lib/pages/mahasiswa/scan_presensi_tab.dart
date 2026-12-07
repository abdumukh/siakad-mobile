import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../models/json_utils.dart';
import '../../models/user.dart';
import '../../services/api_service.dart';
import '../../services/device_service.dart';
import '../../services/location_service.dart';
import '../../widgets/common_widgets.dart';

class ScanPresensiTab extends StatefulWidget {
  const ScanPresensiTab({super.key, required this.user, required this.active});

  final AppUser user;
  final bool active;

  @override
  State<ScanPresensiTab> createState() => _ScanPresensiTabState();
}

class _ScanPresensiTabState extends State<ScanPresensiTab>
    with AutomaticKeepAliveClientMixin, WidgetsBindingObserver {
  final MobileScannerController _controller = MobileScannerController(
    autoStart: false,
  );

  bool _processing = false;
  String? _lastToken;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _startCamera();
    });
  }

  @override
  void didUpdateWidget(covariant ScanPresensiTab oldWidget) {
    super.didUpdateWidget(oldWidget);

    if (widget.active == oldWidget.active) return;

    if (widget.active) {
      _startCamera();
    } else {
      _controller.stop();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive) {
      _controller.stop();
      return;
    }

    if (state == AppLifecycleState.resumed && widget.active) {
      _startCamera();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller.dispose();
    super.dispose();
  }

  Future<void> _startCamera() async {
    if (!mounted || !widget.active || _lastToken != null) return;

    try {
      await _controller.start();
    } catch (_) {
      // Error ditampilkan oleh errorBuilder MobileScanner.
    }
  }

  Future<void> _resumeScan() async {
    setState(() => _lastToken = null);
    await _startCamera();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_processing) return;

    String? token;

    for (final barcode in capture.barcodes) {
      final raw = barcode.rawValue?.trim();

      if (raw != null && raw.isNotEmpty) {
        token = raw;
        break;
      }
    }

    if (token == null || token == _lastToken) return;

    _handleToken(token);
  }

  Future<void> _handleToken(String token) async {
    setState(() {
      _processing = true;
      _lastToken = token;
    });

    try {
      await _controller.stop();
    } catch (_) {
      // Abaikan: kamera mungkin sudah berhenti.
    }

    try {
      final position = await LocationService.getCurrentPosition();
      final deviceId = await DeviceService.getDeviceId();
      final data = await ApiService.post(
        '/api/presensi/scan',
        body: <String, dynamic>{
          'tokenDinamis': token,
          'latMhs': position.latitude,
          'lngMhs': position.longitude,
          'deviceId': deviceId,
        },
      );

      if (!mounted) return;

      final jarak = readDouble(data, 'jarakMeter');

      await showInfoDialog(
        context,
        title: 'Presensi Berhasil',
        message:
            'Kehadiran Anda telah dicatat.\n\n'
            'Jarak dari titik kelas: ${jarak.toStringAsFixed(1)} meter.',
      );
    } on LocationException catch (error) {
      if (!mounted) return;
      await showInfoDialog(
        context,
        title: 'Lokasi Tidak Terdeteksi',
        message: error.message,
        isError: true,
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      await showInfoDialog(
        context,
        title: 'Presensi Gagal',
        message: error.message,
        isError: true,
      );
    } catch (_) {
      if (!mounted) return;
      await showInfoDialog(
        context,
        title: 'Presensi Gagal',
        message: 'Terjadi kesalahan saat memproses presensi. Coba lagi.',
        isError: true,
      );
    } finally {
      if (mounted) setState(() => _processing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final scheme = Theme.of(context).colorScheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: <Widget>[
        const SectionTitle(
          title: 'Scan QR Presensi',
          subtitle:
              'Arahkan kamera ke QR Code yang ditampilkan dosen di kelas.',
          trailing: StatusChip(status: 'HADIR', label: 'SCAN'),
        ),
        const SizedBox(height: 12),
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: SizedBox(
            height: 380,
            child: Stack(
              fit: StackFit.expand,
              children: <Widget>[
                MobileScanner(
                  controller: _controller,
                  onDetect: _onDetect,
                  errorBuilder: (context, error) {
                    return _CameraErrorView(onRetry: () => _controller.start());
                  },
                ),
                ColoredBox(
                  color: Colors.black.withValues(alpha: 0.16),
                  child: Center(
                    child: Container(
                      width: 240,
                      height: 240,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: Colors.white, width: 3),
                      ),
                    ),
                  ),
                ),
                if (_processing)
                  ColoredBox(
                    color: Colors.black.withValues(alpha: 0.62),
                    child: const Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          CircularProgressIndicator(color: Colors.white),
                          SizedBox(height: 14),
                          Text(
                            'Memproses presensi...',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (!_processing && _lastToken != null)
                  ColoredBox(
                    color: Colors.black.withValues(alpha: 0.68),
                    child: Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          const Icon(
                            Icons.qr_code_scanner_rounded,
                            color: Colors.white,
                            size: 46,
                          ),
                          const SizedBox(height: 10),
                          const Text(
                            'QR sudah diproses',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Tekan tombol di bawah untuk memindai QR berikutnya.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.85),
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(height: 14),
                          FilledButton.icon(
                            onPressed: _resumeScan,
                            icon: const Icon(
                              Icons.camera_alt_rounded,
                              size: 18,
                            ),
                            label: const Text('Scan Lagi'),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                const SectionTitle(title: 'Panduan Presensi'),
                const SizedBox(height: 8),
                _Step(
                  number: '1',
                  text: 'Pastikan GPS aktif dan Anda berada di ruang kelas.',
                ),
                _Step(
                  number: '2',
                  text: 'Izinkan akses kamera saat aplikasi meminta.',
                ),
                _Step(
                  number: '3',
                  text: 'Arahkan kamera ke QR Code dosen hingga terbaca.',
                ),
                _Step(
                  number: '4',
                  text:
                      'Presensi hanya sah jika perangkat sama dengan yang '
                      'terdaftar di akun Anda.',
                ),
                const SizedBox(height: 10),
                Row(
                  children: <Widget>[
                    Icon(
                      Icons.phone_android_rounded,
                      size: 16,
                      color: scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        'Perangkat: ${widget.user.registeredDeviceId == null ? 'belum terikat' : 'terdaftar'}',
                        style: TextStyle(
                          fontSize: 12,
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _CameraErrorView extends StatelessWidget {
  const _CameraErrorView({required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFF111827),
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              const Icon(
                Icons.no_photography_rounded,
                color: Colors.white70,
                size: 46,
              ),
              const SizedBox(height: 10),
              const Text(
                'Kamera tidak dapat dibuka',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Pastikan izin kamera sudah diberikan lewat Pengaturan aplikasi.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.white70, fontSize: 12),
              ),
              const SizedBox(height: 14),
              FilledButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.camera_alt_rounded, size: 18),
                label: const Text('Coba Lagi'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Step extends StatelessWidget {
  const _Step({required this.number, required this.text});

  final String number;
  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            width: 22,
            height: 22,
            decoration: BoxDecoration(
              color: scheme.primary.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: Text(
              number,
              style: TextStyle(
                color: scheme.primary,
                fontSize: 11,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              text,
              style: TextStyle(
                fontSize: 13,
                height: 1.4,
                color: scheme.onSurfaceVariant,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
