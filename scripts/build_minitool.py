#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建小红书 minitool 包：复制 index.html + app.js 到 minitool-build/，压成 dist/orbitcube-minitool-<ver>.zip（内容在 zip 根）。
不上传、不联网。用法: python scripts/build_minitool.py <版本号>（必填，避免在源码里写死版本号）"""
import io, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) < 2 or not sys.argv[1].strip():
    sys.exit("usage: python scripts/build_minitool.py <版本号>")
VER = sys.argv[1].strip()
BUILD = os.path.join(ROOT, "minitool-build")
DIST = os.path.join(ROOT, "dist")

shutil.rmtree(BUILD, ignore_errors=True)
os.makedirs(BUILD)
os.makedirs(DIST, exist_ok=True)
for name in ("index.html", "app.js"):
    shutil.copy2(os.path.join(ROOT, name), os.path.join(BUILD, name))
# 容器仅允许 .html/.css/.js/图片/字体/.json（官方能力清单 §2.6），包内不放 README.txt 等类型外文件

zp = os.path.join(DIST, "orbitcube-minitool-%s.zip" % VER)
with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
    for n in sorted(os.listdir(BUILD)):
        z.write(os.path.join(BUILD, n), n)
print("built:", zp, os.path.getsize(zp), "B")
for t in (BUILD, zp):
    r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "audit_minitool.py"), t])
    print("--- audit %s -> %s" % (t, "PASS" if r.returncode == 0 else "FAIL"))
    if r.returncode:
        sys.exit(1)
