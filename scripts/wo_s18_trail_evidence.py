#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
WO-S18 取证脚本：量化源视频右图"拖尾/深色弧段"，并与实现逐帧对比。

只读分析 + 产出证据图/JSON，不改 app.js。

判据（"拖尾候选"）：
    饱和度 30..170（排除灰环 sat<20 与色点核心 sat>200）
    且 离最近实测圆心 > 20px（色点半径 ~11 + 余量）
    —— 即"不是任何色点本体的彩色像素"。
    再按 9 个环带 (±12px) 分带统计像素数、角向跨度、均色。

产物：
    evidence/impl/wo_s18_src_f*.png / wo_s18_impl_f*.png  裁切+参考环叠加
    evidence/impl/wo_s18_cmp_f*.png                       源|实现 并排
    evidence/impl/wo_s18_trail_metrics.json               量化表
    evidence/impl/wo_s18_trailonly_f*.png                 仅拖尾候选像素

用法：
    python scripts/wo_s18_trail_evidence.py            # 源 + 已有实现截图
    python scripts/wo_s18_trail_evidence.py --impl     # 额外重抓实现截图
"""
import os
import sys
import json
import math
import argparse
import hashlib
import shutil
import subprocess
from datetime import datetime, timezone

import numpy as np
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VID = os.environ.get("LOCAL_SOURCE_VIDEO_PATH")
if not VID:
    raise SystemExit("请先设 LOCAL_SOURCE_VIDEO_PATH 指向本地源视频（不入库）")
OUT = os.path.join(ROOT, "evidence", "impl")
CHROME = os.environ.get("CHROME_PATH") or shutil.which("chrome") or shutil.which("msedge")
if not CHROME:
    raise SystemExit("未找到 Chrome/Edge；请设置 CHROME_PATH")
URL = "file:///" + os.path.join(ROOT, "index.html").replace(os.sep, "/") + "?t="
FPS = 30.0

# 右图（状态图）区域
BOX = (600, 250, 1150, 850)
DIAG_C = (872.0, 534.0)
CX, CY = DIAG_C

# 9 个环（cx,cy,r），与 app.js RINGS 一致
RINGS = [
    (872, 534, 218), (872, 534, 160), (872, 534, 104),
    (760, 596, 120), (760, 596, 90), (760, 596, 60),
    (985, 596, 120), (985, 596, 90), (985, 596, 60),
]

# 54 个实测圆心（WO-S14 的 DOT_CENTER，L 已修正）
DOT_CENTER = {
    "U": [[869.58, 443.29], [901.89, 462.25], [928.14, 486.45], [837.6, 461.93], [869.5, 475.3], [895.67, 494.45], [811.48, 486.6], [843.44, 494.32], [869.78, 509.55]],
    "R": [[956.78, 536.76], [965.41, 571.75], [965.4, 609.21], [934.46, 561.23], [937.76, 593.58], [932.81, 627.42], [908.47, 575.99], [908.46, 606.42], [898.6, 637.93]],
    "F": [[782.5, 536.96], [804.94, 561.28], [831.06, 576.5], [774.29, 571.73], [801.6, 593.12], [831.22, 606.4], [773.79, 609.34], [806.43, 627.71], [840.57, 637.94]],
    "D": [[869.69, 673.67], [895.36, 688.94], [927.98, 696.47], [843.6, 689.15], [869.39, 708.17], [902.01, 721.34], [811.1, 696.41], [837.52, 721.24], [869.53, 739.81]],
    "L": [[775.37, 432.39], [765.53, 463.80], [765.76, 494.25], [741.16, 442.51], [736.21, 476.78], [739.59, 508.88], [708.44, 460.82], [708.76, 498.35], [717.17, 533.21]],
    "B": [[963.97, 432.31], [998.52, 442.55], [1030.62, 460.87], [973.52, 463.81], [1003.49, 476.67], [1030.53, 497.96], [973.49, 494.05], [999.63, 508.84], [1022.59, 533.2]],
}
SLOT_PTS = np.array([p for k in DOT_CENTER for p in DOT_CENTER[k]], np.float32)

# app 的 15 个转动窗口（帧号 @30fps），与 app.js SOLVE_WIN 一致
SOLVE_WIN = [[96, 113], [119, 132], [142, 153], [163, 172], [180, 192], [197, 205],
             [213, 223], [228, 236], [243, 251], [259, 267], [275, 284], [292, 303],
             [313, 324], [333, 347], [359, 375]]

# 5 个采样时刻：2 静置 + 3 转层窗口内（峰值/上升/衰减）
SAMPLES = [
    (92, 3.067, "hold S0"),
    (96, 3.200, "win0 rise"),
    (100, 3.333, "win0 early"),
    (106, 3.533, "win0 peak"),
    (110, 3.667, "win0 decay"),
    (116, 3.867, "hold S1"),
]


def in_window(frame):
    for a, b in SOLVE_WIN:
        if a <= frame < b:
            return True
    return False


def measure(img):
    """量化拖尾候选像素（仅右图 BOX 区域内）。"""
    x0, y0, x1, y1 = BOX
    crop = img[y0:y1, x0:x1]
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    sat = hsv[:, :, 1]
    val = hsv[:, :, 2]
    rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)

    ys, xs = np.nonzero((sat > 30) & (sat < 170) & (val > 60))  # 裁切坐标
    if len(xs) == 0:
        return {"trail_px": 0, "bands": {}}

    # 几何量用全图坐标，便于与 DIAG_C / 槽位比较
    X = xs.astype(np.float32) + x0
    Y = ys.astype(np.float32) + y0
    P = np.stack([X, Y], 1)
    d = np.sqrt(((P[:, None, :] - SLOT_PTS[None, :, :]) ** 2).sum(2)).min(1)
    m = d > 20.0

    n = int(m.sum())
    if n == 0:
        return {"trail_px": 0, "bands": {}}

    dx = X[m] - CX
    dy = Y[m] - CY
    r = np.hypot(dx, dy)
    th = np.degrees(np.arctan2(dy, dx)) % 360.0
    cols = rgb[ys[m], xs[m]]

    bands = {}
    for (bx, by, br) in RINGS:
        mm = np.abs(r - br) < 12
        if mm.sum() < 8:
            continue
        a = np.sort(np.radians(th[mm]))
        gaps = np.diff(np.concatenate([a, a[:1] + 2 * math.pi]))
        span = 360.0 - math.degrees(gaps.max())
        bands[f"r{br}"] = {
            "px": int(mm.sum()),
            "span_deg": round(span, 1),
            "mean_rgb": [int(v) for v in cols[mm].mean(axis=0).round(0)],
        }
    return {"trail_px": n, "bands": bands}


def overlay(img, title):
    vis = img.copy()
    ox, oy = BOX[0], BOX[1]
    cv2.circle(vis, (int(CX - ox), int(CY - oy)), 3, (0, 0, 255), -1)
    for (bx, by, br) in RINGS:
        cv2.circle(vis, (int(bx - ox), int(by - oy)), br, (180, 180, 180), 1)
    cv2.putText(vis, title, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 0), 1, cv2.LINE_AA)
    return vis


def trail_only(img):
    """只保留拖尾候选像素，其余涂白，便于目视（仅右图 BOX 区域）。"""
    x0, y0, x1, y1 = BOX
    crop = img[y0:y1, x0:x1]
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    sat = hsv[:, :, 1]
    val = hsv[:, :, 2]
    rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
    ys, xs = np.nonzero((sat > 30) & (sat < 170) & (val > 60))
    vis = np.full_like(crop, 255)
    if len(xs) == 0:
        return vis
    X = xs.astype(np.float32) + x0
    Y = ys.astype(np.float32) + y0
    P = np.stack([X, Y], 1)
    d = np.sqrt(((P[:, None, :] - SLOT_PTS[None, :, :]) ** 2).sum(2)).min(1)
    m = d > 20.0
    vis[ys[m], xs[m]] = rgb[ys[m], xs[m]]
    return vis


def shot(t, path):
    tmp = path + ".tmp"
    try:
        if os.path.exists(tmp):
            os.remove(tmp)
        proc = subprocess.run(
            [CHROME, "--headless", "--disable-gpu", "--no-first-run",
             "--no-default-browser-check", "--disable-extensions",
             "--window-size=1202,1080", "--virtual-time-budget=6000",
             "--screenshot=" + tmp, URL + f"{t:.3f}"],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=60)
        if proc.returncode != 0:
            raise RuntimeError("Chrome 截图失败: " + proc.stderr.strip())
        if not os.path.isfile(tmp) or os.path.getsize(tmp) == 0:
            raise RuntimeError("Chrome 未写出有效截图: " + tmp)
        os.replace(tmp, path)
    except Exception:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def read_frame(idx):
    cap = cv2.VideoCapture(VID)
    cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
    ok, fr = cap.read()
    cap.release()
    return fr if ok else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--impl", action="store_true")
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)

    with open(os.path.join(ROOT, "app.js"), "rb") as fp:
        app_sha256 = hashlib.sha256(fp.read()).hexdigest()
    metrics = {"criterion": "30<sat<170 & val>60 & dist_to_nearest_slot_center>20px",
               "box": BOX, "rings": [list(r) for r in RINGS], "samples": {},
               "provenance": {"generatedAt": datetime.now(timezone.utc).isoformat(),
                              "appSha256": app_sha256, "browser": os.path.basename(CHROME)}}

    print("=" * 74)
    print("WO-S18 拖尾/深色弧段量化（源 vs 实现）")
    print("=" * 74)
    print(f"{'frame':>6} {'t':>7} {'note':>12} {'trail_px':>9} {'bands'}")
    print("-" * 74)

    for (f, t, note) in SAMPLES:
        fr = read_frame(f)
        if fr is None:
            print(f"  [skip] frame {f}")
            continue
        crop = fr[BOX[1]:BOX[3], BOX[0]:BOX[2]].copy()
        res = measure(fr)
        res.update({"frame": f, "t": t, "note": note, "in_solve_window": in_window(f)})
        metrics["samples"][f"src_f{f:03d}"] = res
        cv2.imwrite(os.path.join(OUT, f"wo_s18_src_f{f:03d}.png"),
                    overlay(crop, f"SRC f{f:03d} t={t:.3f} {note}"))
        cv2.imwrite(os.path.join(OUT, f"wo_s18_trailonly_f{f:03d}.png"),
                    trail_only(fr))
        bands = " ".join(f"{k}:{v['px']}px/{v['span_deg']}deg" for k, v in res["bands"].items())
        print(f"{f:>6} {t:>7.3f} {note:>12} {res['trail_px']:>9} {bands}")

    print()
    if args.impl:
        for (f, t, note) in SAMPLES:
            p = os.path.join(OUT, f"wo_s18_impl_t{t:.3f}.png")
            shot(t, p)
            img = cv2.imread(p)
            if img is None:
                print(f"  [skip] impl t={t:.3f}")
                continue
            crop = img[BOX[1]:BOX[3], BOX[0]:BOX[2]].copy()
            res = measure(img)
            res.update({"frame": f, "t": t, "note": note, "in_solve_window": in_window(f)})
            metrics["samples"][f"impl_f{f:03d}"] = res
            cv2.imwrite(os.path.join(OUT, f"wo_s18_impl_f{f:03d}.png"),
                        overlay(crop, f"IMPL t={t:.3f} {note}"))
            # 并排
            src = cv2.imread(os.path.join(OUT, f"wo_s18_src_f{f:03d}.png"))
            both = np.hstack([src, overlay(crop, f"IMPL t={t:.3f} {note}")])
            cv2.imwrite(os.path.join(OUT, f"wo_s18_cmp_f{f:03d}.png"), both)
            bands = " ".join(f"{k}:{v['px']}px/{v['span_deg']}deg" for k, v in res["bands"].items())
            print(f"{f:>6} {t:>7.3f} {'IMPL':>12} {res['trail_px']:>9} {bands}")

    with open(os.path.join(OUT, "wo_s18_trail_metrics.json"), "w", encoding="utf-8") as fp:
        json.dump(metrics, fp, ensure_ascii=False, indent=2)
    print("\nWROTE evidence/impl/wo_s18_trail_metrics.json")


if __name__ == "__main__":
    main()
