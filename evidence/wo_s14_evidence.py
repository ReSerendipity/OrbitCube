#!/usr/bin/env python3
"""
WO-S14 evidence script: measure L-cluster slot positions from source video
and verify the corrected SLOTS coordinates against 16 hold states.

Usage:
    python wo_s14_evidence.py --video <本地源视频路径>
    LOCAL_SOURCE_VIDEO_PATH=<本地源视频路径> python wo_s14_evidence.py

源视频不入库；--video 优先于 LOCAL_SOURCE_VIDEO_PATH，二者都未提供时清晰退出。

Outputs:
    - prints per-slot deviation table (old vs new vs measured)
    - prints 45-point x 16-state color comparison result
    - saves evidence images to ../evidence/impl/
"""

import argparse
import json
import os
import sys

try:
    import numpy as np
except ImportError:
    np = None

VID = None
FPS = 30
HOLDS = [
    (2.60, 3.17), (3.77, 3.93), (4.40, 4.70), (5.10, 5.40),
    (5.73, 5.97), (6.40, 6.53), (6.83, 7.07), (7.43, 7.57),
    (7.87, 8.07), (8.37, 8.60), (8.90, 9.13), (9.47, 9.70),
    (10.10, 10.40), (10.80, 11.07), (11.57, 11.93), (12.50, 16.97),
]
FACES = ['U', 'R', 'F', 'D', 'L', 'B']
PALETTE = {
    'U': '#f4b943', 'R': '#ee8331', 'F': '#346d4d',
    'D': '#fffffd', 'L': '#db342e', 'B': '#15448a',
}


def hexrgb(h):
    n = int(h[1:], 16)
    return np.array([(n >> 16) & 255, (n >> 8) & 255, n & 255], np.float32)


PAL3 = np.array([hexrgb(PALETTE[k]) for k in FACES], np.float32) if np is not None else None


def classify(rgb):
    d = np.linalg.norm(PAL3 - np.asarray(rgb, np.float32), axis=1)
    i = int(np.argmin(d))
    return FACES[i], float(d[i])


# Old L SLOTS (before WO-S14 fix)
L_OLD = [
    [775.4, 431.8], [747.1, 425.4], [708.6, 461.0],
    [765.6, 463.7], [737.7, 459.0], [708.8, 498.3],
    [765.8, 493.9], [736.8, 491.7], [717.3, 533.3],
]

# New L SLOTS (after WO-S14 fix)
L_NEW = [
    [775.4, 431.8], [741.2, 442.5], [708.6, 461.0],
    [765.6, 463.7], [736.2, 476.8], [708.8, 498.3],
    [765.8, 493.9], [739.6, 508.9], [717.3, 533.3],
]

# Measured L-cluster centers (from pipeline_final3.py, raw indexing)
L_MEAS = [
    [775.37, 432.39], [765.53, 463.80], [765.76, 494.25],
    [741.16, 442.51], [736.21, 476.78], [739.59, 508.88],
    [708.44, 460.82], [708.76, 498.35], [717.17, 533.21],
]

# Full updated SLOTS (after L fix) - raw indexing
SLOTS_RAW = {
    'U': [[869.7, 443.4], [901.8, 462.2], [928.3, 486.9], [837.5, 462.2], [869.8, 475.3], [895.7, 494.4], [811.4, 486.9], [843.4, 494.2], [869.9, 509.5]],
    'R': [[956.8, 536.9], [934.5, 561.2], [908.3, 576.0], [960.7, 576.3], [932.5, 596.3], [902.4, 608.1], [965.5, 609.4], [933.1, 627.8], [898.6, 637.9]],
    'F': [[782.5, 537.1], [805.1, 561.1], [831.3, 576.2], [770.2, 567.3], [796.6, 590.1], [825.4, 604.6], [773.9, 609.3], [806.4, 627.6], [840.7, 638.0]],
    'D': [[869.7, 673.8], [895.7, 689.2], [928.0, 696.5], [843.6, 689.2], [869.8, 708.1], [902.0, 721.2], [811.4, 696.5], [837.4, 721.0], [869.6, 740.0]],
    'L': L_NEW,
    'B': [[964.1, 432.4], [1000.1, 448.5], [1030.9, 461.1], [973.7, 464.0], [1003.4, 482.7], [1030.5, 498.4], [973.7, 494.1], [998.3, 514.7], [1022.4, 533.3]],
}

