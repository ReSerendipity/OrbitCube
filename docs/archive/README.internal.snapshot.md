> **归档快照说明（2026-12-29）**：本文件原为本地 `local/README.internal.md`（按治理 ADR-0019 不入库）。删除本地目录前未单独上传，现从远端 Git 历史最后一次跟踪版本（提交 `c64ee31`，2026-12-05 解除跟踪前）恢复并保存于此，仅作资料留存；文中「私有仓 / active」等状态描述已过时，当前状态见根 README（Public + 暂时归档）。

# OrbitCube · 对内维护说明（README.internal）

> 私有仓按治理 §8 私有仓例外**入库备份**（与 §7.1 同理：尽可能上传作备份）。
> 本文件只写维护者需要的本机口径；对外用法一律看根 `README.md`。

## 1. 定位与台账
- `delivery=tool`、`distribution=none`、`lifecycle=active`、`visibility=private`、`backup=github-only`、`risk=[]`。
- 登记位置：`.github/governance/desired-state.json` 与 `REPOSITORY_GUIDELINES.md` §4 Train Case 表；`.github/dependabot.yml` 按 §12.5 走私有仓豁免，已登记在 `GOVERNANCE-EXCLUSIONS.md` §11.1。
- 登记出处：`.github` PR **#85**（squash 合并 `8db24b5`，2026-11-08），依据 `ADR-0018`；同批入账的还有 `BookSpine-Wall`、`MirrorDuo`、`dsh-superagent-archive`。台账总数 55 → 59，§4 45 → 49 行。
- 平台保护缺口：GitHub Free 对私有仓的 ruleset / 分支保护返回 403，属**平台能力缺口**（ADR-0004）；替代控制为本仓 `.githooks/pre-push`。

## 2. 本地启用钩子
```bash
git config core.hooksPath .githooks     # 一次性
bash .githooks/pre-push origin HEAD     # 手工自测
```
钩子只做三件事：拒绝误跟踪 `AGENTS.md` / `local/`（`local/README.internal.md` 除外）、拒绝误跟踪构建产物（`dist/`、`minitool-build/`）、扫描待推送差异里的密钥形态。

