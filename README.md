# Antigravity iPad OS (macOS Electron + Antigravity Python SDK)

一个运行在 macOS 本地（同时支持 **Apple Silicon M1/M2/M3/M4** 与 **Intel Mac**）、采用 Apple Liquid Glass 透明渐变磨砂玻璃风格的 iPadOS 桌面启动器：

- **Project 图标 App**：每个项目作为独立图标（内置 `TF-personal-blog-online/` 与 `tongfangsun-collab/tongfangsun-collab.github.io`，并支持 `+ Add Project`），点开进入分栏视图，左侧持久化保存 **Chat History**（存于 `~/.antigravity-ipad-os/data.json`），右侧直接基于历史上下文通过 **Antigravity Python SDK** 进行流式 Q&A 续聊。
- **原生 WebView MCP App（Brave / Figma / Google Drive / GitHub）**：基于 Electron 内置 Chromium `<webview>` + 独立持久化会话分区（`persist:brave`、`persist:figma`、`persist:gdrive`、`persist:github`），直接加载 **真实 live 网页**（例如输入 `youtube.com` 直接看 YouTube，登录一次即可记住账号），右侧自带可折叠毛玻璃 **AI Dialog**，自动抓取当前页面 URL、标题和正文内容交给 Antigravity SDK 处理。
- **Mac 本地应用与 MCP 自动扫描**：启动时自动扫描 `/Applications`、`~/Applications` 与 `~/.gemini/config/mcp_config.json`。

---

## 架构支持（Apple Silicon M4 & Intel Mac）

[`start-mac.sh`](./start-mac.sh) 会自动检测当前 Mac 的芯片架构（`uname -m`）并完成全部环境配置，**无需预先安装 Homebrew、Python 3.12 或 Node.js**：

| 芯片架构 | 检测值 | 自动处理方式 |
| :--- | :--- | :--- |
| **Apple Silicon (M1 / M2 / M3 / M4)** | `arm64` | 自动优先使用 `/opt/homebrew/bin` 或通过 `uv` 安装原生 `arm64` Python 3.12；自动安装 `arm64` 原生 Electron 与 Node 22 |
| **Intel Mac (iMac / MacBook)** | `x86_64` | 自动通过 `uv` 安装 `x86_64` Python 3.12；自动启用 `PIP_ONLY_BINARY=cryptography` 跳过 Rust/OpenSSL 编译；自动安装 `x64` Electron 与 Node 22 |

> 注意：如果你把整个目录直接从 Intel Mac 拷贝到 M4 Mac（或反过来），请先删除旧架构的依赖目录再启动：
> ```zsh
> rm -rf node_modules backend/.venv
> ```
> 通过 `git clone` 新拉取代码则不会包含这两个目录，直接运行即可。

---

## 快速开始（MacBook Air M4 & Intel iMac 通用）

```zsh
git clone https://github.com/tongfangsun-collab/antigravity-ipad-os.git
cd antigravity-ipad-os
chmod +x start-mac.sh
GEMINI_API_KEY="你的_GEMINI_API_KEY" ./start-mac.sh
```

> 安全建议：不要把 `GEMINI_API_KEY` 写进代码或提交到 Git。你可以把它写进本地 `~/.zshrc`：
> ```zsh
> echo 'export GEMINI_API_KEY="你的_GEMINI_API_KEY"' >> ~/.zshrc
> source ~/.zshrc
> ```
> 之后每次只需在项目目录执行 `./start-mac.sh` 即可启动。

---

## 目录结构

```text
antigravity-ipad-os/
├── start-mac.sh             # Intel & M4 通用一键安装启动脚本
├── package.json             # Electron 配置
├── electron/
│   ├── main.js              # 主进程（macOS 毛玻璃无边框窗口 + /Applications 扫描）
│   └── preload.js           # 安全 IPC 桥接
├── backend/
│   ├── requirements.txt     # FastAPI + google-antigravity SDK
│   ├── server.py            # FastAPI SSE 流式接口 + Antigravity SDK 接入
│   └── store.py             # 本地 JSON 持久化存储（~/.antigravity-ipad-os/data.json）
└── renderer/
    ├── index.html           # Liquid Glass iPad 桌面 + 分栏视图 + WebView 容器
    ├── styles.css           # 纯本地样式（无外部 CDN 依赖）
    └── app.js               # 前端交互、WebView 导航与 SSE 流式问答
```
