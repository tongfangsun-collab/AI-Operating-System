# Antigravity iPad OS (macOS Electron + Antigravity Python SDK)

一个运行在 macOS 本地、采用 Apple Liquid Glass 透明渐变磨砂玻璃风格的 iPadOS 桌面启动器：
- **Project 图标 App**：你的两个项目（`TF-personal-blog-online/`、`tongfangsun-collab/tongfangsun-collab.github.io`）各自作为独立 App 图标，点开进入分栏视图，左侧持久化保存 **Chat History**（存于 `~/.antigravity-ipad-os/data.json`），右侧直接基于历史上下文通过 **Antigravity Python SDK** 进行流式 Q&A 续聊。
- **原生 WebView MCP App（Brave / Figma / Google Drive / GitHub）**：基于 Electron 内置 Chromium `<webview>` + 独立持久化会话分区（`persist:brave`、`persist:figma`、`persist:gdrive`、`persist:github`），直接加载 **真实 live 网页**（比如输入 `youtube.com` 直接看 YouTube，登录一次即可记住账号），右侧自带可折叠毛玻璃 **AI Dialog**，自动抓取当前页面 URL、标题和正文内容交给 Antigravity SDK 处理。
- **Mac 本地应用与 MCP 自动扫描**：启动时自动扫描 `/Applications`、`~/Applications` 与 `~/.gemini/config/mcp_config.json`。

## 目录结构

```text
antigravity-ipad-os/
├── start-mac.sh             # macOS 一键安装并启动脚本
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

## 在 Mac 上快速运行

### 前置要求
- macOS（Apple Silicon 或 Intel）
- Node.js 18+（`node -v`）
- Python 3.10+（`python3 --version`）
- 一个 `GEMINI_API_KEY`（用于驱动 Antigravity Python SDK）

### 一键启动

```bash
cd antigravity-ipad-os
export GEMINI_API_KEY="你的_GEMINI_API_KEY"
chmod +x start-mac.sh
./start-mac.sh
```

脚本会自动：
1. 创建 `backend/.venv` 并安装 `fastapi`、`uvicorn`、`google-antigravity`
2. 执行 `npm install` 安装 Electron
3. 在 `http://127.0.0.1:8765` 启动本地 Antigravity SDK 后端
4. 启动 macOS Electron 桌面应用（关闭窗口时自动停止后端）

### 手动分步启动（可选）

```bash
# 终端 1：启动后端
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
export GEMINI_API_KEY="你的_GEMINI_API_KEY"
uvicorn backend.server:app --host 127.0.0.1 --port 8765

# 终端 2：启动 Electron
npm install
npm start
```
