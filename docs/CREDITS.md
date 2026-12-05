# 素材与许可（Credits）

本作品 **OrbitCube（轨道魔方）** 的代码、几何常量、调色板、文案与音效由 **ReSerendipity** 以 **MIT License** 发布（见仓库根目录 `LICENSE`，Copyright © 2026 ReSerendipity）。

下列第三方内容按其各自权属/许可使用，**未随本作品重新许可**。清单同时可在应用内「工具面板 → 视图 → 素材与许可」入口查看（离线可用）。

## 代码

- 本作品为单文件零依赖实现（`index.html` + `app.js`），**未 vendor、未复制**任何第三方仓库代码。
- 开发期检索并研读了以下 MIT 独立复刻件，仅借鉴其已验证的语义（面→环交点布局思想、转层=弧滑+拖尾、奶油白调色板方向），几何与配色以源视频实测为准：

| 仓库 | 作者 | 许可 | 参考点 |
|---|---|---|---|
| [dedene/jevspin](https://github.com/dedene/jevspin) | dedene | MIT | 54 贴纸→三族九环交点、转层弧滑+拖尾 |
| [chayapolsuriyajan-stack/rubiks-graph-wallpaper](https://github.com/chayapolsuriyajan-stack/rubiks-graph-wallpaper) | chayapolsuriyajan-stack | MIT | 描圆动效 |
| [malaamorsy/rubik-s-graph](https://github.com/malaamorsy/rubik-s-graph) | malaamorsy | MIT | 贴纸环图形态 |

- 原作「The Math Flow」（抖音作者「欧柚芷」发布的 19.7s 演示视频）**未开源**。本作品仅以其视频画面作几何/配色测量参照（见 [`01_视频内容分析报告.md`](01_视频内容分析报告.md) 与 [`../evidence/`](../evidence/)），**未复制其任何代码或素材**。

## 字体

| 字体 | 来源 | 许可 | 说明 |
|---|---|---|---|
| 系统字体栈（`-apple-system` / `Segoe UI` / `Arial` / `sans-serif`） | 运行设备系统预装 | 系统许可 | 页面不下载、不嵌入任何字体文件 |

## 音频

- **不包含任何第三方音频文件**。演示 BGM 与音效均为 WebAudio 实时合成（原创），随本作品以 MIT 发布。

## 图像 / 素材

- `assets/cover-1080x1440.png`、`assets/icon-512.png`：本作品渲染产物（原创），随 MIT 发布。
- `evidence/`：开发期测量证据（源视频抽帧、联系表、54 槽位实测、音轨信号、成品与对照截图），非第三方素材。

## 说明

- 第三方仓库保持其原有许可；MIT 发布仅适用于本作品自身的代码、数据与原创素材。
- 检索与「轮子判定」的完整过程见 [`03_GitHub检索与轮子判定报告.md`](03_GitHub检索与轮子判定报告.md)。
