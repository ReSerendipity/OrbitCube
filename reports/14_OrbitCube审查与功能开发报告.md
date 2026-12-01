# 14 · OrbitCube 审查、功能开发与安全审计报告

> 日期：2026-11-28 ｜ 基线：`03a2b88`，工作树干净 ｜ 范围：代码审查、步骤回放/撤销、窄面板、零网络/取证审计、结构文档。
> 约束遵守：未 push、未提交、未删改用户数据、未下载模型权重、未伪造 UI 或截图；未覆盖 `minitool-build/` 或 `dist/`。

## 0. 结论摘要

- **P0：0 项。** 未发现会导致数据损坏、外部泄密或不可恢复操作的 P0 问题。
- **本轮修复 4 个 P1：** 竖屏飞入/飞出坐标换算、队列中撤销计步、容器静态门禁红灯、截图失败复用旧图。
- **新增功能：** 操作页「回放 / 上一步 / 下一步 / 退出回放」；撤销改为逆步完成时同步历史与步数。
- **窄面板：** 320/360/390 CSS 视口已复验，HUD、公式输入框与 Toast 字号随缩放调整。
- **验证：** 68 项自检在 1202×1080、390×844、360×740、320×568 全部通过；`file://` 仅请求入口与 `app.js`，零异常、零 console error。
- **性能：** 同环境 HEAD 与改动版均约 60fps，p95 约 16.7–16.8ms；5 秒堆增量相近，未据此声称无泄漏。
- **文档：** 新增 `docs/13_交互与教学流程.md`，同步 README、ARCHITECTURE、文档索引与发布清单。

## 1. 代码审查

### 1.1 问题清单

| ID | 严重度 | 位置 | 原因 | 修法 / 状态 |
|---|---|---|---|---|
| C-01 | P1 | `app.js:332-334` | tall 布局直接把魔方设计坐标交给 `partInv('diag')`，飞入/飞出源点没有经过 cube→layout→diag 换算 | **已修**：先 `partMap('cube')` 再 `partInv('diag')`；改动前后 390×844 飞行帧差异落在预期飞行区域，见 `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/image-diff.json:20-36` |
| C-02 | P1 | `app.js:389-397`、`app.js:777-786` | 原撤销在入队时立即 `history.pop()` 并减步数，而步数在动画完成才增加；连续撤销待执行步骤会出现历史、队列、计步不一致 | **已修**：逆步携带 `undoIndex/undoTok`，完成时移除对应历史并减 1；新增 `queuedUndoNetZero` 断言 `app.js:1200` |
| C-03 | P1 | `index.html:16`、`scripts/audit_minitool.py:51-58` | 入口使用 CSS `max()`，容器审计明确禁止 `min()/max()`，基线审计为 FAIL | **已修**：改为 `top:20px` + `top:calc(20px + env(safe-area-inset-top))`；隔离 staging 审计 PASS，见 `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/final-checks.txt:5-7` |
| C-04 | P1 | `scripts/wo_s18_trail_evidence.py:171-189` | 原 `shot()` 丢弃 Chrome stderr/返回码；截图失败时可能读到同名旧图并继续写“成功”指标 | **已修**：临时文件截图、返回码/文件校验、原子替换；metrics 记录 `appSha256/generatedAt/browser`，见 `scripts/wo_s18_trail_evidence.py:211-212` |
| C-05 | P2 | `app.js:189-198` | `pairHops()` 只按“同色 + 最近距离”贪心配对，不跟踪 cubie 身份；同色贴纸可能走非物理但视觉合理的路径 | **保留**：改为 cubie 身份映射会扩大状态/渲染改动面；当前多重集同步断言全绿 |
| C-06 | P2 | `app.js:92-124`、`app.js:348-356` | `trailArcs()` 以 `DIAG_C` 为角中心且只返回 `RINGS[0]`，实际是外环深色弧近似；跨 ±π 合并也可能拆段 | **保留**：与源视频仅能拟合的现实一致；需要新的逐帧量化才能缩小近似 |
| C-07 | P2 | `app.js:223-230`、`app.js:503-505` | 演示转层中接管取已提交状态，不保留半帧角，画面会从插值态跳回转层前态 | **保留**：可改为“完成当前步”或“采用 after 态”，但会改变接管语义，建议单独立项 |
| C-08 | P2 | `app.js:391`、`app.js:469` | 帧间隔被钳到 50ms，且单帧只推进一个动画；低帧率下动画会慢于墙钟，剩余 dt 也未结转 | **保留**：60fps 基线无长任务；若做低端机优化，应改为绝对时间并结转余量 |
| C-09 | P2 | `app.js:163`、`app.js:1282-1283` | `?play=` 未校验 token，非法首字母会让 `parseMove()` 访问不存在的 `MOVES` 项并抛错 | **保留**：本地调试参数健壮性问题；最小修法是先正则过滤再 `map(parseMove)` |
| C-10 | P2 | `scripts/wo_s07_evidence.py:8-19` | 另一个取证脚本仍硬编码 Chrome 路径、丢弃返回码，存在与 C-04 相同的旧图风险 | **保留建议**：复用本轮 `wo_s18` 的 `CHROME_PATH/which`、临时文件、原子替换与哈希 Provenance 模式 |

