#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""小红书 minitool 容器合规自审（本地零依赖，按 xhs-note-and-minitool SKILL.md §4.2/§4.3 口径）。

用法:
  python scripts/audit_minitool.py ./minitool-build      # 目录
  python scripts/audit_minitool.py ./tool.zip            # zip
退出码 0=PASS，1=FAIL。官方 audit_artifact 需从上传页下载 minitool-zip-builder，本脚本只是本地前置自检，不替代官方审计。
"""
import io, os, re, sys, zipfile

BAN_JS = [
    (r"\bfetch\s*\(", "fetch 联网"),
    (r"\bXMLHttpRequest\b", "XHR 联网"),
    (r"\bWebSocket\b", "WebSocket 联网"),
    (r"\bEventSource\b", "SSE 联网"),
    (r"\bRTCPeerConnection\b", "WebRTC 联网"),
    (r"navigator\s*\.\s*clipboard", "剪贴板 API"),
    (r"execCommand\s*\(", "execCommand（含 copy）"),
    (r"\beval\s*\(", "eval"),
    (r"new\s+Function\s*\(", "new Function"),
    (r"\bWebAssembly\b", "WebAssembly"),
    (r"\bwindow\s*\.\s*open\s*\(", "window.open"),
    (r"\bcreateObjectURL\b", "blob 下载/URL"),
    (r"\.download\s*=", "a[download]"),
    (r"\bimport\s*\(", "动态 import"),
    (r"\bimport\s+[\w{*]", "ES module import"),
    (r"\bexport\s+", "ES module export"),
]
BAN_ES = [
    (r"\?\.", "可选链（ES2020，Chrome 61 不支持）"),
    (r"\?\?", "空值合并（ES2020）"),
    (r"\{\s*\.\.\.", "对象 spread（ES2018）"),
    (r"\bflatMap\b", "Array.flatMap（ES2019）"),
    (r"\bObject\.fromEntries\b", "Object.fromEntries（ES2019）"),
    (r"\bpad(Start|End)\b", "padStart/padEnd（ES2017 可用，但 Chrome 61 起支持，保留提醒）"),
    (r"\broundRect\b", "Canvas roundRect（Chrome 99+）"),
    (r"top-level\s+await|\bawait\b", "await（需 async 化或 ES2017 兼容写法）"),
    (r"#\w+\s*\(", "私有方法（ES2022）"),
]
BAN_HTML = [
    (r"<script[^>]*>(?!\s*</script>)", "内联 <script>（容器只允许包内经典 <script src>）"),
    (r"<script[^>]*type\s*=\s*[\"']module", "type=module"),
    (r"<base\b", "<base>"),
    (r"<iframe\b|<object\b", "iframe/object"),
    (r"\son(click|load|error|change|input|submit|keydown|keyup|pointerdown|touchstart)\s*=", "行内事件属性"),
    (r"javascript\s*:", "javascript: URL"),
    (r"(src|href)\s*=\s*[\"']https?://", "外部域名资源"),
    (r"@import|fonts\.googleapis", "外部字体/CSS"),
]
BAN_CSS = [
    (r"[;{]\s*inset\s*:", "CSS inset（Chrome 87+）"),
    (r"[;{]\s*gap\s*:", "Flex/Grid gap（Chrome 61 需 margin 兜底）"),
    (r"clamp\s*\(|\bmin\s*\(|\bmax\s*\(", "CSS clamp/min/max（需固定值兜底）"),
    (r"aspect-ratio", "CSS aspect-ratio（需 padding 兜底）"),
    (r":focus-visible", ":focus-visible（需补 :focus）"),
    (r"system-ui", "system-ui 字体（Chrome 81+）"),
]

def scan(name, text, rules):
    return [(pat, why, m.start(0) + 1) for pat, why in rules for m in [re.search(pat, text)] if m]

def load(target):
    files = {}
    if os.path.isdir(target):
        for root, _, names in os.walk(target):
            for n in names:
                p = os.path.join(root, n)
                files[os.path.relpath(p, target).replace("\\", "/")] = io.open(p, encoding="utf-8", errors="replace").read()
    else:
        with zipfile.ZipFile(target) as z:
            for n in z.namelist():
                if n.endswith("/"):
                    continue
                files[n] = z.read(n).decode("utf-8", "replace")
    return files

def main():
    target = sys.argv[1] if len(sys.argv) > 1 else "./minitool-build"
    files = load(target)
    errs, warns = [], []
    if "index.html" not in files:
        errs.append("根目录缺 index.html")
    allowed = (".html", ".css", ".js", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg",
               ".woff", ".woff2", ".json")
    for name in files:
        if not name.lower().endswith(allowed):
            errs.append("包内文件类型不在容器允许清单（§2.6）: %s" % name)
    htmls = [n for n in files if n.lower().endswith(".html")]
    if len(htmls) != 1:
        errs.append("入口 .html 必须有且只有一个，实有 %d: %s" % (len(htmls), htmls))
    total = sum(len(v.encode("utf-8")) for v in files.values())
    if total > 2 * 1024 * 1024:
        errs.append("总体积 %d B 超过建议 2 MiB" % total)
    for name, text in sorted(files.items()):
        if name.endswith(".js"):
            for pat, why in BAN_JS + BAN_ES:
                m = re.search(pat, text)
                if m:
                    line = text[:m.start()].count("\n") + 1
                    (warns if "保留提醒" in why else errs).append("%s:%d %s" % (name, line, why))
        if name.endswith(".html"):
            for pat, why in BAN_HTML:
                m = re.search(pat, text)
                if m:
                    errs.append("%s %s -> %s" % (name, why, text[max(0, m.start()):m.start() + 60].replace("\n", " ")))
            css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", text, re.S | re.I))
            for pat, why in BAN_CSS:
                m = re.search(pat, css)
                if m:
                    errs.append("%s <style> %s" % (name, why))
        if name.endswith(".css"):
            for pat, why in BAN_CSS:
                if re.search(pat, text):
                    errs.append("%s %s" % (name, why))
    if not any(v.startswith("app.js") or v.endswith(".js") for v in files):
        warns.append("未发现外部 .js（若逻辑内联在 html 将违反容器规则）")
    print("审计对象: %s ｜ 文件数 %d ｜ 体积 %d B" % (target, len(files), total))
    for w in warns:
        print("  WARN  %s" % w)
    for e in errs:
        print("  FAIL  %s" % e)
    print("VERDICT=%s" % ("PASS" if not errs else "FAIL"))
    return 1 if errs else 0

if __name__ == "__main__":
    sys.exit(main())
