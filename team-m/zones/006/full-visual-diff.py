#!/usr/bin/env python3
"""Full pixel report: reference vs current at identical canvas, region metrics + artifacts."""
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
from skimage.metrics import structural_similarity

ROOT = Path('team-m/zones/006')
REF = ROOT / 'reference/pulse-2.0-reference.png'
CUR = ROOT / 'artifacts/current-1672x941.png'
OUT = ROOT / 'artifacts/full-report-2026-10-19'
OUT.mkdir(parents=True, exist_ok=True)

ref = Image.open(REF).convert('RGB')
cur = Image.open(CUR).convert('RGB')
if ref.size != cur.size:
    raise SystemExit(f'size mismatch: reference={ref.size} current={cur.size}; recapture current at reference canvas')

a = np.asarray(ref).astype(np.int16)
b = np.asarray(cur).astype(np.int16)
diff = np.abs(a - b)
gray_diff = diff.mean(axis=2)
ref_gray = np.asarray(ref.convert('L'))
cur_gray = np.asarray(cur.convert('L'))

regions = {
    'canvas': (0, 0, 1672, 941),
    'header': (16, 16, 1656, 76),
    'header_gap': (16, 76, 1656, 92),
    'roadmap': (16, 92, 1656, 198),
    'content_gap': (16, 198, 1656, 214),
    'left': (16, 214, 317, 925),
    'center': (318, 214, 1258, 926),
    'right': (1266, 214, 1620, 925),
    'composer': (318, 832, 1258, 926),
}

def metrics(region):
    x1, y1, x2, y2 = region
    d = gray_diff[y1:y2, x1:x2]
    rr = ref_gray[y1:y2, x1:x2]
    cc = cur_gray[y1:y2, x1:x2]
    # SSIM on grayscale; data_range 255
    ssim = structural_similarity(rr, cc, data_range=255)
    # Canny edge density
    import cv2
    er = cv2.Canny(rr, 50, 150)
    ec = cv2.Canny(cc, 50, 150)
    total = d.size
    return {
        'box': [x1, y1, x2, y2],
        'pixels': int(total),
        'mae': round(float(d.mean()), 3),
        'rmse': round(float(np.sqrt((d.astype(np.float64) ** 2).mean())), 3),
        'ssim': round(float(ssim), 4),
        'pct_gt8': round(float((d > 8).mean() * 100), 2),
        'pct_gt16': round(float((d > 16).mean() * 100), 2),
        'pct_gt24': round(float((d > 24).mean() * 100), 2),
        'pct_gt48': round(float((d > 48).mean() * 100), 2),
        'pct_gt96': round(float((d > 96).mean() * 100), 2),
        'mean_luma_ref': round(float(rr.mean()), 2),
        'mean_luma_cur': round(float(cc.mean()), 2),
        'edge_density_ref_pct': round(float((er > 0).mean() * 100), 3),
        'edge_density_cur_pct': round(float((ec > 0).mean() * 100), 3),
        'edge_density_ratio': round(float((ec > 0).sum() / max(1, (er > 0).sum())), 3),
    }

results = {k: metrics(v) for k, v in regions.items()}

def top_colors(img, n=12):
    arr = np.asarray(img).reshape(-1, 3)
    colors, counts = np.unique(arr, axis=0, return_counts=True)
    order = np.argsort(counts)[-n:][::-1]
    return [
        {'hex': '#%02x%02x%02x' % tuple(colors[i]), 'pixels': int(counts[i]), 'pct': round(float(counts[i] / len(arr) * 100), 3)}
        for i in order
    ]

panel_colors = ['#050d16', '#0b171d', '#0c171d']

def palette(img):
    arr = np.asarray(img).reshape(-1, 3)
    total = len(arr)
    shares = {}
    for h in panel_colors:
        rgb = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])
        shares[h] = round(float((arr == rgb).all(axis=1).sum() / total * 100), 3)
    lum = np.asarray(img.convert('L')).astype(np.float64)
    return {
        'top': top_colors(img, 12),
        'exact_panel_shares_pct': shares,
        'mean_luma': round(float(lum.mean()), 3),
        'median_luma': round(float(np.median(lum)), 3),
        'pct_luma_lt16': round(float((lum < 16).mean() * 100), 2),
        'pct_luma_gt96': round(float((lum > 96).mean() * 100), 2),
    }

report = {
    'reference': str(REF),
    'current': str(CUR),
    'canvas': {'width': ref.width, 'height': ref.height},
    'full': results['canvas'],
    'regions': results,
    'palette': {'reference': palette(ref), 'current': palette(cur)},
    'notes': [
        'Both images are 1672x941; no resize was applied.',
        'Thresholds: channel-averaged absolute RGB difference, grayscale for SSIM/edges.',
        'Content and UI state differ; metrics include content mismatch, not only style.',
    ],
}
(OUT / 'metrics.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')

# heatmap: amplified abs diff
heat = np.clip(gray_diff * 4, 0, 255).astype(np.uint8)
heat_img = Image.fromarray(heat).convert('L')
heat_color = Image.merge('RGB', [heat_img, heat_img.point(lambda v: int(v * 0.55)), heat_img.point(lambda v: 0)])
heat_color.save(OUT / 'diff-heatmap.png')

# side by side with labels
W, H = ref.size
label_h = 34
sbs = Image.new('RGB', (W * 2, H + label_h), (5, 13, 22))
sbs.paste(ref, (0, label_h))
sbs.paste(cur, (W, label_h))
d = ImageDraw.Draw(sbs)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
except Exception:
    font = ImageFont.load_default()
d.text((14, 8), 'REFERENCE 1672x941', fill=(230, 237, 243), font=font)
d.text((W + 14, 8), 'CURRENT 1672x941', fill=(152, 224, 80), font=font)
sbs.save(OUT / 'side-by-side.png')

# overlay 50/50
overlay = Image.blend(ref, cur, 0.5)
overlay.save(OUT / 'overlay-50.png')

# region crops (side by side per region)
for name, (x1, y1, x2, y2) in regions.items():
    if name == 'canvas':
        continue
    r = ref.crop((x1, y1, x2, y2))
    c = cur.crop((x1, y1, x2, y2))
    pair = Image.new('RGB', (r.width * 2 + 8, r.height), (5, 13, 22))
    pair.paste(r, (0, 0))
    pair.paste(c, (r.width + 8, 0))
    pair.save(OUT / f'region-{name}.png')

# current/reference box annotation
ann = cur.copy()
ad = ImageDraw.Draw(ann)
for name, (x1, y1, x2, y2) in regions.items():
    if name == 'canvas':
        continue
    ad.rectangle([x1, y1, x2 - 1, y2 - 1], outline=(152, 224, 80), width=1)
    ad.text((x1 + 4, y1 + 3), name, fill=(152, 224, 80), font=ImageFont.load_default())
ann.save(OUT / 'regions-current.png')

print(json.dumps(report, ensure_ascii=False, indent=2))
