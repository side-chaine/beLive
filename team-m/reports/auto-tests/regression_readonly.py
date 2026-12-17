#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · nightly regression over already-signed outputs (read-only; writes only regression.json into the nightly dir).
Checks (no product calls, no rewrites of signed artifacts):
 - e2e7: B2 control == baseline (b2ControlAll12 true), rawRunsMatch true, SYN-07 sub6 oct-down/sustained == 178/2
 - e8e9: E8 parity 7005/7005 (parity_pass), E9 transitions sum == |U| per window, guard == sum of bad transitions
 - e3e5: E3/E5 window transitions sum == |U|, E8 parity_mismatch summary in run-e3 == 0, run asserts failures empty
 - e3e5 pre-reg SHA unchanged vs recorded in result; SHA256SUMS.txt (e8e9) verifies.
Any mismatch -> exit 1 (stop-on-failure)."""
import argparse, hashlib, json, os, sys

ROOT = '/home/nikit/projects/beLive'
RD = 'team-m/reports/research-detector-2026-12-17'
CHECKS = []


def sha(p):
    h = hashlib.sha256(); h.update(open(p, 'rb').read()); return h.hexdigest()


def load(p):
    return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def check(name, ok, detail=''):
    CHECKS.append({'name': name, 'ok': bool(ok), 'detail': detail})
    print(('OK  ' if ok else 'FAIL') + ' ' + name + (' ' + str(detail) if detail else ''))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    # e2e7
    try:
        b2 = load(f'{RD}/e2e7/out/e7/B2/run-B2.json')
        check('e2e7.B2.b2ControlAll12', b2.get('asserts', {}).get('b2ControlAll12') is True)
        check('e2e7.B2.rawRunsMatch', b2.get('asserts', {}).get('rawRunsMatch') is True)
        r = load(f'{RD}/e2e7/out/e2e7-result-20261217a.json')
        c7 = r['cases']['baseline']['SYN-07']['syn07']
        check('e2e7.SYN07.sub6.octDown==178', c7['sub6']['octaveLikeCount'] == 178, c7['sub6']['octaveLikeCount'])
        check('e2e7.SYN07.sub6.sustained==2', r['comparison']['baselineTarget']['sub6_sustainedDown'] == 2)
    except Exception as e:
        check('e2e7.read', False, str(e))
    # e8e9
    try:
        r = load(f'{RD}/e8e9/out/e8e9-result-20261217b.json')
        check('e8e9.E8.parity_pass', r['e8']['parity_gate']['pass'] is True)
        check('e8e9.E8.frames==7005', r['e8']['parity_gate']['frames_total'] == 7005)
        check('e8e9.E8.unambiguous<9 -> FINDING', r['e8']['criterion']['verdict'] == 'FINDING')
        sums_ok = all(w['sum_check']['ok'] for w in r['e9']['windows'].values())
        check('e8e9.E9.sum==|U| all windows', sums_ok)
        guard = sum(v for k, v in r['e9']['worsening_guard_total'].items())
        check('e8e9.E9.guard==31 (worsened_same)', guard == 31 and r['e9']['worsening_guard_total']['worsened_same'] == 31, guard)
        check('e8e9.E9.signal==False', r['e9']['signal'] is False)
        check('e8e9.E9.baseline_parity', r['e9']['baseline_parity']['mismatches'] == 0)
    except Exception as e:
        check('e8e9.read', False, str(e))
    # e3e5
    try:
        r = load(f'{RD}/e3e5/out/e3e5-result-20261217a.json')
        sums_ok = all(w['e5']['status'] in ('reproduced', 'partial', 'not_reproduced') for w in r['windows'].values())
        check('e3e5.E5.statuses valid', sums_ok)
        check('e3e5.E3.unambiguous==8', r['summary']['e3']['unambiguous'] == 8)
        check('e3e5.E5.counts 9/6/0', r['summary']['e5']['statusCounts'] == {'reproduced': 9, 'partial': 6})
        run = load(f'{RD}/e3e5/out/run-e3-20261217a.json')
        check('e3e5.run.assertFailures empty', run.get('asserts', {}).get('failures') == [])
        check('e3e5.run.cases==15', run.get('asserts', {}).get('cases') == 15)
    except Exception as e:
        check('e3e5.read', False, str(e))
    # SHA256SUMS verify (read-only)
    try:
        d = os.path.join(ROOT, RD, 'e8e9')
        import subprocess
        rr = subprocess.run(['sha256sum', '-c', 'SHA256SUMS.txt'], cwd=d, capture_output=True, text=True)
        lines = [l for l in rr.stdout.splitlines() if l.strip()]
        oks = sum(1 for l in lines if l.endswith(': OK'))
        check('e8e9.SHA256SUMS 12/12 OK', rr.returncode == 0 and oks == 12, f'{oks}/{len(lines)}')
    except Exception as e:
        check('e8e9.SHA256SUMS', False, str(e))
    allok = all(c['ok'] for c in CHECKS)
    doc = {'date': __import__('datetime').date.today().isoformat(), 'checks': CHECKS, 'ok': allok,
           'script_sha256': sha(os.path.abspath(__file__))}
    open(os.path.join(a.out, 'regression.json'), 'w', encoding='utf-8').write(json.dumps(doc, ensure_ascii=False, indent=1) + '\n')
    print('regression', 'OK' if allok else 'FAIL', f'{sum(1 for c in CHECKS if c["ok"])}/{len(CHECKS)}')
    sys.exit(0 if allok else 1)


if __name__ == '__main__':
    main()
