from pathlib import Path
import json

D = Path('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-01/phase1')
res = json.loads((D / 'phase1-integrated.json').read_text())
ref = json.loads((D / 'bth-melody.json').read_text())['notes']
branches = ['base', 'legacySub', 'both', 'bothSub', 'bothSubDesc']
cols = {'base': '#85B7EB', 'legacySub': '#FAC775', 'both': '#5DCAA5',
        'bothSub': '#F09595', 'bothSubDesc': '#AFA9EC'}

report = D / 'PHASE1-RESULT.md'
text = report.read_text().replace('В②④ модели Гвен', 'В модели Гвен')
report.write_text(text)

def panel(name, t0, t1):
    W, H = 900, 260
    x0, x1 = 44, 880
    y0, y1 = 24, 232
    def X(t): return x0 + (t - t0) / (t1 - t0) * (x1 - x0)
    def Y(m): return y1 - (m - 40) / 45 * (y1 - y0)
    parts = ['<div class="panel"><div class="cap">' + name + ' · ' + str(t0) + '–' + str(t1) + ' с</div><svg viewBox="0 0 900 260" width="100%">']
    parts.append('<line x1="44" y1="232" x2="880" y2="232" stroke="#444441" stroke-width="1"/>')
    for m in [48, 55, 62, 69, 76, 83]:
        parts.append('<line x1="44" y1="' + f'{Y(m):.1f}' + '" x2="880" y2="' + f'{Y(m):.1f}' + '" stroke="#2C2C2A" stroke-width="1"/>')
        parts.append('<text x="8" y="' + f'{Y(m)+4:.1f}' + '" fill="#888780" font-size="11">' + str(m) + '</text>')
    for n in ref:
        if n['t0'] < t1 and n['t1'] > t0:
            xa = X(max(t0, n['t0'])); xb = X(min(t1, n['t1'])); yy = Y(n['midi'])
            parts.append('<line x1="' + f'{xa:.1f}' + '" y1="' + f'{yy:.1f}' + '" x2="' + f'{xb:.1f}' + '" y2="' + f'{yy:.1f}' + '" stroke="#5F5E5A" stroke-width="3" opacity="0.65"/>')
    for b in branches:
        data = json.loads((D / ('blobs-' + b + '.json')).read_text())['base']['blobsList']
        for n in data:
            if n['t0'] < t1 and n['t1'] > t0 and 40 <= n['midi'] <= 85:
                parts.append('<circle cx="' + f'{X(n["t0"]):.1f}' + '" cy="' + f'{Y(n["midi"]):.1f}' + '" r="2.6" fill="' + cols[b] + '" opacity="0.85"/>')
    parts.append('</svg></div>')
    return ''.join(parts)

rows = []
for b in branches:
    total = res['branches'][b]['total']
    cells = '<td>' + str(total['exact']) + '</td><td>' + str(total['down']) + '</td><td>' + str(total['up']) + '</td><td>' + str(total['other']) + '</td><td>' + str(total['missed']) + '</td><td>' + str(res['branches'][b]['segments']) + '</td>'
    rows.append('<tr><td>' + b + '</td>' + cells + '</tr>')
legend = ''.join('<span><i style="background:' + cols[b] + '"></i>' + b + '</span>' for b in branches)
html = '''<!doctype html><html><head><meta charset="utf-8"><title>Phase 1 · BTH branches</title><style>
body{background:#101417;color:#E6F1FB;font:13px/1.6 sans-serif;margin:24px}
h1{font-size:15px;font-weight:500}.leg span{margin-right:14px}.leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
.panel{background:#171C21;border:1px solid #2C2C2A;border-radius:10px;padding:10px;margin-bottom:14px}
.cap{font-size:12px;color:#B5D4F4;margin-bottom:4px}
table{border-collapse:collapse;margin-bottom:16px}td,th{border:1px solid #2C2C2A;padding:4px 10px;text-align:right}th:first-child,td:first-child{text-align:left}
.note{color:#FAC775}</style></head><body><h1>Phase 1 · BTH: четыре ветки + descent</h1>
<div class="leg">''' + legend + '<span><i style="background:#5F5E5A"></i>reference</span></div>' + panel('Chorus 1', 47.94, 77.61) + panel('Chorus 2', 105.50, 130.66) + '<table><tr><th>ветка</th><th>точно</th><th>ниже</th><th>выше</th><th>иное</th><th>мимо</th><th>сегменты</th></tr>' + ''.join(rows) + '</table><p class="note">both в одиночку припев не лечит; both+sub даёт 198 точно и 2 ниже. Descent на живом BTH не помогает.</p></body></html>'
(D / 'phase1-review.html').write_text(html)
print('html bytes', len(html))
