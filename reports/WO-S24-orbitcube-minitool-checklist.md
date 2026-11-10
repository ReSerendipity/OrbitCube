# WO-S24 报告 · OrbitCube minitool 发布前检查清单

- 工单：`WO-S24-orbitcube-minitool-checklist.md`（批次 W8）
- 仓库：`C:/Users/Doro/APP/repository/OrbitCube`
- 交付物：`docs/minitool-release-checklist.md`（新增）
- 执行方式：只读勘察，未运行审计脚本、未打包、未上传、未发布、未 commit / push
- 执行环境：Windows + PowerShell 7（pwsh）

---

## 一、清单全文

# OrbitCube minitool 发布前检查清单

> 依据：`local/README.internal.md` §6「官方 minitool 审计 + 上传 + 发布属小红书流水线，需所有者授权与登录态」。
> 本清单只判定「能否进入上传」，不执行任何上传 / 发布动作。
> 用法：逐条勾选；每条必须留存证据。任一条不通过即停止，不得进入上传。
> 只读约束：`scripts/audit_minitool.py`、`scripts/build_minitool.py`、`assets/`、`evidence/impl/cover_3x4.png`、`icon_src.png` 为其他 agent 在制品，本清单只引用、不修改。

---

## 一、构建前

- [ ] **1.1 源码干净度（未跟踪 WIP 隔离）**
  - 通过判据：`git status --short` 输出中，`index.html`、`app.js`、`scripts/` 无 ` M`（已修改未提交）行；`dist/`、`minitool-build/` 不出现（构建产物不入库）；未跟踪的 `assets/`、`evidence/impl/*` 与本次发布隔离，不随发布提交。
  - 证据留存：贴 `git status --short` 全量输出到发布记录。

- [ ] **1.2 pre-push 门禁自测**
  - 通过判据：按 `local/README.internal.md` §2 执行 `.githooks/pre-push` 自测，退出码 0，输出无「拒绝」；`git config core.hooksPath` 返回 `.githooks`。
  - 证据留存：钩子输出文本 + `git config core.hooksPath` 回显。

- [ ] **1.3 版本号与产物名一致**
  - 通过判据：构建命令 `python scripts/build_minitool.py X.Y.Z` 的参数 `X.Y.Z`、产出文件 `dist/orbitcube-minitool-X.Y.Z.zip` 的文件名版本号、发布单填写版本号三者逐字符一致。
  - 证据留存：构建命令回显 + `Get-ChildItem -LiteralPath dist` 输出。

- [ ] **1.4 包内文件白名单**
  - 通过判据：zip 内条目恰好为 `index.html`、`app.js` 两个文件，均位于 zip 根目录，无子目录、无其他文件；扩展名落在容器允许清单（`.html` `.css` `.js` `.png` `.jpg` `.jpeg` `.gif` `.webp` `.svg` `.woff` `.woff2` `.json`）内；入口 `.html` 有且只有一个。
  - 证据留存：zip 条目清单（文件名 + 字节数）贴入发布记录。

---

## 二、自动检查

- [ ] **2.1 `selfTest()` 全绿**
  - 通过判据：在 4 组视口（1180×982 wide、512×746 tall、512×642 tall、512×470 wide）分别以 `index.html?test=1` 运行，`document.title` 显示 28 项断言全绿；页面 console 无 `Uncaught`。
  - 证据留存：4 组视口的 `document.title` 回包 + console 输出。

- [ ] **2.2 像素 / 序列回归口径（引用 W4/W5 结果）**
  - 通过判据：以下基线全部满足——① 16 个静置态 facelet 误差 0/864；② 42 个无歧义槽位口径 0 不符；③ 颜色比对 864/864 全通过；④ 打乱序列为 15 步、含 S/M/E 三个中层转，时序按 `SOLVE_WIN` 15 段 @30fps；⑤ 渲染槽位 / 圆参数与 `slots_const.js` 一致，像素断言容差 1px；⑥ L 簇 3 个贴纸坐标偏差 <0.1px，R/F/B 中间行 ~6px 偏差在点半径容差内。
  - 证据留存：W4/W5 已验结论 + 本次 `?test=1` 回包；序列项引用 `local/README.internal.md` §6 表格与 `evidence/impl/wo_s07_metrics.json`、`wo_s18_trail_metrics*.json`。