## 3. 验收与出图（本机 Chrome，路径按各自环境）
```bash
# 61 项断言（结果写 document.title）
chrome --headless=new --disable-gpu --virtual-time-budget=2000 \
       --dump-dom "file:///<仓根绝对路径>/index.html?test=1"

# 定点证据帧（导演时间轴纯函数，可重复）
chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1202,1080 \
       --screenshot:"<输出>.png" --virtual-time-budget=1500 \
       "file:///<仓根绝对路径>/index.html?t=13"
```
- 视口参数：`?t=<秒>` 演示定点、`?play=<公式>` 可玩转层、`?rd=<环:弧度>` 旋钮反馈、`?tut=<步>` 教程、`?test=1` 自检。
- 工具 HUD 参数（2026-11-12 新增）：`?tools=1&tab=<0|1|2>` 打开操作/公式/视图页、`?theme=dark` 深色、`?explode=<0..1>` 爆炸度、`?scramble=1` 直接落打乱态、`?solve=1` 真实跑「打乱→两次转层→自动复原」并停在公式页（出「还原公式」已生成态）、`?ui=1` 在证据帧强制显示 HUD。默认 `?t/?play/?rd/?tut/?test` 一律不渲染 HUD，保证演示画面零 UI。
- 证据帧：`evidence/impl/hud_ops_wide.png`、`hud_formula_wide.png`、`hud_view_dark.png`、`hud_ops_tall.png`、`hud_formula_tall.png`、`demo_t13_zero_ui.png`。
- 内置浏览器（Qoder in-app Browser）视口不可见时截图会返回 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`，改走上面的 headless 路径。
- headless `--window-size` 的 `innerWidth` 存在下限（实测最小约 512）；320/360 CSS 宽度已用 Edge CDP 设备视口复验，真机/模拟器仍待复测。

## 4. 小工具包
```bash
python scripts/build_minitool.py 1.1.0        # → minitool-build/ + dist/orbitcube-minitool-1.1.0.zip + 双审计
python scripts/audit_minitool.py ./minitool-build
python scripts/audit_minitool.py dist/orbitcube-minitool-1.1.0.zip
```
- 本仓自审是**前置自检**，不替代官方 `minitool-zip-builder` 的 `audit_artifact.mjs/.py`（需从小红书上传页下载后跑一次）。
- 未实测：Chrome 61 内核、真机/模拟器试玩。交付说明必须带这句。
- `dist/`、`minitool-build/` 为构建产物，不入库（§9）。

## 5. 证据与脱敏
- `evidence/` 为取证链原物（probe JSON、三层抽帧、30 时刻全分辨率帧、联系表、54 槽位拟合、音轨信号、成品截图、并排对照图、自检回包）。
- `evidence/probe.json` 的 `format.filename` 已按保守口径脱敏为 `<LOCAL_SOURCE_VIDEO_PATH>`，脱敏脚本 `scripts/redact_probe.py`，说明见 `docs/01` §9。§13 允许文档叙事保留本机路径，此处属主动收敛，不是规则要求。
- 源视频本体不入库（体积 + 版权），只留派生帧。

## 6. 已知残留与待办
| 项 | 状态 |
|---|---|
| 片尾右图圆族旋转收拢 | ✅ 已复刻（WO-S07）：左右族绕 DIAG_C 逆时针旋转 36°、顶族固定，flyOut(16.85)→erase(18.0) easeIO；残留：参数为证据拟合非精确反解，shrink≈1.0（以旋转为主） |
| 拖尾长度与源中的深色弧段成因 | ✅ 已辨清并复刻（WO-S18）：深色弧段=转层窗口内环带上的固定弧段色带，与色点 hop 无关；随转层进度渐显渐隐（源 f96 突增→f106 峰值→f112 消失），不透明绘制（sat 30~170）。实现为 `TRAIL_ARC` 环带弧段拖尾，角向区间取 hop 并集（外扩 6°）、径向 ±12px、颜色 `rgb(91,109,118)`；残留：hop 并集常覆盖全环（源 r218 实测 142.9°），实现为全环近似，长度偏大 |
| 打乱序列与源逐帧对齐（原估约 10 步公式） | ✅ 已复刻（WO-B10）：实为 15 步、含 S/M/E 三个中层转，`SCRAMBLE` 由 16 个静置态反解唯一得出；16 静置态 facelet 0/864 误差、42 个无歧义槽位置口径 0 不符；时序改帧级转动窗口表 `SOLVE_WIN`（15 段 @30fps）替代等步长。L 簇 3 个贴纸坐标偏差已由 WO-S14 修正（`SLOTS.L[1]`/`L[4]`/`L[7]` → 实测圆心，偏差从 18.1/18.0/17.5px 降至 <0.1px）；剩余 R/F/B 各 3 个中间行槽位有 ~6px 既有偏差，在点半径容差内，颜色比对 864/864 全通过 |
| 320/360 CSS 宽度与 Chrome 61 实测 | 320/360 已用 Edge CDP 设备视口复验；Chrome 61 与真机/模拟器待测 |
| 工具 HUD 真机/模拟器复测 | 待复测：2026-11-12 审查后两台 adb 设备均断连，本轮只在 Chrome headless 4 视口验证（46/46 全绿） |
| 通用魔方求解器 | 不做：「还原」为「打乱 + 用户操作」逆序回放；从演示接管时直接复位并在 UI 如实提示 |
| 官方 minitool 审计 + 上传 + 发布 | 属小红书流水线，需所有者授权与登录态 |

**2026-11-09 决策**：暂不发布，按 `docs/minitool-release-checklist.md` 执行。理由：需登录态与平台授权，且 S24 清单作为发布前门禁尚未完成。解冻条件：所有者 Doro 明确授权并完成 S24 清单。责任人：Doro。

## 7. 并发提示
本仓在 2026-11-08 出现过**另一会话的目录整理**（把 `docs/05–07` 移入 `_archive/执行记录/2026-11/` 并写 `_archive/INDEX.md`）。该 INDEX 声称的本机备份目录 `baseline/orbitcube-docs-backup-20261108/` 经复查**在本机不存在**。接手前先 `git status --short` + `git log --oneline -5`，按治理 §17.5 判定是否有并行 agent，再决定是否动历史。
