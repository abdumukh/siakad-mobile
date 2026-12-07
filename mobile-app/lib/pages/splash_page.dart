import 'package:flutter/material.dart';

import '../services/api_service.dart';
import '../utils/navigation.dart';
import 'login_page.dart';

/// Layar awal: memeriksa sesi tersimpan lalu mengarahkan ke dashboard
/// sesuai role pengguna.
class SplashPage extends StatefulWidget {
  const SplashPage({super.key});

  @override
  State<SplashPage> createState() => _SplashPageState();
}

class _SplashPageState extends State<SplashPage> {
  String _status = 'Menyiapkan aplikasi...';

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    String? token;

    try {
      token = await ApiService.getToken();
    } catch (_) {
      token = null;
    }

    if (!mounted) return;

    if (token == null || token.isEmpty) {
      goToLogin(context);
      return;
    }

    setState(() => _status = 'Memeriksa sesi...');

    try {
      final user = await ApiService.me();

      if (!mounted) return;

      await ApiService.saveSession(token, user);

      if (!mounted) return;

      final dashboard = dashboardForUser(user);

      if (dashboard == null) {
        await ApiService.clearSession();

        if (!mounted) return;

        Navigator.of(context).pushReplacement(
          MaterialPageRoute<void>(
            builder: (_) => const LoginPage(
              initialMessage:
                  'Akun Admin Akademik/Kaprodi hanya dapat mengelola data '
                  'melalui Web Dashboard.',
            ),
          ),
        );
        return;
      }

      Navigator.of(context)
          .pushReplacement(MaterialPageRoute<void>(builder: (_) => dashboard));
    } on ApiException catch (error) {
      await ApiService.clearSession();

      if (!mounted) return;

      Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(
          builder: (_) => LoginPage(
            initialMessage: error.isUnauthorized
                ? 'Sesi Anda telah berakhir. Silakan login kembali.'
                : error.message,
          ),
        ),
      );
    } catch (_) {
      await ApiService.clearSession();

      if (!mounted) return;

      goToLogin(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: <Color>[scheme.primary, const Color(0xFF7C3AED)],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: <Widget>[
                Container(
                  width: 84,
                  height: 84,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.3),
                    ),
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'S',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 42,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                const Text(
                  'SIAKAD Mobile',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Sistem Informasi Akademik',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.82),
                    fontSize: 14,
                  ),
                ),
                const SizedBox(height: 36),
                SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.4,
                    color: Colors.white.withValues(alpha: 0.9),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  _status,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.82),
                    fontSize: 13,
                  ),
                ),
                const SizedBox(height: 28),
                Text(
                  '© ${DateTime.now().year} SIAKAD Mobile',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.6),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
