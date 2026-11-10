#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""WO-S18 改动后量化 + 前后对比图生成。"""
import json, math, os
import numpy as np
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMPL_DIR = os.path.join(ROOT, "evidence", "impl")
OUT_JSON = os.path.join(IMPL_DIR, "wo_s18_trail_metrics_after.json")

# 与 wo_s18_trail_evidence.py 相同的判据
BOX = (600, 250, 1150, 850)
CX, CY = 872.0, 534.0
RINGS = [(872,534,218),(872,534,160),(872,534,104),
         (760,596,120),(760,596,90),(760,596,60),
         (985,596,120),(985,596,90),(985,596,60)]


def load_slot_pts():
    p = os.path.join(ROOT, "evidence", "wo_s14_evidence.py")
    ns = {}
    exec(open(p, encoding='utf-8').read(), ns)
    return np.array([q for k in ns['DOT_CENTER'] for q in ns['DOT_CENTER'][k]], np.float32)


SLOT_PTS = load_slot_pts()


def measure(img):
    x0, y0, x1, y1 = BOX
    crop = img[y0:y1, x0:x1]
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    sat, val = hsv[:, :, 1], hsv[:, :, 2]
    ys, xs = np.nonzero((sat > 30) & (sat < 170) & (val > 60))
    if len(xs) == 0:
        return {"trail_px": 0, "bands": {}}
    X, Y = xs + x0, ys + y0
    P = np.stack([X, Y], 1).astype(np.float32)
    d = np.sqrt(((P[:, None, :] - SLOT_PTS[None, :, :]) ** 2).sum(2)).min(1)
    m = d > 20.0
    n = int(m.sum())
    if n == 0:
        return {"trail_px": 0, "bands": {}}
    rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
    cols = rgb[ys[m], xs[m]]
    dx, dy = X[m]-CX, Y[m]-CY
    r = np.hypot(dx, dy)
    th = np.degrees(np.arctan2(dy, dx)) % 360.0
    bands = {}
    for (bx, by, br) in RINGS:
        mm = np.abs(r-br) < 12
        if mm.sum() < 8:
            continue
        a = np.sort(np.radians(th[mm]))
        gaps = np.diff(np.concatenate([a, a[:1]+2*math.pi]))
        bands[f"r{br}"] = {"px": int(mm.sum()),
                           "span_deg": round(360.0-math.degrees(gaps.max()), 1),
                           "mean_rgb": [int(v) for v in cols[mm].mean(0).round(0)]}
    return {"trail_px": n, "bands": bands}


SAMPLES = [("3.200", 96, "win0 rise"), ("3.333", 100, "win0 early"),
           ("3.533", 106, "win0 peak"), ("3.667", 110, "win0 decay")]

res = {}
for tstr, fno, note in SAMPLES:
    p = os.path.join(IMPL_DIR, f"wo_s18_impl2_t{tstr}.png")
    if not os.path.exists(p):
        print("MISS", p); continue
    img = cv2.imread(p)
    m = measure(img)
    m["frame"] = fno; m["t"] = float(tstr); m["note"] = note
    res[f"impl2_t{tstr}"] = m
    print(f"t={tstr:6s} f{fno:3d} {note:11s} px={m['trail_px']:5d}")
    for b, info in m["bands"].items():
        print(f"      {b:5s} px={info['px']:5d} span={info['span_deg']:6.1f} rgb={info['mean_rgb']}")

json.dump(res, open(OUT_JSON, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("saved", OUT_JSON)
