#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""WO-S18 生成前后对比图（源 vs 改动前 vs 改动后）。"""
import os
import numpy as np
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMPL = os.path.join(ROOT, "evidence", "impl")

# 源帧（已有）
SRC = {96: "wo_s18_src_f096.png", 100: "wo_s18_src_f100.png",
       106: "wo_s18_src_f106.png", 110: "wo_s18_src_f110.png"}
# 改动前
BEFORE = {96: "wo_s18_impl_f096.png", 100: "wo_s18_impl_f100.png",
          106: "wo_s18_impl_f106.png", 110: "wo_s18_impl_f110.png"}
# 改动后
AFTER = {96: "wo_s18_impl2_t3.200.png", 100: "wo_s18_impl2_t3.333.png",
         106: "wo_s18_impl2_t3.533.png", 110: "wo_s18_impl2_t3.667.png"}

BOX = (600, 250, 1150, 850)
CX, CY = 872, 534


def crop(img):
    x0, y0, x1, y1 = BOX
    return np.ascontiguousarray(img[y0:y1, x0:x1])


def label(img, text):
    cv2.putText(img, text, (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 2, cv2.LINE_AA)
    cv2.putText(img, text, (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 1, cv2.LINE_AA)
    return img


def overlay_rings(img):
    x0, y0 = BOX[0], BOX[1]
    for (bx, by, br) in [(872,534,218),(872,534,160),(872,534,104),
                         (760,596,120),(760,596,90),(760,596,60),
                         (985,596,120),(985,596,90),(985,596,60)]:
        cv2.circle(img, (bx-x0, by-y0), br, (200, 200, 200), 1)
    return img


for fno in [96, 100, 106, 110]:
    src_p = os.path.join(IMPL, SRC[fno])
    bef_p = os.path.join(IMPL, BEFORE[fno])
    aft_p = os.path.join(IMPL, AFTER[fno])
    if not (os.path.exists(src_p) and os.path.exists(bef_p) and os.path.exists(aft_p)):
        print("MISS", fno, src_p, bef_p, aft_p)
        continue
    src = overlay_rings(label(crop(cv2.imread(src_p)), f"src f{fno}"))
    bef = overlay_rings(label(crop(cv2.imread(bef_p)), f"before f{fno}"))
    aft = overlay_rings(label(crop(cv2.imread(aft_p)), f"after f{fno}"))
    # 横向拼接
    h = max(src.shape[0], bef.shape[0], aft.shape[0])
    def pad(im):
        if im.shape[0] < h:
            p = np.full((h - im.shape[0], im.shape[1], 3), 255, np.uint8)
            im = np.vstack([im, p])
        return im
    row = np.hstack([pad(src), pad(bef), pad(aft)])
    out = os.path.join(IMPL, f"wo_s18_cmp3_f{fno}.png")
    cv2.imwrite(out, row)
    print("saved", out, row.shape)
