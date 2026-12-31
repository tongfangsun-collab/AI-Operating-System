# AI Operating System（AI 操作系统）

<p align="left">
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

### **AI 不应该只是一个聊天框，它应该是一个操作系统。**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Agent Skill: Claude Code | Codex | Antigravity](https://img.shields.io/badge/Agent%20Skill-Claude%20Code%20%7C%20Codex%20%7C%20Antigravity-7C3AED)](#作为-ai-agent-skill-安装支持-claude-code--codex--antigravity)
[![macOS: Intel & Apple Silicon M4](https://img.shields.io/badge/macOS-Intel%20%26%20Apple%20Silicon%20M4-black?logo=apple)](#快速启动-mac-桌面端intel--apple-silicon-m4)
[![Interactive Demo](https://img.shields.io/badge/在线互动体验-免安装浏览器预览-34C759)](https://tongfangsun-collab.github.io/AI-Operating-System/)

> 任何人拿到一台 iPhone 或 iPad，3 秒钟就知道怎么用。为什么今天最聪明的 AI 工具（Antigravity、Claude Code、Codex），界面却依然像 1995 年的黑框命令行？

**AI Operating System** 是一个开源的 macOS 原生桌面环境（Electron + FastAPI + 多 Agent 适配），同时打包为跨平台 **Agent Skill**，把工程师才懂的 AI Agent、Skills 和工具链，彻底翻译成**普通人早已形成肌肉记忆的 iPhone / iPad 操作体验**。

👉 **[立即体验在线互动 Demo](https://tongfangsun-collab.github.io/AI-Operating-System/)**（免登录、免安装，右上角支持一键切换 **`EN / 中文`** — 点点看 **Strategy 文件夹**、**Brave**、**Figma** 和 **Google Drive**）

<p align="center">
  <img src="./assets/screenshots/01-home-screen.png" alt="AI Operating System — iPadOS 风格主屏：Projects、Apps、AI Helpers 文件夹与底部悬浮 Dock" width="100%" />
</p>

---

## 界面演示（5 大核心场景）

### 1. AI Helpers 玻璃文件夹（`Strategy` 文件夹 + 项目级 iOS 绿色开关）
点击任意 **90 年代像素风文件夹**（如 `Strategy`、`Content`、`Design`、`3D & Motion`、`Ops`），像 iPad 桌面文件夹一样平滑展开，大白话看懂每个 Skill 是做什么的，并用熟悉的 **iOS 绿色 ON/OFF 开关**决定它在哪个项目里开启。

<p align="center">
  <img src="./assets/screenshots/02-strategy-folder.png" alt="Strategy 文件夹展开展示内部 Skills 与各项目的 iOS 绿色开关" width="100%" />
</p>

### 2. 零登录矢量设计工作台（`Figma` 入口）
点击 **Figma** 无需注册登录直接开画——编辑图层、改颜色、导出矢量文件（Mac 桌面端底层内置开源 Rust/WASM 矢量软件 **Graphite** 与 **VectorCraft**，支持真实导出到 `~/Downloads`，也保留一键切换 **Figma Web**）。

<p align="center">
  <img src="./assets/screenshots/03-figma-studio.png" alt="零登录 Figma Vector Studio 图层与画布工作台" width="100%" />
</p>

### 3. 多标签 `Brave` 浏览器 + 右侧实时 AI 助手
支持真实多标签浏览（`⌘T`）、请求级 **Brave Shields** 广告与追踪拦截计数器（`🦁 14 blocked`），右侧折叠式 AI 助手实时读取当前网页正文，一键总结或把笔记发送到项目里。

<p align="center">
  <img src="./assets/screenshots/04-brave-browser.png" alt="多标签 Brave 浏览器与右侧 AI 助手" width="100%" />
</p>

### 4. `Google Drive` + 在线编辑与 AI 助手
持久化保持 Google 登录状态，文档内联预览/编辑，右侧 **Drive AI 助手**一键总结、翻译或同步至博客/作品集项目。

<p align="center">
  <img src="./assets/screenshots/05-google-drive.png" alt="Google Drive 与右侧 Drive AI Helper" width="100%" />
</p>

---

## 为什么 AI 应该长成一个操作系统？

当非程序员打开现代 AI Agent 工具时，通常会撞上四堵墙：
1. **空白光标焦虑**：空荡荡的输入框完全不告诉你 AI 到底能干什么。
2. **能力被藏在配置文件里**：Skills、斜杠命令、工具集成藏在隐藏目录和 JSON 里。
3. **无休止切换标签页**：在浏览器、Google Drive、Figma 和聊天框之间反复复制粘贴。
4. **满屏工程师黑话**：`MCP`、`SDK`、`JSONL`、CLI 参数直接劝退普通创作者。

### 把 AI 概念翻译成 iPad 直觉

| 传统 AI 开发者界面 | AI Operating System（零术语） |
| :--- | :--- |
| 隐藏目录里的 `SKILL.md` | **iPadOS 毛玻璃文件夹**（`Strategy`、`Content`、`Design`、`3D & Motion`、`Ops`）+ 90 年代像素小精灵 |
| 手改 JSON 配置启用技能 | 每个项目独立的 **iOS 绿色 ON/OFF 开关**，像调手机设置一样点一下就生效 |
| 浏览器、文档、设计软件来回复制粘贴 | **真实常驻 App**（`Brave`、`Figma / Graphite`、`Google Drive`、`GitHub`、`Sheets`）+ 侧边 AI 助手 |
| 空白终端命令行 | **Quick Start 快捷任务**、iMessage 风格语音/文字对话与底部悬浮 **Dock 常用栏** |

---

## 作为 AI Agent Skill 安装（支持 Claude Code / Codex / Antigravity）

想让 AI 扫描**你自己电脑上的真实项目、真实 Skills 和常用 App**，生成**专属于你的** AI Operating System（而不是别人的示例数据）？

本仓库已内置跨平台通用 Skill [`ai-operating-system`](./skills/ai-operating-system/SKILL.md)，支持 **Antigravity**、**Claude Code**、**OpenAI Codex** 和 **Cursor**：

### 方式一：一行命令通用安装（`npx skills`）
```bash
npx skills add tongfangsun-collab/AI-Operating-System
```

### 方式二：按你使用的 AI 工具手动安装
```bash
git clone https://github.com/tongfangsun-collab/AI-Operating-System.git /tmp/ai-os

# Antigravity 用户：
mkdir -p ~/.gemini/skills && cp -r /tmp/ai-os/skills/ai-operating-system ~/.gemini/skills/

# Claude Code 用户：
mkdir -p ~/.claude/skills && cp -r /tmp/ai-os/skills/ai-operating-system ~/.claude/skills/

# OpenAI Codex 用户：
mkdir -p ~/.codex/skills && cp -r /tmp/ai-os/skills/ai-operating-system ~/.codex/skills/
```

### 安装后，只需对你的 AI 说一句话：
> **"请使用 `ai-operating-system` skill 扫描我电脑上的真实项目、Skills 和常用软件，为我搭建一套我自己的 iPad 风格 AI Operating System。"**

你的 AI 会自动运行零依赖只读脚本 [`discover_user_world.py`](./skills/ai-operating-system/scripts/discover_user_world.py)，发现你本机 `~/.gemini`、`~/.claude`、`~/.codex`、`~/.agents` 里的全部 Skills 与本地项目，套用 `P1–P11` 零术语设计原则，并接入对应的后端适配器（**Antigravity SDK** / **Claude Code CLI** / **Codex CLI** / **Ollama**）。

---

## 快速启动 Mac 桌面端（Intel & Apple Silicon M4）

一键脚本自动识别 Intel（`x86_64`）与 Apple Silicon M4（`arm64`），若系统 Python 低于 3.10 自动用 `uv` 安装 Python 3.12，优先使用预编译 wheel（免去 Rust/OpenSSL 编译报错），自动启动后端并打开桌面端：

```bash
git clone https://github.com/tongfangsun-collab/AI-Operating-System.git
cd AI-Operating-System
GEMINI_API_KEY="你的_GEMINI_API_KEY" ./start-mac.sh
```

> 也可以不填 API Key 直接运行 `./start-mac.sh` 体验全部桌面 App、文件夹和 iOS 开关，之后随时配置 Key 开启实时 AI 对话。

---

## 透明公开的设计原则与实验记录

本项目每一次重大体验迭代都有完整文档可查：
- **[`PRINCIPLES.md`](./PRINCIPLES.md)**：11 条按优先级排序的取舍规则（`P1–P11`），包含 Liquid Glass 可读性护栏（`P4`）、零登录创作工具（`P6`）、真实 App 引擎（`P8`）、100% 忠实历史镜像（`P9`）、底部 Dock（`P10`）与零术语 iPad 心智模型（`P11`）。
- **[`GOALS.md`](./GOALS.md)**：6 项可量化目标（`G1–G6`），包含实测基线、目标值、护栏指标与可复现验证命令。
- **[`docs/research/`](./docs/research/)**：5 份实证研究报告（`001–005`），记录每个方案从假设到 Adopt / Adapt 结论的全过程。

---

## 参与贡献与开源协议

欢迎提交 PR、贡献新的 16×16 像素助手图标、或完善 Linux / Windows 支持！详见 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。

本项目基于 [MIT License](./LICENSE) 开源。
