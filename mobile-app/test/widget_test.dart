import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:siakad_mobile/pages/login_page.dart';
import 'package:siakad_mobile/theme/app_theme.dart';

void main() {
  testWidgets('Login page menampilkan form masuk', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(theme: AppTheme.light(), home: const LoginPage()),
    );
    await tester.pumpAndSettle();

    expect(find.text('SIAKAD Mobile'), findsOneWidget);
    expect(find.text('Username'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Masuk'), findsOneWidget);
  });
}