- [ ] **2.3 包体积上限**
  - 通过判据：zip 内文件总体积 ≤ 2 MiB（`audit_minitool.py` 硬判据，超限即 `FAIL`）；官方上限 10 MiB 为红线，不得触及。当前基线：`orbitcube-minitool-1.1.2.zip` 总体积 41,321 B。
  - 证据留存：审计输出中的「审计对象 / 文件数 / 体积」行。

- [ ] **2.4 容器自审 VERDICT=PASS**
  - 通过判据：`python scripts/audit_minitool.py ./minitool-build` 与 `python scripts/audit_minitool.py dist/orbitcube-minitool-X.Y.Z.zip` 双跑均输出 `VERDICT=PASS`，无 `FAIL` 行；`WARN` 行逐条确认可接受。
  - 证据留存：两次审计输出全文（目录跑 + zip 跑）。

- [ ] **2.5 官方审计已执行（阻塞项）**
  - 通过判据：从小红书上传页下载 `minitool-zip-builder`，运行官方 `audit_artifact.mjs` / `.py`，结论为通过；本仓自审不替代官方审计。
  - 证据留存：官方审计输出全文 + 工具来源记录。未执行前不得上传。

- [ ] **2.6 禁用形态扫描 0 FAIL**
  - 通过判据：audit 脚本 BAN_JS / BAN_ES / BAN_HTML / BAN_CSS 扫描无 `FAIL`——无 `fetch/XHR/WebSocket/EventSource/WebRTC` 联网、无剪贴板 / `execCommand` / `createObjectURL` / `a[download]` / `window.open`、无内联 `<script>`、无 `type=module`、无外部域名资源、无 ES2017+ 语法（`?.` / `??` / 对象 spread / `flatMap` / `Object.fromEntries` / `roundRect` / `await` / 私有方法）、无 `inset` / `gap` / `clamp` / `aspect-ratio` / `:focus-visible` / `system-ui`。
  - 证据留存：audit 输出中的 FAIL / WARN 行（应为空）。

---

## 三、人工检查

- [ ] **3.1 封面 / 图标**
  - 通过判据：`evidence/impl/cover_3x4.png`、`evidence/impl/icon_src.png` 尺寸与平台要求一致，画面无拉伸、无裁切、无占位符残留。
  - 证据留存：封面 / 图标预览图 + 尺寸元数据。判定人：人工判定（Doro）。

- [ ] **3.2 标题文案**
  - 通过判据：小红书标题 / 正文无夸大表述、无违禁词、无敏感词，且与 README 定位一致。
  - 证据留存：文案定稿文本。判定人：人工判定（Doro）。

- [ ] **3.3 平台规范（外链 / 二维码 / 导流）**
  - 通过判据：封面与文案中无外链、无二维码、无站外导流、无联系方式。
  - 证据留存：封面 + 文案检查记录。判定人：人工判定（Doro）。

- [ ] **3.4 许可与素材来源**
  - 通过判据：README「来源与许可」结论仍成立——几何 / 调色板常量来自源视频帧内实测、音频为纯 WebAudio 合成、未复制任何第三方代码；`docs/03` 检索结论未过期。
  - 证据留存：README 许可段落 + `docs/03_GitHub检索与轮子判定报告.md` 结论。判定人：人工判定（Doro）。

- [ ] **3.5 未实测项披露**
  - 通过判据：交付说明中明确写出「Chrome 61 内核、真机 / 模拟器试玩未实测」；320 / 360 CSS 宽度需在真机或 DevTools 设备模式复验。
  - 证据留存：交付说明文本。判定人：人工判定（Doro）。

---

## 四、发布与回滚

- [ ] **4.1 授权与登录态确认**
  - 通过判据：所有者（Doro）已就本次上传 / 发布给出明确授权；发布浏览器中小红书登录态有效且账号为指定账号。
  - 证据留存：授权消息记录 + 登录态确认时间。判定人：人工判定（Doro）。

- [ ] **4.2 上传后校验（哈希 / 可打开）**
  - 通过判据：上传完成后重新获取平台侧产物，其 SHA256 与本地 `Get-FileHash` 值一致；平台侧可正常加载（入口为 `index.html`，`?test=1` 28 项全绿）。
  - 证据留存：本地 / 平台侧哈希对照 + 平台侧自检截图。

