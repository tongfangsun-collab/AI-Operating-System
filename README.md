# AI Operating System

<p align="left">
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

### **AI should not be a chatbot. It should be an Operating System.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Agent Skill: Claude Code | Codex | Antigravity](https://img.shields.io/badge/Agent%20Skill-Claude%20Code%20%7C%20Codex%20%7C%20Antigravity-7C3AED)](#install-as-an-ai-agent-skill-claude-code--codex--antigravity)
[![macOS: Intel & Apple Silicon M4](https://img.shields.io/badge/macOS-Intel%20%26%20Apple%20Silicon%20M4-black?logo=apple)](#quick-start-macos-intel--apple-silicon-m4)
[![Interactive Demo](https://img.shields.io/badge/Try%20Live%20Demo-Browser%20Preview-34C759)](https://tongfangsun-collab.github.io/AI-Operating-System/)

> Everyone figures out an iPhone or iPad in 3 seconds. Why do modern AI tools (Antigravity, Claude Code, Codex) still look like a blank 1995 terminal?

**AI Operating System** is an open-source, macOS-native desktop environment (Electron + FastAPI + Google Antigravity SDK) that translates developer AI agents, skills, and tools into **the exact iPhone & iPad habits everyday people already know**.

👉 **[Try the Interactive Browser Demo](https://tongfangsun-collab.github.io/AI-Operating-System/)** (zero install — click **Strategy**, **Brave**, **Figma**, or **Google Drive**)

<p align="center">
  <img src="./assets/screenshots/01-home-screen.png" alt="AI Operating System — iPadOS Home Screen with Projects, Apps, AI Helper Folders, and Floating Dock" width="100%" />
</p>

---

## Visual Walkthrough

### 1. AI Helper Folders (`Strategy` Folder with Per-Project iOS Switches)
Tap any **90s pixel folder** (such as `Strategy`, `Content`, `Design`, `3D & Motion`, or `Ops`) to see every skill inside in plain English and flip green **iOS ON/OFF switches** to control which projects use each helper.

<p align="center">
  <img src="./assets/screenshots/02-strategy-folder.png" alt="Strategy Folder showing enrolled skills and green iOS toggle switches per project" width="100%" />
</p>

### 2. Zero-Login Vector Studio (`Figma` Slot)
Tap **Figma** to jump straight into design without a login wall — edit layers, colors, and vectors on canvas (the Mac desktop app runs open-source Rust/WASM **Graphite** & **VectorCraft** with real `~/Downloads` export, plus 1-click **Figma Web**).

<p align="center">
  <img src="./assets/screenshots/03-figma-studio.png" alt="Zero-Login Figma Vector Studio with Layers, Interactive Canvas, and Design Inspector" width="100%" />
</p>

### 3. Multi-Tab `Brave` Browser + Live AI Assistant
Browse with multiple tabs, real request-level **Brave Shields** ad & tracker blocking (`🦁 14 blocked`), and a collapsible **AI Assistant** right beside the page to summarize tabs or send notes to a project.

<p align="center">
  <img src="./assets/screenshots/04-brave-browser.png" alt="Multi-Tab Brave Browser with Shields ad-blocker and side-by-side AI Assistant" width="100%" />
</p>

### 4. `Google Drive` + Inline Docs & AI Helper
Open Google Drive right inside your OS with persistent sign-in, quick document editing, and a side-by-side **Drive AI Helper** to summarize, translate, or push notes straight into your projects.

<p align="center">
  <img src="./assets/screenshots/05-google-drive.png" alt="Google Drive workspace with inline document editing and Drive AI Helper" width="100%" />
</p>

---

## Why an AI Operating System?

When non-engineers open a modern AI agent tool, they hit four walls:
1. **Blank-cursor paralysis** — an empty prompt box gives zero hints about what the AI can actually do.
2. **Invisible capabilities** — Skills, slash commands, and tool integrations hide inside config files.
3. **Constant tab switching** — endlessly copy-pasting between Brave, Google Drive, Figma, and chat.
4. **Engineer jargon** — `MCP`, `SDK`, `JSONL`, and CLI flags alienate everyday creators.

### How AI Operating System Translates AI Into iPad Habits

| Traditional AI Developer UI | AI Operating System (Zero Jargon) |
| :--- | :--- |
| Hidden `SKILL.md` directories | **iPadOS Glass Folders** (`Strategy`, `Content`, `Design`, `3D & Motion`, `Ops`) with 90s 16-bit Pixel Companions |
| Editing JSON configs to enable skills | **Green iOS ON/OFF Toggle Switches** per project — flip a switch just like iPhone Settings |
| Copy-pasting between browser, docs & design | **Real Persistent Apps** (`Brave`, `Figma / Graphite`, `Google Drive`, `GitHub`, `Sheets`) with a collapsible **AI Assistant** watching your live screen |
| Blank terminal prompt | **Quick Start Recipes**, **iMessage-style Project Chats** with Voice dictation, and a floating **Frequent-Apps Dock** |

---

## What Actually Works Inside the Mac Desktop App

Unlike static UI mockups, the Electron desktop app runs **real persistent application engines**:

- **Real Multi-Tab Brave Browser** — Open/close tabs (`⌘T`), browse or search any URL, toggle real request-level **Brave Shields** ad & tracker blocking (`🦁 N blocked`), and ask AI to read & summarize your live tab.
- **Zero-Login Vector Studio (Figma Slot)** — Launches open-source Rust/WASM **[Graphite](https://editor.graphite.art)** with zero login wall (plus 1-click switching to **VectorCraft** or **Figma Web**), with real file exports saved to `~/Downloads` + **Show in Finder**.
- **Real Google Drive, GitHub & Sheets** — Standard macOS Chrome User-Agent + real OAuth login popup windows with persistent isolated sessions (sign in once, stay signed in across restarts).
- **1:1 Antigravity History Sync + Live Cloud** — Read-only local scanner for `~/.gemini/antigravity/brain`, `~/.gemini/jetski/brain`, SQLite, and `agy`, paired with a 1-click **Antigravity Cloud** live view and verbatim chat import.
- **Auto-Discovered AI Helpers** — Automatically scans local & workspace `SKILL.md` folders (including `design-principles`, `project-goals`, `empirical-research`, `x-growth-acquisition`, `manga-download`, `translation`, and more) and injects active project helpers straight into the AI context.
- **Floating iPadOS Dock & `⌘K` Spotlight** — Instant jump to your favorite Projects, Apps, and AI Helper Folders.

---

## Install as an AI Agent Skill (Claude Code / Codex / Antigravity)

Want **your own** personalized AI Operating System built around *your* real repos, *your* installed skills, and *your* apps — not someone else's demo?

Install the portable [`ai-operating-system`](./skills/ai-operating-system/SKILL.md) skill into **Antigravity**, **Claude Code**, **OpenAI Codex**, or **Cursor**:

### Option 1 — One-Line Universal Install (`npx skills`)
```bash
npx skills add tongfangsun-collab/AI-Operating-System
```

### Option 2 — Install Manually for Your Agent
```bash
git clone https://github.com/tongfangsun-collab/AI-Operating-System.git /tmp/ai-os

# For Antigravity:
mkdir -p ~/.gemini/skills && cp -r /tmp/ai-os/skills/ai-operating-system ~/.gemini/skills/

# For Claude Code:
mkdir -p ~/.claude/skills && cp -r /tmp/ai-os/skills/ai-operating-system ~/.claude/skills/

# For OpenAI Codex:
mkdir -p ~/.codex/skills && cp -r /tmp/ai-os/skills/ai-operating-system ~/.codex/skills/
```

### Then Just Tell Your AI Agent:
> **"Use the `ai-operating-system` skill to scan my real projects, skills, and apps and build my own iPad-style AI Operating System."**

Your agent will run [`discover_user_world.py`](./skills/ai-operating-system/scripts/discover_user_world.py) (zero-dependency, read-only), discover your local projects & skills across `~/.gemini`, `~/.claude`, `~/.codex`, and `~/.agents`, apply all 11 zero-jargon iPadOS design principles (`P1–P11`), and wire the backend adapter for your agent (**Antigravity SDK**, **Claude Code CLI**, **Codex CLI**, or **Ollama**).

---

## Quick Start (macOS Intel & Apple Silicon M4)

One script automatically detects `x86_64` (Intel) or `arm64` (Apple Silicon M4), installs Python 3.12 via `uv` if needed, uses prebuilt binary wheels (no Rust/OpenSSL compile headaches), starts the FastAPI backend, and launches the Electron desktop app:

```bash
git clone https://github.com/tongfangsun-collab/AI-Operating-System.git
cd AI-Operating-System
GEMINI_API_KEY="your_gemini_api_key" ./start-mac.sh
```

> Want to explore the interface first without an API key? Just run `./start-mac.sh` — every app, folder, and iOS switch works immediately, and you can add your `GEMINI_API_KEY` anytime to stream live AI replies.

---

## Architecture

```text
AI-Operating-System/
├── skills/
│   └── ai-operating-system/   # Portable Agent Skill (Antigravity, Claude Code, Codex, Cursor)
│       ├── SKILL.md           # Step-by-step instructions to build any user's personalized AI OS
│       ├── scripts/           # Zero-dependency cross-agent discovery script (discover_user_world.py)
│       └── references/        # P1–P11 design principles + Claude/Codex/Antigravity/Ollama adapters
├── electron/
│   ├── main.js                # Chrome UA per partition, OAuth popups, Brave Shields blocker, Downloads
│   └── preload.js             # Safe IPC bridge (Shields, multi-tab, downloads, Mac app scan)
├── renderer/
│   ├── index.html             # Zero-jargon iPadOS Home Screen, Glass Folders, Dock, Live App Views
│   ├── app.js                 # Multi-tab Brave, Drive/Graphite webviews, iOS Skill toggles, SSE chat
│   ├── icons.js               # Authentic multi-color vector App icons + 90s 16-bit Pixel Sprites
│   └── styles.css             # macOS Sonoma/Sequoia scenic wallpaper + Apple Liquid Glass design
├── backend/
│   ├── server.py              # FastAPI + Google Antigravity SDK SSE streaming
│   ├── discovery.py           # Fast bounded-depth Skill & MCP auto-discovery (< 2 ms)
│   ├── history_sync.py        # Read-only 1:1 local Antigravity transcript mirror & importer
│   └── store.py               # Local persistence (~/.antigravity-ipad-os/data.json)
├── docs/
│   ├── index.html             # Standalone interactive browser demo (GitHub Pages)
│   └── research/              # Empirical design & engineering decision logs (001–005)
├── .agents/skills/            # Auto-discovered workspace skills (ai-operating-system + x-growth-acquisition)
├── PRINCIPLES.md              # Prioritized product trade-off rules (P1–P11)
├── GOALS.md                   # Measurable engineering & UX targets with guardrails (G1–G6)
└── start-mac.sh               # Zero-friction Intel + Apple Silicon M4 launcher
```

---

## Built in the Open (Design Principles & Research)

Every major UX decision in this repo is documented transparently:
- **[`PRINCIPLES.md`](./PRINCIPLES.md)** — 11 prioritized conflict-resolution rules (`P1–P11`), including Liquid Glass readability (`P4`), zero-login creative studio (`P6`), real app engines over mockups (`P8`), honest history sync (`P9`), floating Dock (`P10`), and zero-jargon iPadOS mental model (`P11`).
- **[`GOALS.md`](./GOALS.md)** — Measurable before/after targets (`G1–G6`) with reproducible verification commands.
- **[`docs/research/`](./docs/research/)** — Falsifiable experiments behind our skill taxonomy, Graphite/VectorCraft selection, three OS prototypes, and iPad mental-model redesign.

---

## Contributing & License

Pull requests, new 16-bit pixel helper sprites, and Linux/Windows improvements are warmly welcome! See [`CONTRIBUTING.md`](./CONTRIBUTING.md).

Released under the [MIT License](./LICENSE).
