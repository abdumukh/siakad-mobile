import 'package:flutter/material.dart';

import '../../models/user.dart';
import '../../utils/navigation.dart';
import 'jadwal_kuliah_tab.dart';
import 'krs_tab.dart';
import 'riwayat_presensi_tab.dart';
import 'scan_presensi_tab.dart';

class MahasiswaDashboardPage extends StatefulWidget {
  const MahasiswaDashboardPage({super.key, required this.user});

  final AppUser user;

  @override
  State<MahasiswaDashboardPage> createState() => _MahasiswaDashboardPageState();
}

class _MahasiswaDashboardPageState extends State<MahasiswaDashboardPage>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  int _activeIndex = 0;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this)
      ..addListener(_onTabChanged);
  }

  @override
  void dispose() {
    _tabController
      ..removeListener(_onTabChanged)
      ..dispose();
    super.dispose();
  }

  void _onTabChanged() {
    if (_tabController.index == _activeIndex) return;

    setState(() => _activeIndex = _tabController.index);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text('Dashboard Mahasiswa'),
            Text(
              '${widget.user.nama} · ${widget.user.kelasLabel}',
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
            tooltip: 'Keluar',
            onPressed: () => logoutToLogin(context),
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabAlignment: TabAlignment.start,
          tabs: const <Widget>[
            Tab(text: 'Jadwal Kuliah'),
            Tab(text: 'Riwayat Presensi'),
            Tab(text: 'Scan QR'),
            Tab(text: 'Isi KRS'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: <Widget>[
          JadwalKuliahTab(user: widget.user),
          const RiwayatPresensiTab(),
          ScanPresensiTab(user: widget.user, active: _activeIndex == 2),
          KrsTab(user: widget.user),
        ],
      ),
    );
  }
}
