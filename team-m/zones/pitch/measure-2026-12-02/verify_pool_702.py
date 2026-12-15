import csv, math, os, glob

D = "/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/dumps"

def load(path):
    rows = []
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            def num(k):
                v = r.get(k, "")
                return float(v) if v not in ("", None) else None
            rows.append({
                "i": int(r["i"]),
                "ref": int(r["refMidi"]) if r.get("refMidi") not in ("", None) else None,
                "delta": num("delta"),
                "depth": num("depth"),
            })
    return rows

def present(r): return r["delta"] is not None and r["ref"] is not None
def usable(r):
    if not present(r): return False
    if r["depth"] is not None and r["depth"] >= 0.5: return False
    if abs(r["delta"]) >= 600: return False
    return True

def stat_at(rows, i):
    t = rows[i]["ref"]
    vals = []
    for j in range(max(0, i - 6), i + 1):
        q = rows[j]
        if not usable(q) or q["ref"] != t: continue
        vals.append(q["delta"])
    if not vals: return None
    vals.sort()
    return vals[len(vals) >> 1]

def boundaries(rows):
    t = []
    for k in range(1, len(rows)):
        a, b = rows[k-1], rows[k]
        if present(a) != present(b) or (present(a) and present(b) and a["ref"] != b["ref"]):
            t.extend([k-1, k])
    return t

def core_steps(rows, dmin):
    B = boundaries(rows)
    dist = lambda i: min((abs(i-b) for b in B), default=10**9)
    out = []
    for i in range(1, len(rows)):
        a, b = rows[i-1], rows[i]
        if not (usable(a) and usable(b)): continue
        if a["ref"] != b["ref"]: continue
        if dist(i-1) < dmin or dist(i) < dmin: continue
        sa, sb = stat_at(rows, i-1), stat_at(rows, i)
        if sa is None or sb is None: continue
        out.append(abs(sb - sa))
    return out

def p90(xs):
    xs = sorted(xs)
    return xs[min(len(xs)-1, math.floor(0.9*(len(xs)-1)))] if xs else None

files = sorted(glob.glob(os.path.join(D, "*.csv")))
files = [f for f in files if not f.endswith(".gaps.csv") and os.path.basename(f) != "SUMMARY.csv"]
for dmin in (2, 3, 4, 5):
    pool = []
    per = []
    for f in files:
        rows = load(f)
        xs = core_steps(rows, dmin)
        pool.extend(xs)
        per.append((os.path.basename(f)[:-4], len(xs), p90(xs)))
    print("dmin", dmin, "n", len(pool), "p90", round(p90(pool), 2), "theta", round(50-p90(pool), 1))
    print("  " + " | ".join(f"{n}:{k}/{v:.2f}" for n, k, v in per))
