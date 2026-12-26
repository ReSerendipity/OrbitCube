# ARCHITECTURE — OrbitCube

> 六节按 `.github/governance/REPOSITORY_GUIDELINES.md` §12.5 条款 5 书写，每节引用本仓真实路径。
> 定位：`delivery=tool`、`distribution=none`、`lifecycle=active`、私有仓。

## 1. 定位

三阶魔方 × 九环轨道图**双视图联动**的单页 HTML 复刻件：既有 19.7s 自动演示叙事（源自演示视频取证），也是可实际操作的玩具——拖左魔方层、拧右图色团、拖右图灰环都会驱动同一转层管线，两视图同帧联动；并内置 5 步实操教程。零依赖、零网络请求，`file://` 双击可跑。

## 2. 组件与依赖方向

代码全部在 `app.js`（1634 行，13 个分区注释块），依赖**单向向下**，无反向引用：

| 分区 | 职责 | 依赖 | 被谁依赖 |
|---|---|---|---|
| 常量 | 实测几何（`SLOTS`/`RINGS`/`CLUSTERS`）、调色板、时间轴表 `T` | — | 全部 |
| 小数学 | 矩阵/旋转/缓动/贝塞尔/`rr()` 圆角路径 | — | 状态机、投影、渲染 |
| 魔方状态机 | 26 cubie 位置+朝向、`applyMove`、`facelets` 54、`pairHops` | 小数学 | 投影、导演、渲染、验收 |
| 视图投影 | 正交投影 `viewMat`/`projDir`/`projPoint` | 小数学 | 渲染、输入命中 |
| 导演时间轴 | `demoAt(t)` 纯函数：由 t 重算阶段/状态/转层/拖尾/视角 | 状态机 | 渲染、验收钩子 |
| 渲染：魔方 | 面片收集→按 view-z 排序→法线背剔→仿射画贴纸 | 投影、常量 | 主循环 |
| 渲染：轨道图 | 9 圆描画/擦除、54 点、弧滑 hop+拖尾、飞入飞出、标签/悬停/旋钮反馈 | 常量、投影 | 主循环 |
| 可玩模式 | `play` 状态、队列、`playAt(dt)`、token 回放游标、`LAYOUT` wide/tall 与 `partMap/partInv` | 状态机 | 输入、渲染 |
| 教程 | `TUT` 5 步、聚光遮罩、手势箭头、按钮命中、实操门槛 | 可玩模式 | 输入、主循环 |
| 工具 HUD | 状态条（徽章/步数/计时/最佳/帮助）、三页面板（操作/公式/视图）、每日挑战与本地成绩、成绩卡、命中数组、随机打乱（普通 10/20/30/50 可选，默认 20；挑战固定 20）与逆序复原、还原公式串（`play.solveText`）、打乱步数单一来源（`SCRAMBLE_N`/`SCRAMBLE_CHOICES`）、主题/缩放/双指捏合、爆炸、Toast、面板滚动 | 状态机、可玩模式、常量 | 输入、主循环、验收 |
| BGM / SFX | WebAudio 程序化铺底；`sfxTurn` 按真实魔方录音包络 + 实测频谱双重校准（起转弱撞 `sfxImpact` → 约 200ms 持续摩擦 `sfxSlide` → 到位强撞 → 磁吸 `sfxSnap`）。整段按真实录音时域纹理重构为 **8–11 个 10–18ms 离散咔嗒串**（每个 = 短带通噪声脉冲，偶数个叠轻谐振，事件间留静音），不再有连续摩擦铺底——真实录音 duty30=0.04 / 11 个局部峰，旧连续层 duty30=0.72 听感等同「刷油漆」；撞击 = 1.4k 带通瞬态 + 三峰模态谐振；轴 bright 系数只作 ±6% 微调；整体 ±8–12% 随机抖动。校准基准：CC0 录音 peak -9.5dBFS / RMS 包络峰 -17.3 / duty30 0.04；重构后三次渲染平均 peak -9.4dBFS、duty30 0.07–0.10、局部峰 9–10 个。按 `mv.ax/ly/dr/q` 与 420ms 连转计数变音色；`batch`/`silent`/`review` 不发声，`win`/`fail`/UI click 与震动沿用原逻辑；SFX 默认开（仅显式关闭后静音），BGM 默认关 | — | 输入、工具 HUD、`playAt` |
| 主循环 / 输入 | rAF、resize、pointerdown/move/up 三通道分派、键盘、滚轮、HUD 命中优先 | 以上全部 | — |
| 验收钩子 | `selfTest()` 72 项结果（71 个布尔断言 + 1 个布局诊断）、`window.__orbit`（含 `tools/hud/formula/review`）、`?t/?play/?rd/?tut/?test/?tools/?theme/?explode/?scramble/?challenge/?solve/?ui` 调试参数 | 以上全部 | 无（终端） |

`index.html` 仅 36 行：样式 + canvas + `<script src="app.js">`，**不含内联脚本**（小红书小工具容器硬要求，见 `docs/10_教程与minitool适配.md`）。