### 1.2 双视图同步、动画与演出时序判断

- 双视图共享同一次 `applyMove` 提交和同一 `pairHops` 结果，`app.js:387-410` 保持同帧；68 项断言中的 `multisetSync/bidirSync/faceTwistApplied` 均通过。
- 导演时间轴仍由 `T` 与 `SOLVE_WIN` 单一来源驱动，`app.js:209-238`；本轮未改几何常量、转层窗口或片头片尾时刻。
- `?t=13` 新旧截图平均绝对差约 0.36–0.41/255，差异仅抗锯齿/缩放量级，未引入 UI，见 `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/image-diff.json:2-18`。

## 2. 功能开发

### 2.1 三种方案与取舍

| 方案 | 做法 | 优点 | 代价 | 结论 |
|---|---|---|---|---|
| A | Token 时间线 + 回放游标，复用 `queue/anim` | 影响面最小；无持久化；内存增量低；保持单文件/ES2017 | 只能按 token 逻辑序列回放，不保存原始墙钟节奏 | **采用（推荐）** |
| B | 每步保存完整 cubie 快照 | 任意跳转、恢复最直接 | 每步保存 26 cubie 位置/朝向，内存与序列化复杂度显著增加 | 不采用 |
| C | 独立回放引擎 / Worker | 隔离性最好 | 破坏单文件与零依赖边界，增加消息协议和测试面 | 不采用 |

### 2.2 实现内容

- 回放状态：`play.review/reviewIndex/reviewActive`，`app.js:377-378`。
- 收口时保存 `scramble + history` token 序列，`app.js:385-386`。
- 回放进入、前进、后退、退出：`app.js:788-806`。
- 操作页四按钮与状态条 `回放 i/n`：`app.js:872-879`、`app.js:974`。
- 撤销完成时清理逻辑历史：`app.js:389-397`、`app.js:777-786`。
- 窄屏字号：HS 上限 1.9、公式输入框与 Toast 使用 `hudPx()`，`app.js:455`、`app.js:832`、`app.js:1014-1016`。
- 自检视口 drag 使用布局安全点，避免 360/320 误判，`app.js:1095-1099`。

真实交互回包：`U R → 回放 → 下一步` 后 `review.index=1,total=2,solved=false`，见 `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/review-state.json:38-66`；对应真实截图 `post/review-390.png`。

### 2.3 自测命令与结果

| 命令 / 检查 | 结果 | 证据 |
|---|---|---|
| `node --check app.js` | PASS | `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/final-checks.txt:1-2` |
| `python -m py_compile scripts/wo_s18_trail_evidence.py` | PASS | 同上 `:3-4` |
| `python scripts/audit_minitool.py <隔离 staging>` | PASS，2 文件，89,034 B | 同上 `:5-7` |
| `index.html?test=1` × 4 视口 | 68/68，0 失败 | `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post-selftest.json:11-12,34-35,57-58,80-81` |
| `file://` CDP 实测 | 68/68，0 exception，0 console error | `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/cdp-validation.json:4,37-38` |
| 截图脚本失败/成功路径 | 失败保留旧图且清临时文件；成功原子替换 | 本轮 Python monkeypatch 实测，`old_preserved=True / atomic_replace=True` |

### 2.4 帧率与内存基线

环境：Edge 157 headless，390×844，5 秒采样，`performance.memory` 与 rAF 间隔。

