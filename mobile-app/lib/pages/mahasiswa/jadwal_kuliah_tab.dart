import 'package:flutter/material.dart';

import '../../models/jadwal.dart';
import '../../models/json_utils.dart';
import '../../models/user.dart';
import '../../services/api_service.dart';
import '../../widgets/common_widgets.dart';
import '../../widgets/jadwal_card.dart';

class JadwalKuliahTab extends StatefulWidget {
  const JadwalKuliahTab({super.key, required this.user});

  final AppUser user;

  @override
  State<JadwalKuliahTab> createState() => _JadwalKuliahTabState();
}

class _JadwalKuliahTabState extends State<JadwalKuliahTab>
    with AutomaticKeepAliveClientMixin {
  bool _loading = true;
  String? _error;
  List<Jadwal> _jadwal = const <Jadwal>[];

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final data = await ApiService.get(
        '/api/jadwal',
        query: <String, String>{'status': 'DISETUJUI'},
      );

      final kelasId = widget.user.kelasId;
      final list = asJsonMapList(data['jadwal'])
          .map(Jadwal.fromJson)
          .where((jadwal) => kelasId != null && jadwal.kelasId == kelasId)
          .toList();

      if (!mounted) return;

      setState(() {
        _jadwal = list;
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
        _error = 'Gagal memuat jadwal kuliah.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);

    if (_loading) {
      return const LoadingView(message: 'Memuat jadwal kuliah...');
    }

    if (_error != null) {
      return ErrorView(message: _error!, onRetry: _load);
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          SectionTitle(
            title: 'Jadwal Kuliah Resmi',
            subtitle:
                '${_jadwal.length} mata kuliah disetujui · '
                '${_jadwal.fold<int>(0, (total, item) => total + item.sks)} SKS',
            trailing: RolePill(
              role: 'MAHASISWA',
              label: widget.user.kelasLabel,
            ),
          ),
          const SizedBox(height: 12),
          if (widget.user.kelasId == null)
            const SizedBox(
              height: 320,
              child: EmptyStateView(
                title: 'Kelas belum ditentukan',
                description:
                    'Hubungi Admin Akademik untuk mendaftarkan Anda ke kelas.',
                icon: Icons.group_off_rounded,
              ),
            )
          else if (_jadwal.isEmpty)
            const SizedBox(
              height: 320,
              child: EmptyStateView(
                title: 'Belum ada jadwal kuliah',
                description:
                    'Jadwal resmi akan muncul setelah disetujui Kaprodi.',
                icon: Icons.event_busy_rounded,
              ),
            )
          else
            for (final jadwal in _jadwal) ...<Widget>[
              JadwalCard(jadwal: jadwal),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }
}