## 3. 数据流

```
演示视频（本机 Downloads）
  └─ ffprobe / ffmpeg 三层抽帧 + 场景检测 + 音轨信号 → evidence/probe.json, frames/, hi/, contact_*.jpg
       └─ Pillow 色彩分割 + 仿射拟合 → evidence/slots_ordered.json（54 槽位坐标、6 簇心、9 圆参数）
            └─ 硬编码为 app.js 顶部常量（SLOTS / RINGS / CLUSTERS / COLORS / T）
                 └─ 魔方状态机（cubie 26 → facelets 54）
                      ├─ 渲染：魔方（左）
                      └─ 渲染：轨道图（右，槽位色 = facelets）
输入（拖层 / 拧色团 / 拖环 / 键盘 / 点击）→ 转层管线（同一 queue + anim）→ 状态机 → 两视图同帧
```

关键不变量：`demoAt(t)` 对任意 t **重算**而非累加，故 `?t=<秒>` 可确定性出图；`pairHops()` 按颜色分组后用匈牙利算法求组内最小总距离配对（n≤9，O(n³)），右图动画不依赖槽位编号正确性；可玩模式所有输入共用 `queue/anim`，撤销在逆步完成时移除逻辑历史，回放只移动 token 游标且不计用户步数。

## 4. 外部依赖

- **运行时零依赖**：无 npm 包、无 CDN、无外链字体/图片、无 `fetch`/XHR/WebSocket。
- 构建/验收期本机工具：Python 3（`scripts/*.py`、Pillow 仅用于取证离线脚本）、Google Chrome headless（`?test=1` 断言与 `?t=` 截图）、`ffprobe`/`ffmpeg`（仅 `docs/01` 取证阶段，产物已落 `evidence/`）。
- 治理件来源：`.editorconfig`、`.gitattributes`、`.github/CODEOWNERS`、`docs/agent-contract.md` 由 `.github/governance/templates/` **复制实例化**，非运行时引用。

## 5. 边界与非目标

- 不复制任何第三方仓库代码：`docs/03` 判定为「部分可复用组件」，仅借鉴 MIT 件的布局语义与形态确认。
- 不搬运源视频音轨；BGM 为纯 WebAudio 合成，默认静音。
- 不反推原作者的群论嵌入数学（视频证据不可反推，`docs/01` §8 已留白）；右图几何以帧内实测为准。
- 不做账号、云存档、关卡化进度；不做多阶魔方（2×2/4×4）。工具 HUD 是可玩模式的**附加层**，不参与演示时间轴、不改变双视图状态机；「还原」为逆序回放而非通用求解器，「步骤回放」只复盘本局 token 序列，成绩存档/排行榜仍不做。
- 小红书笔记发布与小工具上传不在本仓职责，属另一条流水线（`xhs-note-and-minitool`），本仓只负责产出合规的 `minitool-build/` 与 zip。

## 6. 变更影响面

| 改动点 | 会波及 | 必跑 |
|---|---|---|
| 顶部几何常量（`SLOTS`/`RINGS`/`CLUSTERS`/`COLORS`） | `docs/06` 视觉对照全部结论、`docs/07` 评分 | `?t=13` 等 8 视图重截 + 并排判读 |
| 状态机（`applyMove`/`facelets`/`cellRC`/`pairHops`） | 双视图同步、教程实操门槛 | `?test=1`（`sexy6Identity`/`playU4Identity`/`multisetSync`） |
| 时间轴表 `T` | `docs/01` §3 时间轴、演示提示行倒数、`?t=` 证据帧 | `?test=1` + 关键秒重截 |
| 输入层（pointer 三件套 / `dragMove` / `pick*`） | 双向操纵、教程第 2/4 步、点击拾取 | `?test=1`（`ringDrag*`/`cubeDrag*`/`faceTwist*`/`inputClick`） |
| `LAYOUT`（wide/tall）与 `partMap/partInv` | 手机竖屏命中、教程聚光孔与卡片 | 4 组视口跑 `?test=1` |
| 工具 HUD（`drawHUD`/`uiHitLayer`/`queueMove`/`doSolve`/`startReview`） | 双视图命中区域、步数/计时口径、竖屏抽屉滚动 | `?test=1` 72/72 + `?tools=1&tab=0/1/2` 三页截图 + `?solve=1` 还原公式态 + tall 视口 |
| 主题变量 `applyTheme` | 演示画面底色（默认不变）、教程卡片对比度 | `?t=13` 零 UI 回归 + `?theme=dark` 截图 |
| 把逻辑改回内联 `<script>` | 违反小红书容器硬规则 | `python scripts/audit_minitool.py ./minitool-build` |
| 重跑取证脚本 | `evidence/` 全量、`docs/01` 数值 | 同步修订 `docs/01` 表格 |
| 版本字面量 | 仅 `scripts/build_minitool.py` 参数与 `dist/` 文件名 | 不新增第三处版本号 |
