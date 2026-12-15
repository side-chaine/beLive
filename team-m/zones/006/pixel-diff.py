#!/usr/bin/env python3
"""P2 pixel diff: reference vs current, full + structural mask."""
from pathlib import Path
import json
from PIL import Image, ImageChops, ImageDraw

REF = Path('team-m/zones/006/reference/pulse-2.0-reference.png')
CUR = Path('team-m/zones/006/artifacts/current-1672x941.png')
OUT = Path('team-m/zones/006/artifacts/pixel-diff-1672x941.png')
JSON = Path('team-m/zones/006/artifacts/pixel-diff-1672x941.json')

ref = Image.open(REF).convert('RGB')
cur = Image.open(CUR).convert('RGB')
if ref.size != cur.size:
    raise SystemExit(f'size mismatch: {ref.size} vs {cur.size}')

diff = ImageChops.difference(ref, cur).convert('L')
# structural mask: keep topbar + roadmap + left rail; center/right are dynamic content
mask = Image.new('L', ref.size, 0)
d = ImageDraw.Draw(mask)
d.rectangle([0, 0, ref.width, 182], fill=255)       # topbar + roadmap
d.rectangle([0, 182, 284, ref.height], fill=255)    # left rail
# full and masked counts (threshold 24)
pix = diff.load()
m = mask.load()
full_bad = masked_bad = total = masked_total = 0
for y in range(ref.height):
    for x in range(ref.width):
        total += 1
        bad = pix[x, y] > 24
        if bad: full_bad += 1
        if m[x, y] > 0:
            masked_total += 1
            if bad: masked_bad += 1

out = Image.new('RGB', ref.size)
out.paste(ref, (0, 0))
overlay = Image.new('RGB', ref.size, (255, 0, 80))
out = Image.blend(out, overlay, 0.0)
# red heat overlay where diff
heat = Image.new('RGB', ref.size)
heat.putdata([(255, 0, 80) if pix[x, y] > 24 else (0, 0, 0) for y in range(ref.height) for x in range(ref.width)])
out = Image.blend(out, heat, 0.55)
out.save(OUT)

result = {
    'reference': str(REF),
    'current': str(CUR),
    'size': list(ref.size),
    'threshold': 24,
    'full': {'bad': full_bad, 'total': total, 'pct': round(full_bad * 100 / total, 2)},
    'structural': {'bad': masked_bad, 'total': masked_total, 'pct': round(masked_bad * 100 / masked_total, 2)},
    'mask': 'topbar 0..182 + left rail 0..284',
    'diff_image': str(OUT),
}
JSON.write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
