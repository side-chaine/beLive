#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · E5 slice builder per E3-E5-PREREG-2026-12-17 (pad ±5.0 s, 48k mono pcm_f32le wav + raw f32).
Read-only source mp3; outputs only under e3e5/out/slices/ADJ-xx/."""
import json, os, hashlib, subprocess, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
REG = os.path.join(ROOT, 'team-m/reports/quality-gate/adjudicated-real')
OUT = os.path.join(HERE, 'out/slices')
REFS = '/mnt/c/Users/nikit/Desktop/Референсы'
PAD = 5.0
SEL = ['ADJ-11', 'ADJ-26', 'ADJ-27', 'ADJ-28', 'ADJ-29', 'ADJ-33', 'ADJ-38', 'ADJ-55', 'ADJ-59', 'ADJ-71',
       'ADJ-75', 'ADJ-76', 'ADJ-80', 'ADJ-92', 'ADJ-93']


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError('cmd failed: ' + ' '.join(cmd) + '\n' + r.stderr[:500])
    return r


def dur_of(path):
    r = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path])
    return float(r.stdout.strip())


def main():
    ffver = run(['ffmpeg', '-version']).stdout.splitlines()[0]
    os.makedirs(OUT, exist_ok=True)
    for aid in SEL:
        case = json.load(open(os.path.join(REG, 'cases', f'{aid}.json'), encoding='utf-8'))
        mp3 = os.path.join(REFS, case['track_file'])
        mp3_sha = sha(mp3)
        mp3_sha_ok = (mp3_sha == case['track_sha256'])
        if not mp3_sha_ok:
            raise RuntimeError(f'{aid} mp3 sha mismatch {mp3_sha} != {case["track_sha256"]}')
        duration = dur_of(mp3)
        t0 = float(case['time_start_s'])
        slice_start = max(0.0, t0 - PAD)
        slice_dur = min(10.0, duration - slice_start)
        d = os.path.join(OUT, aid)
        os.makedirs(d, exist_ok=True)
        wav = os.path.join(d, 'slice.wav')
        f32 = os.path.join(d, 'slice.f32')
        cmd_wav = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', mp3,
                   '-ss', f'{slice_start:.6f}', '-t', f'{slice_dur:.6f}', '-vn', '-map', '0:a:0',
                   '-ac', '1', '-ar', '48000', '-c:a', 'pcm_f32le', wav]
        cmd_f32 = cmd_wav[:-1] + ['-f', 'f32le', '-c:a', 'pcm_f32le', f32]
        run(cmd_wav)
        run(cmd_f32)
        meta = {
            'case': aid, 'track_code': case['track_code'], 'track_file': case['track_file'],
            'mp3_path': mp3, 'mp3_sha256': mp3_sha, 'mp3_sha_expected': case['track_sha256'], 'mp3_sha_ok': mp3_sha_ok,
            'duration_sec': round(duration, 4), 'time_start_s': t0, 'pad_sec': PAD,
            'slice_start_s': round(slice_start, 6), 'slice_dur_s': round(slice_dur, 6),
            'format': '48 kHz mono float32le (wav pcm_f32le + raw .f32)',
            'ffmpeg_version': ffver,
            'cmd_wav': ' '.join(cmd_wav), 'cmd_f32': ' '.join(cmd_f32),
            'slice_sha256': {'slice.wav': sha(wav), 'slice.f32': sha(f32)},
            'sizes': {'slice.wav': os.path.getsize(wav), 'slice.f32': os.path.getsize(f32)},
        }
        meta['frames_expected'] = max(0, (os.path.getsize(f32) // 4 - 2048) // 1024 + 1)
        open(os.path.join(d, 'slice-meta.json'), 'w', encoding='utf-8').write(json.dumps(meta, ensure_ascii=False, indent=1) + '\n')
        print(aid, case['track_code'], 't0', t0, 'start', round(slice_start, 3), 'dur', round(slice_dur, 3),
              'mp3ok', mp3_sha_ok, 'f32bytes', meta['sizes']['slice.f32'], 'frames', meta['frames_expected'])


if __name__ == '__main__':
    main()