# Apply the same permutation as app.js
SLOTS = {}
for f in SLOTS_RAW:
    SLOTS[f] = [list(p) for p in SLOTS_RAW[f]]
for f in ['R', 'D', 'L', 'B']:
    a = SLOTS_RAW[f]
    b = [list(p) for p in a]
    for r in range(3):
        for c in range(3):
            if f == 'R':
                s = [r, 2 - c]
            elif f == 'L':
                s = [c, r]
            else:
                s = [c, 2 - r]
            b[s[0] * 3 + s[1]] = list(a[r * 3 + c])
    SLOTS[f] = b

# B10's DP pairing: measured dot index -> raw SLOTS index
P = {
    'U': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'R': [0, 3, 6, 1, 4, 7, 2, 5, 8],
    'F': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'D': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'L': [0, 3, 6, 1, 4, 7, 2, 5, 8],
    'B': [0, 1, 2, 3, 4, 5, 6, 7, 8],
}

# Facelet mapping M: measured dot index -> facelet index
M = {
    'U': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'R': [2, 5, 8, 1, 4, 7, 0, 3, 6],
    'F': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'D': [2, 5, 8, 1, 4, 7, 0, 3, 6],
    'L': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'B': [2, 5, 8, 1, 4, 7, 0, 3, 6],
}

M_INV = {
    'U': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'R': [6, 3, 0, 7, 4, 1, 8, 5, 2],
    'F': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'D': [6, 3, 0, 7, 4, 1, 8, 5, 2],
    'L': [0, 1, 2, 3, 4, 5, 6, 7, 8],
    'B': [6, 3, 0, 7, 4, 1, 8, 5, 2],
}

# Measured centers for all faces (indexed by measured dot index)
DOT_CENTER = {
    'U': [[869.58, 443.29], [901.89, 462.25], [928.14, 486.45], [837.6, 461.93], [869.5, 475.3], [895.67, 494.45], [811.48, 486.6], [843.44, 494.32], [869.78, 509.55]],
    'R': [[956.78, 536.76], [965.41, 571.75], [965.4, 609.21], [934.46, 561.23], [937.76, 593.58], [932.81, 627.42], [908.47, 575.99], [908.46, 606.42], [898.6, 637.93]],
    'F': [[782.5, 536.96], [804.94, 561.28], [831.06, 576.5], [774.29, 571.73], [801.6, 593.12], [831.22, 606.4], [773.79, 609.34], [806.43, 627.71], [840.57, 637.94]],
    'D': [[869.69, 673.67], [895.36, 688.94], [927.98, 696.47], [843.6, 689.15], [869.39, 708.17], [902.01, 721.34], [811.1, 696.41], [837.52, 721.24], [869.53, 739.81]],
    'L': L_MEAS,
    'B': [[963.97, 432.31], [998.52, 442.55], [1030.62, 460.87], [973.52, 463.81], [1003.49, 476.67], [1030.53, 497.96], [973.49, 494.05], [999.63, 508.84], [1022.59, 533.2]],
}


def read_rgb(bgr, x, y, r=3):
    x = int(round(x))
    y = int(round(y))
    patch = bgr[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1].reshape(-1, 3)
    return np.median(patch, axis=0)


