# 10 · 游戏内教程 + 小红书小工具适配

> 日期：2026-11-08 ｜ 触发：用户「右侧还是不会使用，请在游戏中给一个教程」+ 指定读取 skill `xhs-note-and-minitool`。

## 1. 游戏内分步教程（canvas 绘制，无 DOM/内联事件）
5 步，重点在第 3–4 步把右图讲成「魔方的状态图」并让用户**亲手拧一次**：

| 步 | 标题 | 门槛 |
|---|---|---|
| 1 | 两个视图 | 点「下一步」 |
| 2 | 先转左边 | **实操**：拖左魔方任意层，转成功才自动进下一步 |
| 3 | 右边跟着变 | 讲清「色团颜色=该面真实颜色；六团单色=已复原」 |
| 4 | 从右边拧 | **实操**：绕簇心拧右图任意色团，转成功才进下一步 |
| 5 | 灰环与视角 | 讲 9 环=6 面+3 中层（顶族 U/E/D、左族 R/M/L、右族 F/S/B） |

- 形态：奶油白遮罩 + 聚光挖孔（`fill('evenodd')`）+ 手势箭头（拖拽双箭头 / 拧转圆箭头 / 环弧箭头）+ 底部卡片（标题、进度点、正文、按钮「跳过教程 / 上一步 / 下一步」）。
- 触发：首次进入可玩自动开启；`T` 随时重播；`Esc`/「跳过教程」关闭并记 `localStorage`（try/catch 兜底，读不到就每次提示）。
- 教程激活时底部提示行让位（不叠两层文字）；按钮命中在 pointerdown 最前拦截，其余区域照常可操作（第 2/4 步正是要用户操作）。
- 证据：`evidence/impl/tut0.png`、`tut1.png`、`tut3.png`、`tut4.png`、`tall_tut3.png`（手机竖屏）。

## 2. 容器合规改造（skill §4.2/§4.3）
| 规则 | 改造 |
|---|---|
| 禁内联 `<script>` | 逻辑拆到 `app.js`，`index.html` 只留 `<script src="app.js">` 经典脚本；`file://` 双击仍可跑 |
| ES2017 上限 | `flatMap`→显式循环；对象 spread `{...m}`→字面量（SOLVE、playAt.turn）；`ctx.roundRect`（Chrome 99+）→`rr()` arcTo 实现 |
| 字体 | `system-ui`（Chrome 81+）→`-apple-system,"Segoe UI",Arial` / canvas 用 `sans-serif` |
| CSS 回退 | 补 `-webkit-user-select`；`left/right` 显式写；未用 `inset/gap/clamp/aspect-ratio/:focus-visible` |
| 禁网/剪贴板/下载 | 复核：无 `fetch/XHR/WebSocket/EventSource`、无 `clipboard/execCommand`、无 `createObjectURL/window.open/a[download]`；`AudioNode.connect` 链式改分步 |
| 体积 | zip 14.8 KB（上限 10 MiB，建议 ≤2 MiB）；`index.html` 在 zip 根 |

自审：`scripts/audit_minitool.py`（本地零依赖，目录与 zip 双跑）→ **VERDICT=PASS**。
打包：`python scripts/build_minitool.py <版本号>` → `minitool-build/` + `dist/orbitcube-minitool-<版本号>.zip`。
官方 `audit_artifact.mjs/.py` 需从上传页下载 `minitool-zip-builder`，本脚本只是前置自检，**不替代官方审计**。

## 3. 手机竖屏适配（教程之外的可用性前提）
- 竖屏（宽高比 <1.02）切 `tall` 布局：设计盒 560×1160，魔方在上、轨道图在下（图缩放 0.92），点击/拖拽/拧转坐标经 `partMap/partInv` 双向换算，教程聚光孔与卡片随布局自适应。
- 横屏维持原 1202×1080 并排布局，视觉常量不变（实测魔方包围盒换算回设计坐标 x104–504，与源视频 x95–520 对齐，无回归）。

## 4. 验证
`index.html?test=1` 在 4 组视口各 **72 项结果全绿**（71 个布尔断言 + 1 个布局诊断；含教程 5 项：开启/步骤0/实操自动进阶/按钮命中/关闭）。
> 2026-11-12 补记：工具 HUD 补全后自检从 28 扩到 46（新增 18 项）；2026-12-09 再扩到 68（布局/参数/触屏/主题 22 项），随后玩法扩展（成绩/挑战纯函数）增至 72。本节的 28/46/68 为历史记录，现行判据以 `docs/minitool-release-checklist.md` 为准。
- 1180×982 wide、512×746 tall、512×642 tall、512×470 wide。
- 页面 console 无 `Uncaught`（仅 Chrome 自身扩展注册噪声）。

## 5. 未做与边界（按 skill 硬边界停在人工前）
- 未登录创服平台、未上传 zip、未点任何发布/协议勾选。
- **Chrome 61 与真机/模拟器未实测**：headless `--window-size` 最小 innerWidth 实测被夹到 512，320/360 CSS 宽度需在真机或 DevTools 设备模式复验。
- 小红书图集/文案/笔记预填未开始（需要用户已登录浏览器与明确授权）。