- [ ] **4.3 失败回滚步骤**
  - 通过判据：若上传后校验失败或平台驳回，立即下架 / 删除该版本产物，并以上一可用版本 zip 作为回滚目标；回滚后平台侧可正常打开。
  - 证据留存：平台下架 / 删除操作回执 + 回滚 zip 的 SHA256。

- [ ] **4.4 回滚后动作**
  - 通过判据：回滚完成后通知所有者并记录失败原因；在重新通过本清单全部条目前，不得再次上传。
  - 证据留存：失败记录文档。判定人：人工判定（Doro）。

---

## 二、与 README.internal §6 的对应关系

README.internal §6 最后一行：「官方 minitool 审计 + 上传 + 发布 ｜ 属小红书流水线，需所有者授权与登录态」。清单把这一行拆成可判定条目：

| §6 原始口径 | 清单落点 |
|---|---|
| 官方 minitool 审计 | 2.4 容器自审 VERDICT=PASS（本地前置）；2.5 官方审计已执行（阻塞项）；2.6 禁用形态扫描 0 FAIL |
| 上传 | 4.1 授权与登录态确认；4.2 上传后校验（哈希 / 可打开） |
| 发布 | 4.1 授权；4.3 失败回滚步骤；4.4 回滚后动作 |
| 需所有者授权与登录态 | 4.1（人工判定，Doro） |
| 本仓自审是前置自检，不替代官方审计 | 2.4 与 2.5 分列，2.5 标注阻塞 |
| 未实测：Chrome 61 内核、真机 / 模拟器试玩 | 3.5 未实测项披露（人工判定，Doro） |

清单同时覆盖 §6 之前的既有事实基线，保证发布前不回归：

| 事实基线出处 | 清单落点 |
|---|---|
| README「小红书小工具包」审计 / 打包调用方式 | 1.3 版本号一致；2.4 双跑审计 |
| README.internal §4 小工具包命令 | 1.3、2.4 |
| README.internal §2 本地启用钩子 | 1.2 pre-push 门禁自测 |
| README.internal §6 表格（WO-S07 / S14 / S18 / B10 结论） | 2.2 像素 / 序列回归口径 |
| docs/10 §2 体积上限 10 MiB / 建议 ≤2 MiB、zip 14.8 KB | 2.3 包体积上限 |
| docs/10 §4 4 组视口 28 项断言 | 2.1 selfTest() 全绿 |
| docs/10 §5 未做与边界 | 3.5 未实测项披露 |
| README「来源与许可」 | 3.4 许可与素材来源 |

---

## 三、执行说明与只读边界

- 已读：`local/README.internal.md`（含 §6）、根 `README.md`、`docs/10_教程与minitool适配.md`、`docs/agent-contract.md`、`scripts/audit_minitool.py`（只读引用，未运行）、`dist/` 产物清单、`minitool-build/` 文件清单。
- 未做（按工单红线）：未运行 `audit_minitool.py`、未运行 `build_minitool.py`、未打包、未上传、未发布、未改 README、未 commit / push、未 force。
- 未触碰在制品：`scripts/audit_minitool.py`、`scripts/build_minitool.py`、`assets/`、`evidence/impl/cover_3x4.png`、`icon_src.png` 均保持原状。

## 四、基线观察（只读，供验收参考）

- `dist/` 现有 4 个产物：`orbitcube-minitool-1.0.0.zip`、`1.1.0.zip`、`1.1.1.zip`、`1.1.2.zip`。
- SHA256：`1.0.0` 与 `1.1.2` 哈希相同（`49599856…19DAE1`），`1.1.0` 为 `6925DE52…6B22D0`，`1.1.1` 为 `2887B9B4…61643D`。同哈希说明 1.0.0 与 1.1.2 内容一致，发布前需确认实际发布版本，避免误传。
- `orbitcube-minitool-1.1.2.zip` 内含 `app.js`（40,604 B）与 `index.html`（717 B），合计 41,321 B，位于 zip 根，符合白名单。
- `minitool-build/` 当前同样为 `app.js` + `index.html` 两个文件。
- 开工时 `git status --short` 已存在其他 agent 的 WIP 改动（`app.js`、`local/README.internal.md`、`scripts/audit_minitool.py`、`scripts/build_minitool.py`、`assets/`、`evidence/impl/*` 等）；本单未新增此类改动。
