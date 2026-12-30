# Antigravity iPad OS — Design Principles (`PRINCIPLES.md`)

> 规则写法：每条原则必须是可裁决冲突的取舍规则（“当 X 与 Y 冲突时选 X，因为 Z”），按优先级编号 `P1` → `P5`。

---

## P1 — 明确分类边界优先于单一扁平图标墙
- **规则**：当「把所有图标混排在一个 iPad 网格里」与「按**用途心智模型**清晰区分三类实体（① 我的 Projects、② 电脑本地/账号联动 MCP Apps、③ 项目所需 Agent Skills）」发生冲突时，**选三类清晰分区（或专属分组/抽屉）**，因为用户核心痛点是“不知道那么多 agent 和 skills 到底是什么、什么时候用”，扁平混排只会把命令行里的信息过载照搬到桌面上。
- **反例**：把 `figma-use`、`img2threejs`、`Brave`、`TF-personal-blog` 全部平铺在同一行无标签图标里。

## P2 — 一眼看懂“何时用 + 能做什么”优先于完整展示原始 SKILL.md
- **规则**：当「直接渲染冗长的原始 `SKILL.md` Markdown 文档」与「把每个 Skill 提炼成**通俗用途卡片（什么时候用 / 适用项目 / 触发词 / 一键挂载到项目）**，并把原文折叠到二级查看」发生冲突时，**选提炼后的用途卡片**，因为用户需要 3 秒判断某个 Skill 值不值得启用，而不是读 200 行系统提示词。

## P3 — 本地真实自动发现优先于手工硬编码清单
- **规则**：当「前端写死一套固定的 Skills/MCP 示例数据」与「后端实时扫描用户 Mac 本地 `~/.gemini/`、`~/.agents/`、`mcp_config.json` 与 `/Applications`，仅在无数据时回退示例」发生冲突时，**选实时自动发现**，因为用户会不断在电脑端增删 Skills（如刚加的 `design-principles`、`project-goals`、`empirical-research`），硬编码清单第一天就会过时。

## P4 — Liquid Glass 仅用于导航与容器层，内容可读性优先于炫技
- **规则**：当「在正文/技能说明/聊天记录背后叠加高透明毛玻璃」与「仅在桌面组件、Dock、侧边栏和顶栏使用 Liquid Glass，在阅读与 Q&A 内容层使用高对比度深色实底（对比度 ≥ 4.5:1）」发生冲突时，**选内容层高对比度实底**，因为这符合 Apple HIG（`web-build.md`），避免阅读疲劳。

## P5 — 跨芯片零折腾启动优先于依赖原生编译
- **规则**：当「安装最新版需要本地编译的依赖（如 Rust/OpenSSL 编译 `cryptography`）」与「锁定/优先使用预编译 wheel（`PIP_ONLY_BINARY`）以保证 Intel `x86_64` 与 Apple Silicon M4 `arm64` 均能一键跑通」发生冲突时，**选预编译与自动架构适配**，因为用户在 iMac Intel 与 MacBook Air M4 两台机器上并行使用。

## P6 — 创作类工具“零登录本地直开”优先于云端登录墙
- **规则**：当「每次点击 Figma 都需要登录云端账号」与「内置零登录、即开即画、支持直接拖拽/调色/导出代码的本地开源风格 Design Studio（同时保留一键切换云端 Figma/Penpot）」发生冲突时，**选零登录本地直开**，而 Google Drive / GitHub 等强账号数据服务仍保留持久化 OAuth 会话。

## P7 — 纯英文界面 + 真实 App 图标与 90s 像素 Agent 辨识度优先于字母缩写占位
- **规则**：当「用首字母方块临时占位图标并混杂中英文」与「OS 界面保持 100% 纯英文、为 Brave/Figma/Drive/GitHub 绘制高辨识度真实多色图标、为 Agent Skills 打造 90 年代 16-bit 复古像素精灵图标」发生冲突时，**选真实图标 + 复古像素 Agent 视觉体系**，因为这决定了 iPadOS 的第一眼品质与 Agent/App 之间的直觉区分。

## P8 — 真实可用 App 引擎优先于静态 UI 演示假界面
- **规则**：当「用假卡片/假列表模拟 Brave、Figma、Google Drive 的外观」与「在 Electron 中通过持久化 `<webview>` + Chrome User-Agent + OAuth 弹窗放行 + 真实 Brave Shields 广告拦截 + 真实文件下载，让三个 App 像真实桌面应用一样可登录、多标签浏览、矢量绘图导出」发生冲突时，**选真实可用 App 引擎**，因为用户要把 Antigravity iPad OS 当作日常工作桌面而不是静态演示稿。
- **反例**：在 Brave 里只能点两个写死的演示网页，或在 Google Drive 里显示编造的假文件列表。

## P9 — 100% 忠实镜像真实 Antigravity 对话历史优先于编造示例数据
- **规则**：当「用人工编造的示例聊天记录填满 `TF-personal-blog` 和 `tongfang.github.io` 显得好看」与「100% 忠实读取 Mac 本地 `~/.gemini/` 真实 `transcript.jsonl`/SQLite/`agy` 记录，并对纯云端 Remote Agents 提供一键直连真实 `antigravity.google` 登录视图与原样导入，绝不拿假数据冒充真实历史」发生冲突时，**选 100% 忠实镜像与透明状态**，因为虚假的对话上下文会直接破坏信任与后续问答准确性。

## P10 — 底部高频 Dock 快捷直达优先于极简空白底栏
- **规则**：当「为了极简留白去掉底部 Dock 栏（如旧版 Prototype A 底部的说明横条）」与「保留并精修 macOS/iPadOS 悬浮 Liquid Glass Dock（高频 Projects | 分隔线 | Brave/Figma/Drive/GitHub/Sheets | Pixel Agents），带悬停放大与运行状态点」发生冲突时，**选底部高频 Dock**，因为高频 App 一键直达是 OS 级操作效率的核心肌肉记忆。

## P11 — iPhone/iPad 直觉心智模型（零工程师术语）优先于暴露底层技术概念
- **规则**：当「在界面上直接显示工程师术语（如 `MCP`、`SDK`、`JSONL`、`CSP`、`X-Frame-Options`、`persist:`、`SKILL.md`）或弹出技术说明弹窗」与「将所有能力完全翻译为 iPhone/iPad 用户已形成肌肉记忆的交互隐喻（桌面文件夹 `Folder` 展开查看内部全部 Skills、iOS 绿色开关 `Switch` 直观表示是否录用、iMessage 风格对话与语音栏、点开即用的完整 App 界面）」发生冲突时，**选零术语的 iPadOS 心智模型**，因为产品面向的是对 AI/代码零基础但熟悉 iPhone/iPad 的普通用户。
- **反例**：点击 `Strategy` 却看不到里面有哪些 Skills 被录用；或点击 `Brave`/`Figma`/`Google Drive` 弹出一段解释 `CSP` / `git pull` 的工程师弹窗。



