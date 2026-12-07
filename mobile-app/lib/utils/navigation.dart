import 'package:flutter/material.dart';

import '../models/user.dart';
import '../pages/dosen/dosen_dashboard_page.dart';
import '../pages/dosen_wali/dosen_wali_dashboard_page.dart';
import '../pages/login_page.dart';
import '../pages/mahasiswa/mahasiswa_dashboard_page.dart';
import '../services/api_service.dart';
import '../widgets/common_widgets.dart';

/// Halaman dashboard sesuai role mobile.
///
/// Role ADMIN_AKADEMIK dan KAPRODI mengelola data lewat Web Dashboard,
/// sehingga mengembalikan null di aplikasi mobile.
Widget? dashboardForUser(AppUser user) {
  switch (user.role) {
    case 'DOSEN':
      return DosenDashboardPage(user: user);
    case 'MAHASISWA':
      return MahasiswaDashboardPage(user: user);
    case 'DOSEN_WALI':
      return DosenWaliDashboardPage(user: user);
    default:
      return null;
  }
}

Future<void> logoutToLogin(BuildContext context) async {
  final confirmed = await showConfirmDialog(
    context,
    title: 'Keluar akun',
    message: 'Anda yakin ingin keluar dari aplikasi?',
    confirmLabel: 'Keluar',
    destructive: true,
  );

  if (!confirmed) return;

  await ApiService.clearSession();

  if (!context.mounted) return;

  Navigator.of(context).pushAndRemoveUntil(
    MaterialPageRoute<void>(builder: (_) => const LoginPage()),
    (route) => false,
  );
}

void goToLogin(BuildContext context) {
  Navigator.of(context).pushAndRemoveUntil(
    MaterialPageRoute<void>(builder: (_) => const LoginPage()),
    (route) => false,
  );
}
