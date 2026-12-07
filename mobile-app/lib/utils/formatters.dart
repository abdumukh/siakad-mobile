const List<String> _bulan = <String>[
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

String twoDigits(int value) => value.toString().padLeft(2, '0');

/// `14:05:09`
String formatClock(DateTime date) {
  return '${twoDigits(date.hour)}:${twoDigits(date.minute)}:'
      '${twoDigits(date.second)}';
}

/// `07/12/2026`
String formatDate(DateTime date) {
  return '${twoDigits(date.day)}/${twoDigits(date.month)}/${date.year}';
}

/// `07 Desember 2026`
String formatLongDate(DateTime date) {
  return '${twoDigits(date.day)} ${_bulan[date.month - 1]} ${date.year}';
}

/// `07 Desember 2026 · 14:05`
String formatDateTime(DateTime date) {
  return '${formatLongDate(date)} · ${twoDigits(date.hour)}:'
      '${twoDigits(date.minute)}';
}

/// Prediksi semester akademik berjalan, mis. `2025/2026 Ganjil`.
String currentSemester([DateTime? now]) {
  final date = now ?? DateTime.now();
  final startYear = date.month >= 8 ? date.year : date.year - 1;
  final isGanjil = date.month >= 8 || date.month <= 2;

  return '$startYear/${startYear + 1} ${isGanjil ? 'Ganjil' : 'Genap'}';
}
