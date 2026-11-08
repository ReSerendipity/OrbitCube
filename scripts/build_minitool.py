#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建小红书 minitool 包：复制 index.html + app.js 到 minitool-build/，压成 dist/orbitcube-minitool-<ver>.zip（内容在 zip 根）。
不上传、不联网。用法: python scripts/build_minitool.py [版本号]"""
import io, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VER = sys.argv[1] if len(sys.argv) > 1 else "1.0.0"
BUILD = os.path.join(ROOT, "minitool-build")
DIST = os.path.join(ROOT, "dist")

shutil.rmtree(BUILD, ignore_errors=True)
os.makedirs(BUILD)
os.makedirs(DIST, exist_ok=True)
for name in ("index.html", "app.js"):
    shutil.copy2(os.path.join(ROOT, name), os.path.join(BUILD, name))
io.open(os.path.join(BUILD, "README.txt"), "w", encoding="utf-8").write(
    "OrbitCube minitool %s\n源: ../index.html ../app.js（构建产物，勿直接改这里）\n" % VER)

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