| 场景 | 版本 | 平均 FPS | p95 帧间隔 | 堆增量 | long task |
|---|---|---:|---:|---:|---|
| demo `?t=13` | HEAD | 59.60 | 16.8ms | +1.46MB | 54ms ×1 |
| demo `?t=13` | 改动后 | 60.00 | 16.7ms | +1.65MB | 0 |
| play HUD | HEAD | 60.00 | 16.7ms | +1.53MB | 0 |
| play HUD | 改动后 | 59.80 | 16.7ms | +1.50MB | 0 |

证据：`.qoder/better-harness-runs/2026-11-28-orbitcube-audit/baseline/perf-headless.json:4,8`；`.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/cdp-validation.json:44,48`。堆增量为单次短采样且受 GC 影响，只作为基线，不作为“无泄漏”证明。

## 3. 安全审计

### 3.1 零网络承诺

- 静态扫描：`app.js/index.html` 无 `fetch/XMLHttpRequest/WebSocket/EventSource/sendBeacon/WebRTC`，无外部 `src/href/@import/url()`；唯一脚本入口是 `index.html:34` 的本地 `app.js`。
- 运行时 CDP：`file://` 请求仅 `index.html?test=1` 与 `app.js`，见 `.qoder/better-harness-runs/2026-11-28-orbitcube-audit/post/cdp-validation.json:10-35`；0 exception、0 console error，见 `:37-38`。
- 结论：**当前运行本体满足零外部网络请求**。本地预览服务器产生的 `127.0.0.1` 请求属于测试台，不是应用外部依赖。

### 3.2 本地文件与存储

- 应用无 `FileReader`、文件选择器或本地路径读取 API；Query 参数只驱动演示/调试状态。
- 仅 `localStorage` 两个布尔标记：`orbitcube.tut`、`orbitcube.taphint`，见 `app.js:602-603,695-699`；均有 try/catch，不读取用户文件。
- 取证脚本通过 `LOCAL_SOURCE_VIDEO_PATH` 读取本机源视频，源视频不入库，见 `scripts/wo_s18_trail_evidence.py:38-40`。

### 3.3 截图证据真实性

- 本轮截图来自真实 `file://`/本地页面渲染路径，未注入假状态；回放截图由真实 `__orbit.formula/review/reviewStep` 驱动。
- `wo_s18` 已增加原子截图与 app 哈希 Provenance，`scripts/wo_s18_trail_evidence.py:171-189,211-212`。
- 仍有风险：`wo_s07` 未同步加固，见 C-10；历史 PNG 不含拍摄命令/提交哈希元数据，Git 历史只能证明入库版本，不能单独证明生成时刻。

### 3.4 依赖与加固建议

- **依赖升级：无。** 本轮未引入 npm/Python 运行时依赖，不影响锁文件或供应链。
- 建议后续将 `wo_s07` 的截图逻辑与 `wo_s18` 去重为同一小工具函数，并记录 `appSha256 + 截图 SHA256 + UTC 时间 + 浏览器版本`。
- 建议为 `?play=` 增加白名单校验，避免本地恶意链接导致页面脚本异常。

## 4. 结构梳理与文档

- 目录职责树：`docs/13_交互与教学流程.md:6-24`。
- 状态机与渲染分层：`docs/13_交互与教学流程.md:43-61`。
- 交互与 5 步教学流程：`docs/13_交互与教学流程.md:63-83`。
- 窄面板口径：`docs/13_交互与教学流程.md:85-90`。
- 运行/构建/测试命令：`docs/13_交互与教学流程.md:92-113`。
- `ARCHITECTURE.md:12` 已同步为 1302 行；`README.md` 已补回放入口、68 项自检与 320/360 复验口径。

## 5. 未覆盖与下一步

1. Chrome 61、Android/iOS 真机、模拟器未实测。
2. 官方小红书 `audit_artifact` 未运行；未上传、未发布。
3. `minitool-build/` 与 `dist/` 未重建，避免覆盖既有构建产物。
4. C-05–C-10 为保留 P2，建议按“低端机性能 / 取证脚本统一 / 调试参数校验”拆分后续工单。
5. 本轮未提交、未 push；`.qoder/better-harness-runs/2026-11-28-orbitcube-audit/` 仅为本轮审计产物。
