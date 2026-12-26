#!/usr/bin/env python3
"""WO-S07 证据生成：源 vs 实现并排对比图（t13/t17.4/t18.0）。产物落 evidence/impl/（未跟踪）。"""
import os, json, shutil, subprocess, tempfile
import numpy as np
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def find_browser():
    """按 CHROME_PATH → PATH → 常见安装位置解析浏览器，避免写死某一台机器的路径。"""
    cands = [os.environ.get("CHROME_PATH"),
             shutil.which("chrome"), shutil.which("msedge"),
             shutil.which("google-chrome"), shutil.which("chromium"),
             r"C:\Program Files\Google\Chrome\Application\chrome.exe",
             r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
             r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
             r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
             "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for c in cands:
        if c and os.path.isfile(c):
            return c
    raise SystemExit("未找到 Chrome/Edge；请设置 CHROME_PATH")

CHROME = find_browser()
BOX = (600, 250, 1150, 850)  # 右图区域
OUT = os.path.join(ROOT, "evidence", "impl")
os.makedirs(OUT, exist_ok=True)

def shot(t, path):
    url = "file:///" + os.path.join(ROOT, "index.html").replace(os.sep, "/") + "?t=" + t.lstrip("t")
    if os.path.exists(path):
        os.remove(path)
    proc = subprocess.run([CHROME, "--headless", "--disable-gpu", "--no-first-run",
                    "--no-default-browser-check", "--disable-extensions",
                    "--window-size=1202,1080", "--virtual-time-budget=6000",
                    "--screenshot=" + path, url],
                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=60)
    if proc.returncode != 0 or not os.path.isfile(path) or os.path.getsize(path) == 0:
        raise RuntimeError("浏览器截图失败: " + (proc.stderr or "").strip()[:200])

def gray_mask(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    return cv2.inRange(hsv, (0, 0, 120), (180, 60, 200))

def centroid(m):
    ys, xs = np.nonzero(m)
    if len(xs) == 0: return None
    return [round(float(xs.mean()), 1), round(float(ys.mean()), 1), int(len(xs))]

pairs = [
    ("t13.0", "evidence/hi/t13.0.jpg",  "wo_s07_cmp_t13.png"),
    ("t17.4", "evidence/hi/t17.4.jpg",  "wo_s07_cmp_t17.4.png"),
    ("t18.0", "evidence/hi/t18.0.jpg",  "wo_s07_cmp_t18.png"),
]
metrics = {}
for t, src, out in pairs:
    impl_png = os.path.join(OUT, "wo_s07_impl_t" + t.lstrip("t") + ".png")
    shot(t, impl_png)
    a = cv2.imread(os.path.join(ROOT, src)); b = cv2.imread(impl_png)
    ra = a[BOX[1]:BOX[3], BOX[0]:BOX[2]]; rb = b[BOX[1]:BOX[3], BOX[0]:BOX[2]]
    h, w = ra.shape[:2]
    ra2 = cv2.resize(ra, (int(w*0.62), int(h*0.62)))
    rb2 = cv2.resize(rb, (int(w*0.62), int(h*0.62)))
    both = np.hstack([ra2, rb2])
    cv2.imwrite(os.path.join(OUT, out), both)
    ma = gray_mask(ra); mb = gray_mask(rb)
    metrics[t] = {"src": centroid(ma), "impl": centroid(mb)}
    print("WROTE", out, both.shape, metrics[t])

with open(os.path.join(OUT, "wo_s07_metrics.json"), "w") as f:
    json.dump(metrics, f, ensure_ascii=False, indent=2)
print(json.dumps(metrics, ensure_ascii=False, indent=2))
