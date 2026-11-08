# 03 · GitHub 检索与轮子判定报告（OrbitCube）

> 日期：2026-11-08 ｜ S2 由研究 agent 执行、主会话复核关键候选（`gh api repos/dedene/jevspin` 实输出：MIT / ★1 / pushed 2026-09-21；并实读 `src/client/graph-layout.ts`）。
> **用户前提修正**：开工时判断「大概率没有现成的」；检索实证为「原作未开源，但同款形态已有多个 MIT 独立复刻」→ 判定三态取 **部分可复用组件**。

## 1. 关键词矩阵（≥8 组，命中数为真实输出）

| # | 关键词组（维度） | GitHub API | 网页/通用 |
|---|---|---|---|
| G1 | rubiks cube css 3d（视觉） | 71 | — |
| G2 | rubik cube permutation visualization（逻辑） | 0 | — |
| G3 | rubik cube orbit / stickers rings（视觉+逻辑） | 10 / 1 | 网页 6 条·0 相关 |
| G4 | rubik cube group theory visualization（逻辑） | 1 | — |
| G5 | rubik cube solver javascript（功能） | 115 | — |
| G6 | 魔方 可视化 网页 动画 开源 圆环（中文） | — | 通用 6 条 |
| G7 | rubik manim（动效） | 8 | — |
| G8 | rubik stereographic / circle packing（视觉） | 0 / 0 | — |
| G9 | rubik cube circular visualization / "9 ring"（组合） | 2 / 1 | — |
| G10 | rubik cube 2d 3d visualization（组合） | 6 | — |
| G11 | rubik cube topology（逻辑） | 2 | — |
| G12 | 欧柚芷 魔方 / github 开源（原作名） | 1·不相关 | 6+6 条·0 相关 |
| G13 | Jevspin / MathFlow cube / "math flow" rubik（原作别名） | 2 / 0 / 0 | 3+4 条 |
| G14 | sticker graph rubik（组合） | 4 | — |

GitHub API 全程未触限流（无 403/429）。原作通道结论：`themathflow` 用户/仓库均 0；cuberoot.me 注明动画受 The Math Flow 启发且 **license unknown** → 原作不开源。

## 2. 候选仓库表（四维匹配度 功能/逻辑/视觉/复用，各 0–2）

| 仓库 | ★ | license | 技术栈 | 评分 | 不可直接复用原因 |
|---|---|---|---|---|---|
| dedene/jevspin | 1 | MIT | TS+Three.js+SVG+Vite | 2/2/1/2=7 | 缺片头飞入/描圆/片尾飞回擦除；壳为求解 demo；★1 |
| chayapolsuriyajan-stack/rubiks-graph-wallpaper | 0 | MIT | JS+Three.js+Lively | 2/2/1/2=7 | 每族 5 圆≠视频 3 圆；~3min 壁纸非 19.7s；缺飞入飞出 |
| malaamorsy/rubik-s-graph | 0 | MIT | 单文件 HTML+Canvas | 2/1/1/2=6 | slice-ring 邻接图，非六簇+三族同心圆；背景偏绿白 |
| Dmitry-dev-pet/rubik-graph-lab | 0 | **无** | JS+Three.js+SVG | 2/2/2/0=6 | 无 license 一票否决 |
| Imakind/rubik-graph | 0 | **无** | 仅 dist 产物 | 2/2/1/0=5 | 无 license 否决；无源码 |
| Brahmpreett/Rubiks-Cube | 72 | **无** | HTML/CSS | 1/0/1/0=2 | 无 license；仅 3D 无轨道图 |

形态确认：jevspin / rubik-graph-lab / Imakind 实现「54 贴纸→三族九环交点、转层=沿圆弧滑动+拖尾」；与本片右图同族形态。

## 3. 五条判据逐条对照

| 判据 | 结论 |
|---|---|
| 视觉形态 | 存在同族（九环+六簇+奶油白），但圆参数/片头片尾与本片不一致 → 部分 |
| 核心交互 | 双视图同转存在（jevspin/wallpaper）；本片 19.7s 导演编排不存在 → 部分 |
| 内容体系 | 本片无书目/文案体系，仅魔方状态 → 存在（通用魔方状态机） |
| 许可与工程可用 | MIT 候选可用但为 TS+Three.js+Vite 工程，与「单文件零依赖」拍板冲突 → 部分 |
| 成熟度 | ★0–1 的近期 AI 复刻件，测试有但社区验证弱 → 不足 |

**判定：部分可复用组件。** 复用边界（按 02 拍板）：**不 vendor 任何仓库代码**；仅借鉴 MIT 件已验证的语义（面→环交点布局思想、转层=弧滑+拖尾、奶油白调色板方向），几何以本片实测为准（`evidence/slots_ordered.json`）。jevspin 调色板（#e8c44b 等）与本片采样（#f4b943 等）不同 → 以本片采样为准。无需 NOTICE 携带（未复制代码），在 README 致谢参考链。

## 4. 缺口矩阵

| 需求点 | GitHub | 本地文档/ sibling | 需自研 |
|---|---|---|---|
| 魔方状态机/转层 | 有（cubejs MIT 等） | 无 | 自研轻量 cubie 模型（零依赖拍板） |
| 3D 圆角魔方渲染 | 有（Three.js 系） | BookSpine-Wall/MirrorDuo 单文件 canvas 经验 | 自研 canvas 正交投影渲染 |
| 右图 54 槽位+9 圆 | 部分（参数不符） | 无 | 自研（实测常量） |
| 转层弧滑+同色拖尾 | 有（jevspin TAIL_MS140） | 无 | 自研等价动效 |
| 片头描圆+点飞入 | 部分（wallpaper 仅描圆） | 无 | **自研** |
| 片尾飞回+擦除+淡出 | 无 | 无 | **自研** |
| 19.7s 导演时间轴 | 无 | MirrorDuo 导演/验收流程 | **自研** |
| 可玩模式/拖拽视角 | 有（freecube MIT） | 无 | 自研输入层 |
| 程序化 BGM | 无 | skill demo-video.md 纯 stdlib BGM 经验 | 自研 WebAudio 小合成器 |

## 5. 本地文档兜底（S3）
- 指定容器目录（本机 `APP\repository`）全仓 grep `rubik|魔方`：仅 MirrorDuo base64 误命中与词库文本 → **无现成魔方实现**。
- 可复用已验证经验：BookSpine-Wall / MirrorDuo 的「单文件 index.html + docs 编号 + evidence 证据链 + 并排视觉对照 + 8 维评分」交付流水线；skill `references/demo-video.md` 的程序化 BGM 与末帧时长坑。