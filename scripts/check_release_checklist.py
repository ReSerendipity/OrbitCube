#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""发布闸门：只读解析 docs/minitool-release-checklist.md 的勾选状态。

用法: python scripts/check_release_checklist.py [清单路径]
退出码 0 = 全部勾选（可进入上传）；1 = 仍有未勾选条目（禁止上传）。
本脚本不修改清单、不执行任何上传/发布动作；清单归并行整改会话维护。
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "minitool-release-checklist.md")
text = io.open(path, encoding="utf-8").read()
items = re.findall(r"^- \[([ xX])\]\s*\*\*([0-9]+\.[0-9]+)[^*]*\*\*", text, re.M)
if not items:
    print("ERR 未解析到任何清单条目: %s" % path)
    sys.exit(2)
unchecked = [num for mark, num in items if mark == " "]
checked = [num for mark, num in items if mark != " "]
print("清单: %s" % os.path.relpath(path, ROOT))
print("条目 %d ｜ 已勾 %d ｜ 未勾 %d" % (len(items), len(checked), len(unchecked)))
for num in unchecked:
    print("  未勾 %s" % num)
print("VERDICT=%s" % ("READY" if not unchecked else "BLOCKED"))
sys.exit(1 if unchecked else 0)
