import csv, math, statistics

P = "/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/dumps/breaking-the-habit.csv"
rows = []
with open(P, newline="") as f:
    for r in csv.DictReader(f):
        def num(k):
            v = r.get(k, "")
            return float(v) if v not in ("", None) else None
        rows.append({
            "i": int(r["i"]),
            "ref": int(r["refMidi"]) if r.get("refMidi") not in ("", None) else None,
            "delta": num("delta"),
            "depth": num("depth"),
            "conf": num("conf"),
            "oct": int(r["octFlag"]) if r.get("octFlag") not in ("", None) else None,
        })

def present(r): return r["delta"] is not None and r["ref"] is not None
def usable(r):
    if not present(r): return False
    if r["depth"] is not None and r["depth"] >= 0.5: return False
    if abs(r["delta"]) >= 600: return False
    return True

def stat_at(i):
    t = rows[i]["ref"]
    vals = []
    for j in range(max(0, i - 6), i + 1):
        q = rows[j]
        if not usable(q) or q["ref"] != t: continue
        vals.append(q["delta"])
    if not vals: return None
    vals.sort()
    return vals[len(vals) >> 1]

def boundaries():
    t = []
    for k in range(1, len(rows)):
        a, b = rows[k-1], rows[k]
        if present(a) != present(b) or (present(a) and present(b) and a["ref"] != b["ref"]):
            t.extend([k-1, k])
    return t

B = boundaries()
def dist(i): return min((abs(i - b) for b in B), default=10**9)

core = []
nofilter = []
for i in range(1, len(rows)):
    a, b = rows[i-1], rows[i]
    if present(a) and present(b) and a["ref"] == b["ref"] and usable(a) and usable(b):
        sa, sb = stat_at(i-1), stat_at(i)
        if sa is not None and sb is not None:
            nofilter.append(abs(sb - sa))
    if not (usable(a) and usable(b)): continue
    if a["ref"] != b["ref"]: continue
    if dist(i-1) < 4 or dist(i) < 4: continue
    sa, sb = stat_at(i-1), stat_at(i)
    if sa is None or sb is None: continue
    core.append(abs(sb - sa))

def p90(xs):
    xs = sorted(xs)
    return xs[min(len(xs)-1, math.floor(0.9*(len(xs)-1)))] if xs else None

print("rows", len(rows), "boundaries", len(B))
print("core n", len(core), "p90", p90(core))
print("nofilter n", len(nofilter), "p90", p90(nofilter))
print("core p50/p95", statistics.median(core), p90(core))
