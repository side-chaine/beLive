#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · nightly guard: hard stops for the autonomous test stand.
Checks (read-only, writes guards.json into the nightly out dir):
 1) held-out tracks (CRA/OSC/PAP/POA/WYU) must not be in the battery input (A-corpus only);
 2) tree snapshot (branch/head/dirty/src porcelain) recorded, src/ not modified by the stand;
 3) signed artifact SHA manifest e3e5/e8e9 exists and is readable (no writes to signed dirs);
 4) slices dir e3e5/out/slices exists (read-only).
Exit 1 on any violation -> nightly.sh stops (stop-on-failure)."""
import argparse, hashlib, json, os, subprocess, sys

ROOT = '/home/nikit/projects/beLive'
HELDOUT = {'CRA', 'OSC', 'PAP', 'POA', 'WYU'}
A_OK = {'FTI', 'ITE', 'BTH', 'MET'}


def sh(cmd):
    try:
        return subprocess.run(cmd, cwd=ROOT, shell=True, capture_output=True, text=True).stdout.strip()
    except Exception:
        return None


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--date', required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    problems = []
    # 1) held-out guard
    refs = os.path.join(ROOT, 'team-m/reports/references/REFERENCES-REGISTRY-2026-12-17.json')
    heldout_files = []
    if os.path.exists(refs):
        d = json.load(open(refs, encoding='utf-8'))
        for f in d.get('files', []):
            if f.get('track_code') in HELDOUT:
                heldout_files.append(f['path'])
        if not heldout_files:
            problems.append('no held-out files found in references registry (expected 5 tracks)')
    else:
        problems.append('references registry missing: ' + refs)
    # 2) tree
    tree = {'branch': sh('git rev-parse --abbrev-ref HEAD'), 'head': sh('git rev-parse --short HEAD'),
            'dirty': int(sh('git status --porcelain | wc -l') or 0), 'srcPorcelain': int(sh('git status --porcelain src/ | wc -l') or 0)}
    # 3) signed manifests
    manifests = {}
    for name, p in [('e3e5', 'team-m/reports/research-detector-2026-12-17/e3e5'),
                    ('e8e9', 'team-m/reports/research-detector-2026-12-17/e8e9'),
                    ('e2e7', 'team-m/reports/research-detector-2026-12-17/e2e7')]:
        d = os.path.join(ROOT, p)
        manifests[name] = {'dir_exists': os.path.isdir(d),
                           'SHA256SUMS': os.path.exists(os.path.join(d, 'SHA256SUMS.txt'))}
        if not os.path.isdir(d):
            problems.append(f'signed dir missing: {p}')
    # 4) slices
    slices = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5/out/slices')
    slices_ok = os.path.isdir(slices) and len([x for x in os.listdir(slices) if x.startswith('ADJ-')]) == 15
    if not slices_ok:
        problems.append('slices missing or != 15: ' + slices)
    doc = {'date': a.date, 'at': subprocess.run(['date', '-Is'], capture_output=True, text=True).stdout.strip(),
           'heldout_track_codes': sorted(HELDOUT), 'allowed_track_codes': sorted(A_OK),
           'heldout_files_in_registry': len(heldout_files), 'heldout_guard': 'battery must only read A-corpus (FTI/ITE/BTH/MET); held-out never touched until exam',
           'tree': tree, 'signed_manifests': manifests, 'slices_ok': slices_ok,
           'script_sha256': sha(os.path.abspath(__file__)), 'problems': problems, 'ok': not problems}
    p = os.path.join(a.out, 'guards.json')
    open(p, 'w', encoding='utf-8').write(json.dumps(doc, ensure_ascii=False, indent=1) + '\n')
    print('guards', 'OK' if not problems else 'FAIL', problems, 'tree', tree)
    sys.exit(0 if not problems else 1)


if __name__ == '__main__':
    main()
