#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""702_1 · canonical check of a new-track F1 contour dump (read-only).

Input: JSON dump of IndexedDB F1PersistentRecord (`value` or whole object),
same format as team-m/reports/observations/newtracks-2026-12-18/raw/f1-contour-*.json.
Output: JSON with canonical VJ events (frame-level VJ_core, ref-free) and
contour-level events (buildContour segments/notes), using vj_metric_v2 functions
and frozen pre-reg parameters (Lmax=8, G=1, C=3, agree=2, jump 11..13, pc<=1).

No ref MIDI is used; ref_run/ref_kinds = NOT_AVAILABLE. src/ is never touched.
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vj_metric_v2 as V  # noqa: E402


class _RefStub:
    def at(self, t):
        return None


def load_value(path):
    d = json.load(open(path, encoding="utf-8"))
    return d.get("value", d)


def rows_from_points(points):
    rows = []
    for p in points:
        c = p.get("cents")
        v = bool(p.get("voiced")) and c is not None
        rows.append({
            "timeSec": p["tSec"],
            "midi": (round(c / 100.0) if v else None),
            "midiF": (c / 100.0 if v else None),
            "rms": None, "depth": None, "amb": 0, "octFlag": 0,
        })
    return rows


def contour_from_value(v):
    c0 = v["contour"]
    return {
        "points": c0["points"],
        "segments": [{"start": s["pointIndexStart"], "end": s["pointIndexEndExclusive"]}
                     for s in c0["segments"]],
        "notes": [{"start": n["pointIndexStart"], "end": n["pointIndexEndExclusive"],
                   "pitchCents": n["pitchCents"], "midi": n["pitchCents"] / 100.0,
                   "tStart": n["tStartSec"], "tEnd": n["tEndSec"]}
                  for n in c0["notes"]],
    }


def check(path, Lmax=8, G=1, C=3, agree=2, jump_lo=11.0, jump_hi=13.0, pc_tol=1):
    v = load_value(path)
    pts = v["contour"]["points"]
    rows = rows_from_points(pts)
    case = {"case": os.path.basename(path), "time": "0", "ds": "newtracks", "s0": 0.0,
            "ref": _RefStub()}
    out = {
        "schema": "vj-newtrack-check-v1",
        "source": path,
        "algorithmVersion": v.get("algorithmVersion"),
        "optionsKey": v.get("optionsKey"),
        "params": {"Lmax": Lmax, "G": G, "C": C, "agree": agree,
                   "jump_lo": jump_lo, "jump_hi": jump_hi, "pc_tol": pc_tol,
                   "ctx": "median", "ref": "NOT_AVAILABLE"},
        "counts": {"points": len(pts),
                   "voiced": sum(1 for p in pts if p.get("voiced") and p.get("cents") is not None),
                   "segments": len(v["contour"]["segments"]),
                   "notes": len(v["contour"]["notes"])},
        "frame_events": [],
        "contour_note_events": [],
        "contour_segment_events": [],
    }
    for e in V.vj_core(rows, case, Lmax=Lmax, G=G, C=C, agree=agree,
                       jump_lo=jump_lo, jump_hi=jump_hi, pc_tol=pc_tol, with_ref=False):
        out["frame_events"].append({
            "t": e["t"], "tEnd": e["tEnd"], "n": e["n"], "midi": e["midi"],
            "runMed": round(e["runMed"], 3), "ctx": [round(e["ctx"][0], 3), round(e["ctx"][1], 3)],
            "dir": e["dir"], "source": "frame",
        })
    contour = contour_from_value(v)
    for kind, key in (("notes", "contour_note_events"), ("segments", "contour_segment_events")):
        for e in V.contour_units_events(contour, case, kind=kind, Lmax=Lmax, G=G, C=C,
                                        agree=agree, jump_lo=jump_lo, jump_hi=jump_hi,
                                        pc_tol=pc_tol):
            out[key].append({
                "t": e["t"], "tEnd": e["tEnd"], "n": e["n"],
                "midi": round(e["midi"], 3), "runMed": round(e["runMed"], 3),
                "ctx": [round(e["ctx"][0], 3), round(e["ctx"][1], 3)],
                "dir": e["dir"], "source": "contour_" + kind,
            })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dump")
    ap.add_argument("--json", dest="out")
    a = ap.parse_args()
    r = check(a.dump)
    txt = json.dumps(r, ensure_ascii=False, indent=1)
    if a.out:
        open(a.out, "w", encoding="utf-8").write(txt + "\n")
    print("points %d voiced %d | frame_events %d | note_events %d | segment_events %d" % (
        r["counts"]["points"], r["counts"]["voiced"], len(r["frame_events"]),
        len(r["contour_note_events"]), len(r["contour_segment_events"])))
    for key in ("frame_events", "contour_note_events", "contour_segment_events"):
        for e in r[key]:
            print("  %-18s %7.3f-%7.3f n=%-2d midi=%-6s runMed=%-6s ctx=%s dir=%s" % (
                e["source"], e["t"], e["tEnd"], e["n"], e["midi"], e["runMed"], e["ctx"], e["dir"]))


if __name__ == "__main__":
    main()
