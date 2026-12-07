import 'package:flutter/material.dart';

import '../../models/krs.dart';
import '../../models/json_utils.dart';
import '../../models/user.dart';
import '../../services/api_service.dart';
import '../../utils/navigation.dart';
import '../../widgets/common_widgets.dart';
import '../../widgets/profile_tab.dart';

/// Dashboard dosen wali untuk meninjau pengajuan KRS mahasiswa bimbingan.
class DosenWaliDashboardPage extends StatefulWidget {
  const DosenWaliDashboardPage({super.key, required this.user});

  final AppUser user;

  @override
  State<DosenWaliDashboardPage> createState() => _DosenWaliDashboardPageState();
}

class _DosenWaliDashboardPageState extends State<DosenWaliDashboardPage>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  bool _loading = true;
  String? _error;
  List<KrsPengajuan> _krs = const <KrsPengajuan>[];
  String? _filter;
  String? _processingId;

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

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }

    try {
      final data = await ApiService.get('/api/krs/review');
      final list = asJsonMapList(data['krs'])
          .map(KrsPengajuan.fromJson)
          .toList();

      if (!mounted) return;

      setState(() {
        _krs = list;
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
        _error = 'Gagal memuat pengajuan KRS bimbingan.';
        _loading = false;
      });
    }
  }

  List<KrsPengajuan> get _filtered {
    if (_filter == null) return _krs;

    return _krs.where((krs) => krs.status == _filter).toList();
  }

  Future<void> _review(KrsPengajuan krs, String status) async {
    final catatan = await showDialog<String>(
      context: context,
      builder: (_) => _CatatanReviewDialog(status: status),
    );

    if (catatan == null || !mounted) return;

    setState(() => _processingId = krs.id);

    try {
      final data = await ApiService.patch(
        '/api/krs/${krs.id}/review',
        body: <String, dynamic>{
          'status': status,
          'catatanWali': catatan.trim().isEmpty ? null : catatan.trim(),
        },
      );

      final message = readNullableString(data, 'message');

      await _load(silent: true);

      if (!mounted) return;

      showAppSnackBar(
        context,
        message ??
            (status == 'DISETUJUI'
                ? 'KRS mahasiswa berhasil disetujui.'
                : 'KRS mahasiswa berhasil ditolak.'),
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      showAppSnackBar(context, error.message, isError: true);
    } catch (_) {
      if (!mounted) return;
      showAppSnackBar(
        context,
        'Gagal menyimpan hasil review. Periksa koneksi lalu coba lagi.',
        isError: true,
      );
    } finally {
      if (mounted) setState(() => _processingId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text('Dashboard Dosen Wali'),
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
            Tab(text: 'Review KRS'),
            Tab(text: 'Profil'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: <Widget>[
          _buildReviewTab(),
          ProfileTab(user: widget.user, onLogout: () => logoutToLogin(context)),
        ],
      ),
    );
  }

  Widget _buildReviewTab() {
    if (_loading) {
      return const LoadingView(message: 'Memuat pengajuan KRS...');
    }

    if (_error != null) {
      return ErrorView(message: _error!, onRetry: _load);
    }

    final jumlahDiajukan = _krs.where((krs) => krs.status == 'DIAJUKAN').length;

    return RefreshIndicator(
      onRefresh: () => _load(silent: true),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          SectionTitle(
            title: 'Pengajuan KRS',
            subtitle:
                '${_krs.length} pengajuan · $jumlahDiajukan menunggu review',
            trailing: StatusChip(
              status: 'DIAJUKAN',
              label: '$jumlahDiajukan DIAJUKAN',
            ),
          ),
          const SizedBox(height: 12),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: <Widget>[
                _FilterChip(
                  label: 'Semua',
                  selected: _filter == null,
                  onSelected: () => setState(() => _filter = null),
                ),
                _FilterChip(
                  label: 'Diajukan',
                  selected: _filter == 'DIAJUKAN',
                  onSelected: () => setState(() => _filter = 'DIAJUKAN'),
                ),
                _FilterChip(
                  label: 'Disetujui',
                  selected: _filter == 'DISETUJUI',
                  onSelected: () => setState(() => _filter = 'DISETUJUI'),
                ),
                _FilterChip(
                  label: 'Ditolak',
                  selected: _filter == 'DITOLAK',
                  onSelected: () => setState(() => _filter = 'DITOLAK'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (_filtered.isEmpty)
            const SizedBox(
              height: 320,
              child: EmptyStateView(
                title: 'Tidak ada pengajuan',
                description:
                    'Belum ada KRS mahasiswa pada filter yang dipilih.',
                icon: Icons.assignment_turned_in_outlined,
              ),
            )
          else
            for (final krs in _filtered) ...<Widget>[
              _ReviewCard(
                krs: krs,
                processing: _processingId == krs.id,
                canReview: _processingId == null,
                onApprove: () => _review(krs, 'DISETUJUI'),
                onReject: () => _review(krs, 'DITOLAK'),
              ),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onSelected,
  });

  final String label;
  final bool selected;
  final VoidCallback onSelected;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onSelected(),
        showCheckmark: false,
      ),
    );
  }
}

class _ReviewCard extends StatelessWidget {
  const _ReviewCard({
    required this.krs,
    required this.processing,
    required this.canReview,
    required this.onApprove,
    required this.onReject,
  });

  final KrsPengajuan krs;
  final bool processing;
  final bool canReview;
  final VoidCallback onApprove;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final nama = krs.mahasiswaNama ?? 'Mahasiswa';

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                CircleAvatar(
                  radius: 22,
                  backgroundColor: scheme.primary.withValues(alpha: 0.12),
                  child: Text(
                    _initials(nama),
                    style: TextStyle(
                      color: scheme.primary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        nama,
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 15,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '@${krs.mahasiswaUsername ?? '-'} · '
                        '${krs.kelasLabel ?? '-'}',
                        style: TextStyle(
                          fontSize: 12,
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                StatusChip(status: krs.status),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 16,
              runSpacing: 4,
              children: <Widget>[
                _Meta(
                  icon: Icons.calendar_month_outlined,
                  text: krs.semesterAktif,
                ),
                _Meta(
                  icon: Icons.menu_book_rounded,
                  text: '${krs.detail.length} MK · ${krs.totalSks} SKS',
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (krs.detail.isEmpty)
              Text(
                'Tidak ada mata kuliah pada pengajuan ini.',
                style: TextStyle(fontSize: 12, color: scheme.error),
              )
            else
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHighest.withValues(alpha: 0.5),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: scheme.outlineVariant),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Mata kuliah diajukan',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 6),
                    for (final detail in krs.detail)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Icon(
                              Icons.check_circle_outline_rounded,
                              size: 15,
                              color: scheme.primary,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: <Widget>[
                                  Text(
                                    '${detail.jadwal.mataKuliah.kodeMk} · '
                                    '${detail.jadwal.mataKuliah.namaMk} '
                                    '(${detail.jadwal.sks} SKS)',
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  Text(
                                    detail.jadwal.waktuLabel,
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: scheme.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            if (krs.catatanWali != null) ...<Widget>[
              const SizedBox(height: 10),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Icon(
                    Icons.chat_bubble_outline_rounded,
                    size: 15,
                    color: scheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'Catatan: ${krs.catatanWali}',
                      style: TextStyle(
                        fontSize: 12,
                        height: 1.4,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                ],
              ),
            ],
            if (krs.status == 'DIAJUKAN') ...<Widget>[
              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 10),
              if (processing)
                const Center(
                  child: SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.4),
                  ),
                )
              else
                Row(
                  children: <Widget>[
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: scheme.error,
                          side: BorderSide(
                            color: scheme.error.withValues(alpha: 0.4),
                          ),
                        ),
                        onPressed: canReview ? onReject : null,
                        icon: const Icon(Icons.close_rounded, size: 18),
                        label: const Text('Tolak'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: canReview ? onApprove : null,
                        icon: const Icon(Icons.check_rounded, size: 18),
                        label: const Text('Setujui'),
                      ),
                    ),
                  ],
                ),
            ],
          ],
        ),
      ),
    );
  }

  String _initials(String name) {
    final parts = name
        .split(' ')
        .where((part) => part.trim().isNotEmpty)
        .take(2)
        .map((part) => part.trim()[0].toUpperCase())
        .join();

    return parts.isEmpty ? '?' : parts;
  }
}

class _Meta extends StatelessWidget {
  const _Meta({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Icon(icon, size: 14, color: scheme.onSurfaceVariant),
        const SizedBox(width: 5),
        Text(
          text,
          style: TextStyle(
            fontSize: 12,
            color: scheme.onSurfaceVariant,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }
}

/// Dialog pengisian catatan dosen wali sebelum menyetujui/menolak KRS.
class _CatatanReviewDialog extends StatefulWidget {
  const _CatatanReviewDialog({required this.status});

  final String status;

  @override
  State<_CatatanReviewDialog> createState() => _CatatanReviewDialogState();
}

class _CatatanReviewDialogState extends State<_CatatanReviewDialog> {
  final TextEditingController _controller = TextEditingController();
  String? _error;

  bool get _isApprove => widget.status == 'DISETUJUI';

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _submit() {
    final note = _controller.text.trim();

    if (note.length > 500) {
      setState(() => _error = 'Catatan maksimal 500 karakter.');
      return;
    }

    Navigator.of(context).pop(note);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return AlertDialog(
      icon: Icon(
        _isApprove ? Icons.verified_outlined : Icons.report_outlined,
        color: _isApprove ? const Color(0xFF059669) : scheme.error,
        size: 34,
      ),
      title: Text(
        _isApprove ? 'Setujui KRS?' : 'Tolak KRS?',
        textAlign: TextAlign.center,
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Text(
            _isApprove
                ? 'KRS mahasiswa akan disetujui. Tambahkan catatan bila perlu.'
                : 'KRS mahasiswa akan ditolak. Sebaiknya beri catatan alasan.',
            style: TextStyle(
              fontSize: 13,
              height: 1.4,
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _controller,
            maxLines: 3,
            maxLength: 500,
            textCapitalization: TextCapitalization.sentences,
            decoration: InputDecoration(
              labelText: 'Catatan dosen wali (opsional)',
              hintText: _isApprove
                  ? 'mis. KRS disetujui, perhatikan jadwal bentrok.'
                  : 'mis. SKS melebihi batas, kurangi mata kuliah.',
              errorText: _error,
              alignLabelWithHint: true,
            ),
            onChanged: (_) {
              if (_error != null) setState(() => _error = null);
            },
          ),
        ],
      ),
      actions: <Widget>[
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Batal'),
        ),
        FilledButton(
          style: _isApprove
              ? null
              : FilledButton.styleFrom(
                  backgroundColor: scheme.error,
                  foregroundColor: scheme.onError,
                ),
          onPressed: _submit,
          child: Text(_isApprove ? 'Setujui' : 'Tolak'),
        ),
      ],
    );
  }
}
