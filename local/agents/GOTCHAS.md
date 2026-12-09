# GOTCHAS（坑点台账）

> 本文件由自进化协议维护：每次踩坑 / 修 bug 后追加到表尾，不删不改历史行。
> 路径优先 `local/agents/GOTCHAS.md`；存量 `docs/agents/GOTCHAS.md` 视为历史分片。
> 不得写密钥 / token / 口令 / 连接串；限制级内容只写指路，不摘正文。

| # | 坑点标题 | 触发场景 | 现象/报错 | 正确做法 | 首次发现日期 |
|---|---|---|---|---|---|
| 1 | headless `--window-size` 拿不到真机窄屏宽度 | 用 `chrome --headless --window-size=320,568` 复验竖屏 | `innerWidth` 被夹到约 512，截图仍是宽屏布局，误判「320 正常」 | 窄屏必须走 CDP `Emulation.setDeviceMetricsOverride`（mobile:true）再截图；`--window-size` 只用于 ≥512 的视口 | 2026-12-08 |
| 2 | 台账被父目录级 ignore 挡住，`!` 反包含写了不生效 | 本仓 `.gitignore` 原为 `（无 local 相关规则，本次新增）`，按 ledger-gate 要求往台账补行后执行 `git add` | `git check-ignore -v` 仍命中 `（无 local 相关规则，本次新增）`，`git add -n` 报 paths are ignored；台账长期只存在于本机，远端无该文件 | 按 ADR-0019 改四段式：`/local/*` → `!/local/agents/` → `/local/agents/*` → `!/local/agents/GOTCHAS.md` → `!/local/agents/REVISION_LOG.md`；验收以 `git add -n` 成功为准，且同目录 `.ledger-baseline.json` 等内部件必须仍被忽略 | 2026-11-12 |
| 3 | 仓内 pre-push 的「local/ 误跟踪」断言与 ADR-0019 冲突，拒绝放行台账 | 按 ADR-0019 把 local/agents/GOTCHAS.md 与 REVISION_LOG.md 纳入版本控制后推送 | `FAIL 误跟踪 local/ 内容（§13.1）: local/agents/GOTCHAS.md local/agents/REVISION_LOG.md` → 推送被拒 | 该断言第 30 行原本只硬编码 `local/README.internal.md` 一个例外；改为 grep -vE 同时放行两份台账。注意 BookSpine-Wall 与 MirrorDuo 的同款断言之所以没拦，是因为两仓 core.hooksPath 未设置、这个钩子根本没接线——同型改动一并落上，避免将来接线时突然判红 | 2026-11-12 |
