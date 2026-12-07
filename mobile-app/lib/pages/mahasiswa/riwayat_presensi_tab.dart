import 'package:flutter/material.dart';

import '../../models/json_utils.dart';
import '../../models/presensi.dart';
import '../../services/api_service.dart';
import '../../utils/formatters.dart';
import '../../widgets/common_widgets.dart';

class RiwayatPresensiTab extends StatefulWidget {
  const RiwayatPresensiTab({super.key});

  @override
  State<RiwayatPresensiTab> createState() => _RiwayatPresensiTabState();
}

class _RiwayatPresensiTabState extends State<RiwayatPresensiTab>
    with AutomaticKeepAliveClientMixin {
  bool _loading = true;
  String? _error;
  List<RiwayatPresensi> _riwayat = const <RiwayatPresensi>[];

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final data = await ApiService.get('/api/presensi/riwayat');
      final list = asJsonMapList(data['riwayat'])
          .map(RiwayatPresensi.fromJson)
          .toList();

      if (!mounted) return;

      setState(() {
        _riwayat = list;
        _error = null;
        _loading = false;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.message;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Gagal memuat riwayat presensi.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);

    if (_loading) {
      return const LoadingView(message: 'Memuat riwayat presensi...');
    }

    if (_error != null) {
      return ErrorView(message: _error!, onRetry: _load);
    }

    final hadir = _riwayat.where((item) => item.status == 'HADIR').length;

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          SectionTitle(
            title: 'Riwayat Presensi',
            subtitle: '${_riwayat.length} catatan · $hadir hadir',
            trailing: const StatusChip(status: 'HADIR', label: 'HADIR'),
          ),
          const SizedBox(height: 12),
          if (_riwayat.isEmpty)
            const SizedBox(
              height: 320,
              child: EmptyStateView(
                title: 'Belum ada riwayat presensi',
                description: 'Presensi yang Anda lakukan lewat scan QR akan muncul di sini.',
                icon: Icons.history_toggle_off_rounded,
              ),
            )
          else
            for (final item in _riwayat) ...<Widget>[
              _RiwayatCard(item: item),
              const SizedBox(height: 10),
            ],
        ],
      ),
    );
  }
}

class _RiwayatCard extends StatelessWidget {
  const _RiwayatCard({required this.item});

  final RiwayatPresensi item;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final jadwal = item.jadwal;
    final namaMk = jadwal?.mataKuliah.namaMk ?? 'Mata kuliah';
    final kodeMk = jadwal?.mataKuliah.kodeMk ?? '-';

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: statusColor(item.status).withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(
                Icons.fact_check_rounded,
                color: statusColor(item.status),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Expanded(
                        child: Text(
                          namaMk,
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 15,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusChip(status: item.status),
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(
                    kodeMk,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: scheme.primary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  if (jadwal != null) ...<Widget>[
                    _Line(
                      icon: Icons.schedule_rounded,
                      text: jadwal.waktuLabel,
                    ),
                    _Line(
                      icon: Icons.meeting_room_outlined,
                      text: jadwal.ruangan,
                    ),
                  ],
                  _Line(
                    icon: Icons.qr_code_scanner_rounded,
                    text: 'Scan ${formatDateTime(item.waktuScan)}',
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Line extends StatelessWidget {
  const _Line({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.only(bottom: 3),
      child: Row(
        children: <Widget>[
          Icon(icon, size: 14, color: scheme.onSurfaceVariant),
          const SizedBox(width: 5),
          Expanded(
            child: Text(
              text,
              style: TextStyle(fontSize: 12, color: scheme.onSurfaceVariant),
            ),
          ),
        ],
      ),
    );
  }
}
