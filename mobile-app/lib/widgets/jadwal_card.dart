import 'package:flutter/material.dart';

import '../models/jadwal.dart';
import 'common_widgets.dart';

class JadwalCard extends StatelessWidget {
  const JadwalCard({
    super.key,
    required this.jadwal,
    this.footer,
    this.onTap,
    this.showStatus = false,
    this.showDosen = true,
  });

  final Jadwal jadwal;
  final Widget? footer;
  final VoidCallback? onTap;
  final bool showStatus;
  final bool showDosen;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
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
                            jadwal.mataKuliah.kodeMk,
                            style: TextStyle(
                              color: scheme.primary,
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.4,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          jadwal.mataKuliah.namaMk,
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${jadwal.sks} SKS · Semester '
                          '${jadwal.mataKuliah.semester}',
                          style: TextStyle(
                            fontSize: 12,
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (showStatus) ...<Widget>[
                    const SizedBox(width: 8),
                    StatusChip(status: jadwal.status),
                  ],
                ],
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 16,
                runSpacing: 8,
                children: <Widget>[
                  _Meta(icon: Icons.schedule_rounded, text: jadwal.waktuLabel),
                  _Meta(
                    icon: Icons.meeting_room_outlined,
                    text: jadwal.ruangan,
                  ),
                  _Meta(
                    icon: Icons.groups_2_outlined,
                    text: jadwal.kelas.label,
                  ),
                  if (showDosen)
                    _Meta(
                      icon: Icons.person_outline_rounded,
                      text: jadwal.dosen.nama,
                    ),
                ],
              ),
              if (footer != null) ...<Widget>[
                const SizedBox(height: 14),
                const Divider(),
                const SizedBox(height: 10),
                Align(alignment: Alignment.centerRight, child: footer),
              ],
            ],
          ),
        ),
      ),
    );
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
        Icon(icon, size: 15, color: scheme.onSurfaceVariant),
        const SizedBox(width: 5),
        Flexible(
          child: Text(
            text,
            style: TextStyle(
              fontSize: 12,
              color: scheme.onSurfaceVariant,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ],
    );
  }
}
