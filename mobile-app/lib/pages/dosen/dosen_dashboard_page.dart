import 'package:flutter/material.dart';

import '../../models/jadwal.dart';
import '../../models/json_utils.dart';
import '../../models/user.dart';
import '../../services/api_service.dart';
import '../../utils/navigation.dart';
import '../../widgets/common_widgets.dart';
import '../../widgets/jadwal_card.dart';
import '../../widgets/profile_tab.dart';
import 'sesi_presensi_page.dart';

class DosenDashboardPage extends StatefulWidget {
  const DosenDashboardPage({super.key, required this.user});

  final AppUser user;

  @override
  State<DosenDashboardPage> createState() => _DosenDashboardPageState();
}

class _DosenDashboardPageState extends State<DosenDashboardPage>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  bool _loading = true;
  String? _error;
  List<Jadwal> _jadwal = const <Jadwal>[];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final data = await ApiService.get(
        '/api/jadwal',
        query: <String, String>{'status': 'DISETUJUI'},
      );

      final list = asJsonMapList(data['jadwal'])
          .map(Jadwal.fromJson)
          .where((jadwal) => jadwal.dosenId == widget.user.id)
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
        _error = 'Gagal memuat jadwal mengajar.';
        _loading = false;
      });
    }
  }

  Future<void> _openPresensi(Jadwal jadwal) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => SesiPresensiPage(jadwal: jadwal)),
    );

    if (mounted) _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text('Dashboard Dosen'),
            Text(
              widget.user.nama,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
        actions: <Widget>[
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _loading ? null : _load,
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            tooltip: 'Keluar',
            onPressed: () => logoutToLogin(context),
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          tabs: const <Widget>[
            Tab(text: 'Jadwal Mengajar'),
            Tab(text: 'Profil'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: <Widget>[
          _buildJadwalTab(),
          ProfileTab(user: widget.user, onLogout: () => logoutToLogin(context)),
        ],
      ),
    );
  }

  Widget _buildJadwalTab() {
    if (_loading) {
      return const LoadingView(message: 'Memuat jadwal mengajar...');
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
            title: 'Jadwal Mengajar',
            subtitle: '${_jadwal.length} jadwal disetujui',
            trailing: StatusChip(status: 'DISETUJUI', label: 'DISETUJUI'),
          ),
          const SizedBox(height: 12),
          if (_jadwal.isEmpty)
            const SizedBox(
              height: 320,
              child: EmptyStateView(
                title: 'Belum ada jadwal mengajar',
                description:
                    'Jadwal akan muncul setelah disetujui oleh Kaprodi.',
                icon: Icons.event_busy_rounded,
              ),
            )
          else
            for (final jadwal in _jadwal) ...<Widget>[
              JadwalCard(
                jadwal: jadwal,
                showDosen: false,
                footer: FilledButton.icon(
                  onPressed: () => _openPresensi(jadwal),
                  icon: const Icon(Icons.qr_code_2_rounded, size: 18),
                  label: const Text('Buka Presensi'),
                ),
              ),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }
}