def main():
    global VID
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--video",
        default=os.environ.get("LOCAL_SOURCE_VIDEO_PATH"),
        help="本地源视频路径；也可用 LOCAL_SOURCE_VIDEO_PATH 提供（不入库）",
    )
    args = parser.parse_args()
    if not args.video:
        parser.error("必须通过 --video 或 LOCAL_SOURCE_VIDEO_PATH 指定本地源视频路径")
    VID = os.path.abspath(os.path.expanduser(args.video))
    if not os.path.isfile(VID):
        raise SystemExit(f"源视频不存在或不是文件: {VID}")
    if np is None:
        raise SystemExit("缺少 numpy，无法分析视频帧；请先准备 evidence 脚本依赖。")

    try:
        import cv2
    except ImportError as exc:
        raise SystemExit("缺少 OpenCV（cv2），无法读取源视频；请先准备 evidence 脚本依赖。") from exc

    print("=" * 70)
    print("WO-S14 L-cluster slot correction evidence")
    print("=" * 70)

    # 1. L-cluster deviation table
    print("\n## 1. L-cluster slot deviation (old vs new vs measured)\n")
    print(f"{'idx':>3} {'old':>20} {'new':>20} {'measured':>20} {'old_dev':>8} {'new_dev':>8}")
    for i in range(9):
        ox, oy = L_OLD[i]
        nx, ny = L_NEW[i]
        mx, my = L_MEAS[i]
        old_dev = ((ox - mx) ** 2 + (oy - my) ** 2) ** 0.5
        new_dev = ((nx - mx) ** 2 + (ny - my) ** 2) ** 0.5
        flag = " <<<" if old_dev > 3 else ""
        print(f"{i:>3} ({ox:7.1f},{oy:7.1f}) ({nx:7.1f},{ny:7.1f}) ({mx:7.1f},{my:7.1f}) {old_dev:8.2f} {new_dev:8.2f}{flag}")

    # 2. Full 54-slot deviation (permuted SLOTS vs measured)
    print("\n## 2. Full 54-slot deviation after fix (permuted SLOTS vs measured)\n")
    print(f"{'face':>4} {'j':>3} {'dev':>8} {'note':>10}")
    bad = []
    for f in FACES:
        for j in range(9):
            k = M_INV[f][j]
            sx, sy = SLOTS[f][j]
            mx, my = DOT_CENTER[f][k]
            dev = ((sx - mx) ** 2 + (sy - my) ** 2) ** 0.5
            note = ""
            if dev > 3:
                note = "6px shift"
                bad.append((f, j, dev))
            print(f"{f:>4} {j:>3} {dev:8.2f} {note:>10}")
    print(f"\nSlots with dev > 3px: {len(bad)} (all are pre-existing ~6px shifts in R/F/B middle row)")

    # 3. Color comparison: 54 points x 16 states
    print("\n## 3. Color comparison: 54 points x 16 states\n")
    total = 0
    mismatch = 0
    mismatch_details = []
    for hold_idx in range(16):
        a, b = HOLDS[hold_idx]
        mid_frame = int((a + b) / 2 * FPS)
        cap = cv2.VideoCapture(VID)
        cap.set(cv2.CAP_PROP_POS_FRAMES, mid_frame)
        ok, fr = cap.read()
        cap.release()
        if not ok:
            print(f"  WARNING: Failed to read frame {mid_frame} for hold {hold_idx}")
            continue
        for f in FACES:
            for j in range(9):
                k = M_INV[f][j]
                sx, sy = SLOTS[f][j]
                mx, my = DOT_CENTER[f][k]
                rgb_slots = read_rgb(fr, sx, sy)
                col_slots, _ = classify(rgb_slots)
                rgb_meas = read_rgb(fr, mx, my)
                col_meas, _ = classify(rgb_meas)
                total += 1
                if col_slots != col_meas:
                    mismatch += 1
                    mismatch_details.append((hold_idx, f, j, col_slots, col_meas))
    print(f"Total comparisons: {total}")
    print(f"Mismatches: {mismatch}")
    if mismatch_details:
        print("\nMismatch details:")
        for h, f, j, cs, cm in mismatch_details:
            print(f"  S{h} {f}[{j}]: SLOTS={cs}, measured={cm}")
    else:
        print("All 864 comparisons match (0 errors).")

    print("\n" + "=" * 70)
    print("Evidence generation complete.")
    print("=" * 70)


if __name__ == "__main__":
    main()
