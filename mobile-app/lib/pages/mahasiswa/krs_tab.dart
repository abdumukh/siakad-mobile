import 'package:flutter/material.dart';

import '../../models/jadwal.dart';
import '../../models/json_utils.dart';
import '../../models/krs.dart';
import '../../models/user.dart';
import '../../services/api_service.dart';
import '../../utils/formatters.dart';
import '../../widgets/common_widgets.dart';

/// Tab Isi KRS: pilih jadwal, dosen wali, lalu simpan draft atau ajukan.
class KrsTab extends StatefulWidget {
  const KrsTab({super.key, required this.user});

  final AppUser user;

  @override
  State<KrsTab> createState() => _KrsTabState();
}

class _KrsTabState extends State<KrsTab> with AutomaticKeepAliveClientMixin {
  bool _loading = true;
  bool _submitting = false;
  String? _error;

  List<Jadwal> _jadwal = const <Jadwal>[];
  List<KrsPengajuan> _krsList = const <KrsPengajuan>[];
  List<DosenWaliInfo> _dosenWali = const <DosenWaliInfo>[];

  final Set<String> _selectedJadwal = <String>{};
  String? _selectedDosenWaliId;

  String get _semester => currentSemester();

  KrsPengajuan? get _currentKrs {
    for (final krs in _krsList) {
      if (krs.semesterAktif == _semester) return krs;
    }

    return null;
  }

