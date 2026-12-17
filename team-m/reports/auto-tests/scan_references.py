#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · REFERENCES rescan (read-only).
Scans C:\\Users\\nikit\\Desktop\\Референсы (recursively, incl. _inbox) for audio/MIDI/archive
files, computes size/SHA-256/duration (ffprobe), classifies (A corpus / held-out / other)
against the fixed maps below and writes team-m/reports/references/REFERENCES-REGISTRY-<date>.md/.json.
Originals are never moved/modified.

Run:  python3 team-m/reports/auto-tests/scan_references.py [--date 2026-12-17]
"""
import argparse, hashlib, json, os, subprocess, sys, time

ROOT = '/home/nikit/projects/beLive'
REFS = '/mnt/c/Users/nikit/Desktop/Референсы'
OUTDIR = os.path.join(ROOT, 'team-m/reports/references')
AUDIO_EXT = {'.mp3', '.wav', '.flac', '.m4a', '.ogg'}
MIDI_EXT = {'.mid', '.midi'}
ARCH_EXT = {'.zip', '.7z', '.rar', '.tar', '.gz', '.tgz'}
OTHER_EXT = {'.png', '.jpg', '.jpeg', '.txt', '.json', '.md', '.webp'}
# classification by filename substring (case-insensitive) — fixed maps from ADJ-REGISTRY / held-out pool
A_MAP = [
    ('from-the-inside', 'A-корпус', 'FTI', 'Linkin Park - From the Inside'),
    ('in-the-end', 'A-корпус', 'ITE', 'Linkin Park - In The End'),
    ('breaking the habit', 'A-корпус', 'BTH', 'Linkin Park - Breaking the Habit'),
    ('unforgiven ii', 'A-корпус (legacy)', 'MET', 'Metallica - The Unforgiven II'),
]
HELDOUT_MAP = [
    ('crawling', 'held-out', 'CRA'), ('one-step-closer', 'held-out', 'OSC'),
    ('papercut', 'held-out', 'PAP'), ('points-of-authority', 'held-out', 'POA'),
    ('with-you', 'held-out', 'WYU'),
]


def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def probe_duration(p):
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', p],
                           capture_output=True, text=True, timeout=60)
        if r.returncode == 0 and r.stdout.strip():
            return float(r.stdout.strip())
    except Exception:
        pass
    return None


def classify(name):
    low = name.lower()
    for sub, status, code, title in A_MAP:
        if sub in low:
            return status, code, title
    for sub, status, code in HELDOUT_MAP:
        if sub in low:
            return status, code, None
    return 'new/other', None, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--date', default=time.strftime('%Y-%m-%d'))
    args = ap.parse_args()
    files = []
    for base, dirs, names in os.walk(REFS):
        for nm in sorted(names):
            p = os.path.join(base, nm)
            ext = os.path.splitext(nm)[1].lower()
            if ext in AUDIO_EXT or ext in MIDI_EXT or ext in ARCH_EXT:
                kind = ('audio' if ext in AUDIO_EXT else 'midi' if ext in MIDI_EXT else 'archive')
                st = os.stat(p)
                status, code, title = classify(nm)
                rec = {'path': os.path.relpath(p, REFS).replace(os.sep, '/'), 'abs_path': p, 'name': nm, 'ext': ext, 'kind': kind,
                       'size': st.st_size, 'mtime': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(st.st_mtime)),
                       'sha256': sha256(p), 'duration_s': None, 'status': status, 'track_code': code, 'track_title': title}
                if kind == 'audio':
                    rec['duration_s'] = probe_duration(p)
                files.append(rec)
    dirs = []
    for base, dnames, _ in os.walk(REFS):
        for dn in sorted(dnames):
            p = os.path.join(base, dn)
            dirs.append({'path': os.path.relpath(p, REFS).replace(os.sep, '/'), 'entries': len(os.listdir(p)),
                         'mtime': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(os.stat(p).st_mtime))})
    files.sort(key=lambda r: (r['status'], r['path']))
    counts = {}
    for r in files:
        counts[r['status']] = counts.get(r['status'], 0) + 1
    inbox = [d for d in dirs if d['path'] == '_inbox']
    data = {'scanned_at': time.strftime('%Y-%m-%d %H:%M:%S'), 'root': REFS, 'counts': counts, 'dirs': dirs,
            'inbox_empty': bool(inbox and inbox[0]['entries'] == 0), 'files': files}
    os.makedirs(OUTDIR, exist_ok=True)
    jp = os.path.join(OUTDIR, f'REFERENCES-REGISTRY-{args.date}.json')
    open(jp, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    L = []
    L.append(f'# REFERENCES-REGISTRY · {args.date}')
    L.append('')
    L.append(f'**006 (Диагност) · read-only скан** `{REFS}` (рекурсивно, включая `_inbox` и папки треков) · {data["scanned_at"]} MSK.')
    L.append(f'**Команда рескана:** `python3 team-m/reports/auto-tests/scan_references.py --date <YYYY-MM-DD>` (оригиналы не перемещаются/не меняются).')
    L.append('')
    L.append('**Статусы:** `A-корпус` (FTI/ITE/BTH + Metallica legacy), `held-out` (CRA/OSC/PAP/POA/WYU — не трогать до экзамена), `new/other` (новые/прочие загрузки).')
    L.append('')
    L.append('| статус | файлов |')
    L.append('|---|---:|')
    for k in sorted(counts):
        L.append(f'| {k} | {counts[k]} |')
    L.append('')
    if inbox:
        L.append(f'**_inbox:** {"ПУСТ (0 файлов) на момент скана" if inbox[0]["entries"] == 0 else str(inbox[0]["entries"]) + " файлов"}.')
    else:
        L.append('**_inbox:** каталога нет.')
    L.append('')
    L.append('## Файлы (аудио/MIDI/архивы; png/md/txt и прочее — только в инвентаре каталогов)')
    L.append('')
    L.append('| статус | код | путь | тип | размер, Б | mtime | длит., с | SHA-256 |')
    L.append('|---|---|---|---|---:|---|---:|---|')
    for r in files:
        dur = f"{r['duration_s']:.3f}" if r['duration_s'] is not None else '—'
        L.append(f"| {r['status']} | {r['track_code'] or '—'} | `{r['path']}` | {r['kind']} | {r['size']} | {r['mtime']} | {dur} | `{r['sha256']}` |")
    L.append('')
    L.append('## Каталоги')
    L.append('')
    L.append('| путь | файлов | mtime |')
    L.append('|---|---:|---|')
    for d in dirs:
        L.append(f"| `{d['path']}` | {d['entries']} | {d['mtime']} |")
    L.append('')
    L.append('**Новые/прочие (не A, не held-out):** ' + (', '.join(r['path'] for r in files if r['status'] == 'new/other') or 'нет на момент скана') + '.')
    L.append('')
    L.append(f'**JSON:** `{os.path.relpath(jp, ROOT)}` (SHA — после записи, см. доклад).')
    mp = os.path.join(OUTDIR, f'REFERENCES-REGISTRY-{args.date}.md')
    open(mp, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('WROTE', mp)
    print('WROTE', jp)
    print('counts', counts, 'inbox_empty', data['inbox_empty'])


if __name__ == '__main__':
    main()
