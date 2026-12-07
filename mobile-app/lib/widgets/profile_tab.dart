import 'package:flutter/material.dart';

import '../models/user.dart';
import 'common_widgets.dart';

class ProfileTab extends StatelessWidget {
  const ProfileTab({super.key, required this.user, required this.onLogout});

  final AppUser user;
  final Future<void> Function() onLogout;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: <Widget>[
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: <Widget>[
                CircleAvatar(
                  radius: 34,
                  backgroundColor: scheme.primary.withValues(alpha: 0.12),
                  child: Text(
                    user.initials,
                    style: TextStyle(
                      color: scheme.primary,
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  user.nama,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 4),
                Text(
                  '@${user.username}',
                  style: TextStyle(color: scheme.onSurfaceVariant),
                ),
                const SizedBox(height: 10),
                RolePill(role: user.role, label: user.roleLabel),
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
                const SectionTitle(title: 'Informasi Akun'),
                const SizedBox(height: 8),
                InfoRow(
                  icon: Icons.badge_outlined,
                  label: 'Nama lengkap',
                  value: user.nama,
                ),
                InfoRow(
                  icon: Icons.alternate_email_rounded,
                  label: 'Username',
                  value: '@${user.username}',
                ),
                InfoRow(
                  icon: Icons.groups_2_outlined,
                  label: 'Kelas',
                  value: user.kelasLabel,
                ),
                InfoRow(
                  icon: Icons.phone_android_rounded,
                  label: 'Status perangkat',
                  value: user.registeredDeviceId == null
                      ? 'Belum terikat'
                      : 'Terikat pada perangkat ini',
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        FilledButton.tonalIcon(
          onPressed: onLogout,
          icon: const Icon(Icons.logout_rounded),
          label: const Text('Keluar dari akun'),
        ),
      ],
    );
  }
}
