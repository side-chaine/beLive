#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · nightly digest (5–10 lines for 007/OWNER) from the nightly out dir files.
Reads guards.json / regression.json / acorpus-summary.json / midi-metrics.json if present and writes
DIGEST-<date>.md into the nightly out dir. No product calls, no writes outside the dir."""
import argparse, json, os


def load(p):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return None


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--date', required=True); ap.add_argument('--out', required=True)
    a = ap.parse_args()
    g = load(os.path.join(a.out, 'guards.json'))
    r = load(os.path.join(a.out, 'regression.json'))
    ac = load(os.path.join(a.out, 'acorpus-summary.json'))
    mm = load(os.path.join(a.out, 'midi-metrics.json'))
    L = []
    L.append(f'# AUTO-TEST DIGEST · {a.date}')
    L.append('')
    L.append(f"- guards: {'OK' if g and g.get('ok') else ('FAIL ' + str(g.get('problems')) if g else 'нет файла')}; tree {(g or {}).get('tree', {})}; held-out в battery: {(g or {}).get('heldout_files_in_registry', '?')} файлов (не трогаются)")
    if r:
        ok = sum(1 for c in r.get('checks', {}) if c.get('ok'))
        L.append(f"- regression: {'OK' if r.get('ok') else 'FAIL'} ({ok}/{len(r.get('checks', {}))} проверок)")
    else:
        L.append('- regression: не запускался')
    if ac:
        per = {k: v.get('windows', 0) for k, v in ac.get('tracks', {}).items()}
        L.append(f"- A-окна: {ac.get('windows', 0)} окон, по трекам {per}; ошибок {len(ac.get('errs', []))}")
    else:
        L.append('- A-окна: не запускались (--no-browser или нет GO)')
    if mm:
        cov = mm.get('windows', {})
        L.append(f"- MIDI-эталон: {len(mm.get('tracks', {}))} треков; refAct по окнам: " + ', '.join(f"{k} {v['refActPct']}%" for k, v in list(cov.items())[:8]) + ('' if len(cov) <= 8 else ' …'))
    else:
        L.append('- MIDI-эталон: не запускался')
    L.append('')
    L.append('_read-only диагностика; ничего не внедрялось; SYN/A/held-out не смешивались._')
    p = os.path.join(a.out, f'DIGEST-{a.date}.md')
    open(p, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('digest written', p)


if __name__ == '__main__':
    main()