  bool get _locked => _currentKrs?.status == 'DISETUJUI';

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }

    try {
      final krsData = await ApiService.get('/api/krs');
      final waliData = await ApiService.get('/api/master/dosen-wali');

      final jadwalList = asJsonMapList(krsData['jadwal'])
          .map(Jadwal.fromJson)
          .toList();
      final krsList = asJsonMapList(krsData['krs'])
          .map(KrsPengajuan.fromJson)
          .toList();
      final waliList = asJsonMapList(waliData['dosenWali'])
          .map(DosenWaliInfo.fromJson)
          .toList();

      if (!mounted) return;

      // Prefill form dari KRS semester berjalan (jika sudah ada).
      KrsPengajuan? existing;

      for (final krs in krsList) {
        if (krs.semesterAktif == _semester) {
          existing = krs;
          break;
        }
      }

      _selectedJadwal
        ..clear()
        ..addAll(
          existing?.detail.map((detail) => detail.jadwal.id) ??
              const <String>[],
        );

      final desiredWaliId = existing?.dosenWaliId ?? _selectedDosenWaliId;
      final hasWali =
          desiredWaliId != null &&
          waliList.any((dosen) => dosen.id == desiredWaliId);

      setState(() {
        _jadwal = jadwalList;
        _krsList = krsList;
        _dosenWali = waliList;
        _selectedDosenWaliId = hasWali ? desiredWaliId : null;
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
        _error = 'Gagal memuat data KRS.';
        _loading = false;
      });
    }
  }

  int get _totalSks {
    return _jadwal
        .where((jadwal) => _selectedJadwal.contains(jadwal.id))
        .fold<int>(0, (total, jadwal) => total + jadwal.sks);
  }

  Future<void> _save({required bool submit}) async {
    FocusScope.of(context).unfocus();

    if (_selectedJadwal.isEmpty) {
      showAppSnackBar(
        context,
        'Pilih minimal satu mata kuliah terlebih dahulu.',
        isError: true,
      );
      return;
    }

    if (_selectedDosenWaliId == null) {
      showAppSnackBar(
        context,
        'Pilih dosen wali pembimbing terlebih dahulu.',
        isError: true,
      );
      return;
    }

    setState(() => _submitting = true);

    try {
      final data = await ApiService.post(
        '/api/krs',
        body: <String, dynamic>{
          'semesterAktif': _semester,
          'dosenWaliId': _selectedDosenWaliId,
          'jadwalIds': _selectedJadwal.toList(),
          'submit': submit,
        },
      );

      final message = readNullableString(data, 'message');

      await _load(silent: true);

      if (!mounted) return;

      showAppSnackBar(
        context,
        message ??
            (submit
                ? 'KRS berhasil diajukan ke dosen wali.'
                : 'KRS berhasil disimpan sebagai draft.'),
      );
    } on ApiException catch (error) {
      if (!mounted) return;

      if (error.isConflict) {
        final bentrok = asJsonMapList(error.data['bentrok'])
            .map((item) => readString(item, 'keterangan'))
            .where((item) => item.isNotEmpty)
            .toList();

        await showInfoDialog(
          context,
          title: 'Jadwal Bentrok',
          message: error.message,
          details: bentrok,
          isError: true,
        );
      } else {
        showAppSnackBar(context, error.message, isError: true);
      }
    } catch (_) {
      if (!mounted) return;
      showAppSnackBar(
        context,
        'Gagal menyimpan KRS. Periksa koneksi lalu coba lagi.',
        isError: true,
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);

    if (_loading) {
      return const LoadingView(message: 'Memuat data KRS...');
    }

    if (_error != null) {
      return ErrorView(message: _error!, onRetry: _load);
    }

    final current = _currentKrs;

    return RefreshIndicator(
      onRefresh: () => _load(silent: true),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          SectionTitle(
            title: 'Isi KRS',
            subtitle:
                '${widget.user.nama} · ${widget.user.kelasLabel} · $_semester',
            trailing: StatusChip(status: current?.status ?? 'DRAFT'),
          ),
          const SizedBox(height: 12),
          _buildStatusCard(current),
          const SizedBox(height: 14),
          _buildDosenWaliCard(),
          const SizedBox(height: 14),
          _buildJadwalSection(),
          const SizedBox(height: 14),
          _buildSummaryCard(),
          const SizedBox(height: 14),
          if (_locked)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFF059669).withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: const Color(0xFF059669).withValues(alpha: 0.25),
                ),
              ),
              child: Row(
                children: <Widget>[
                  const Icon(Icons.verified_rounded, color: Color(0xFF059669)),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'KRS semester ini sudah disetujui dosen wali dan tidak '
                      'dapat diubah lagi.',
                      style: TextStyle(
                        fontSize: 12.5,
                        height: 1.4,
                        color: Theme.of(context).colorScheme.onSurface,
                      ),
                    ),
                  ),
                ],
              ),
            )
          else
            Row(
              children: <Widget>[
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _submitting ? null : () => _save(submit: false),
                    icon: const Icon(Icons.save_outlined, size: 18),
                    label: const Text('Simpan Draft'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: _submitting ? null : () => _save(submit: true),
                    icon: _submitting
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.send_rounded, size: 18),
                    label: Text(_submitting ? 'Menyimpan...' : 'Ajukan KRS'),
                  ),
                ),
              ],
            ),
          const SizedBox(height: 12),
          Text(
            'Mengubah KRS yang sudah diajukan akan mengembalikan status '
            'catatan dosen wali. Hubungi dosen wali bila perlu perubahan.',
            style: TextStyle(
              fontSize: 11,
              height: 1.4,
              color: Theme.of(context).colorScheme.outline,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusCard(KrsPengajuan? current) {
    final scheme = Theme.of(context).colorScheme;

    if (current == null) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: <Widget>[
              Icon(Icons.assignment_outlined, color: scheme.onSurfaceVariant),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    const Text(
                      'Belum ada KRS semester ini',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Pilih mata kuliah di bawah, lalu simpan draft atau '
                      'ajukan langsung ke dosen wali.',
                      style: TextStyle(
                        fontSize: 12,
                        height: 1.4,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Expanded(
                  child: Text(
                    'KRS ${current.semesterAktif}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                ),
                StatusChip(status: current.status),
              ],
            ),
            const SizedBox(height: 8),
            InfoRow(
              icon: Icons.person_pin_outlined,
              label: 'Dosen wali',
              value: current.dosenWaliNama ?? '-',
            ),
            InfoRow(
              icon: Icons.menu_book_rounded,
              label: 'Mata kuliah diambil',
              value:
                  '${current.detail.length} mata kuliah · '
                  '${current.totalSks} SKS',
            ),
            if (current.catatanWali != null) ...<Widget>[
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerHighest.withValues(alpha: 0.6),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: scheme.outlineVariant),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Catatan dosen wali',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      current.catatanWali!,
                      style: const TextStyle(fontSize: 13, height: 1.4),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildDosenWaliCard() {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const SectionTitle(
              title: 'Dosen Wali',
              subtitle: 'Pilih dosen pembimbing akademik Anda.',
            ),
            const SizedBox(height: 12),
            if (_dosenWali.isEmpty)
              Text(
                'Belum ada data dosen wali. Hubungi Admin Akademik.',
                style: TextStyle(fontSize: 12, color: scheme.error),
              )
            else
              DropdownButtonFormField<String>(
                key: ValueKey<String>(_selectedDosenWaliId ?? 'none'),
                initialValue: _selectedDosenWaliId,
                isExpanded: true,
                decoration: const InputDecoration(
                  labelText: 'Dosen wali',
                  prefixIcon: Icon(Icons.supervisor_account_rounded),
                ),
                items: <DropdownMenuItem<String>>[
                  for (final dosen in _dosenWali)
                    DropdownMenuItem<String>(
                      value: dosen.id,
                      child: Text(dosen.label, overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: _locked || _submitting
                    ? null
                    : (value) => setState(() => _selectedDosenWaliId = value),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildJadwalSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        SectionTitle(
          title: 'Mata Kuliah Tersedia',
          subtitle:
              '${_jadwal.length} jadwal disetujui untuk kelas '
              '${widget.user.kelasLabel}',
        ),
        const SizedBox(height: 10),
        if (_jadwal.isEmpty)
          const SizedBox(
            height: 260,
            child: EmptyStateView(
              title: 'Belum ada mata kuliah',
              description: 'Jadwal kuliah kelas Anda belum disetujui Kaprodi.',
              icon: Icons.event_busy_rounded,
            ),
          )
        else
          for (final jadwal in _jadwal) ...<Widget>[
            _JadwalPilihanCard(
              jadwal: jadwal,
              selected: _selectedJadwal.contains(jadwal.id),
              enabled: !_locked && !_submitting,
              onChanged: (value) {
                setState(() {
                  if (value == true) {
                    _selectedJadwal.add(jadwal.id);
                  } else {
                    _selectedJadwal.remove(jadwal.id);
                  }
                });
              },
            ),
            const SizedBox(height: 8),
          ],
      ],
    );
  }

  Widget _buildSummaryCard() {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: <Widget>[
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: scheme.primary.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(Icons.calculate_outlined, color: scheme.primary),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  const Text(
                    'Total yang dipilih',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                  Text(
                    '${_selectedJadwal.length} mata kuliah · $_totalSks SKS',
                    style: Theme.of(context).textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w800),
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

class _JadwalPilihanCard extends StatelessWidget {
  const _JadwalPilihanCard({
    required this.jadwal,
    required this.selected,
    required this.enabled,
    required this.onChanged,
  });

  final Jadwal jadwal;
  final bool selected;
  final bool enabled;
  final ValueChanged<bool?> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: enabled ? () => onChanged(!selected) : null,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(6, 8, 12, 8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Checkbox(value: selected, onChanged: enabled ? onChanged : null),
              const SizedBox(width: 2),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Expanded(
                            child: Text(
                              jadwal.mataKuliah.namaMk,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 14.5,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: scheme.primary.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              '${jadwal.sks} SKS',
                              style: TextStyle(
                                color: scheme.primary,
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(
                        '${jadwal.mataKuliah.kodeMk} · '
                        'Semester ${jadwal.mataKuliah.semester}',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 14,
                        runSpacing: 4,
                        children: <Widget>[
                          _MetaLine(
                            icon: Icons.schedule_rounded,
                            text: jadwal.waktuLabel,
                          ),
                          _MetaLine(
                            icon: Icons.meeting_room_outlined,
                            text: jadwal.ruangan,
                          ),
                          _MetaLine(
                            icon: Icons.person_outline_rounded,
                            text: jadwal.dosen.nama,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MetaLine extends StatelessWidget {
  const _MetaLine({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Icon(icon, size: 13, color: scheme.onSurfaceVariant),
        const SizedBox(width: 4),
        Text(
          text,
          style: TextStyle(fontSize: 11.5, color: scheme.onSurfaceVariant),
        ),
      ],
    );
  }
}
