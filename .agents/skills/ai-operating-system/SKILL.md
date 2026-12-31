---
name: ai-operating-system
description: Transform any AI coding agent (Antigravity, Claude Code, Codex, or Cursor) into a personalized, zero-jargon iPadOS-style desktop Operating System built around the user's real projects, everyday apps (Brave, zero-login Graphite/Figma studio, Google Drive, GitHub, Sheets), and auto-discovered AI Helper folders with green iOS ON/OFF switches. Use when a user asks to turn their AI agent or workspace into an OS, build an iPad-style launcher for AI skills/MCPs, or make Codex/Claude Code/Antigravity beginner-friendly.
---

# AI Operating System (`ai-operating-system`)

> **Core Thesis:** AI should not be a chatbot. It should be an Operating System.
> Everyone learns an iPhone or iPad in 3 seconds. This skill guides any coding agent (**Antigravity**, **Claude Code**, **Codex**, or **Cursor**) to inspect the user's real machine and build a personalized, zero-jargon iPadOS-style desktop OS tailored to *their* projects, *their* skills, and *their* apps.

## When to Use This Skill
- The user wants an iPadOS/macOS-style home screen instead of a blank chat/terminal prompt.
- The user has many skills/MCPs/projects and wants to organize them visually with folders and ON/OFF switches.
- The user wants everyday apps (Brave, zero-login Figma/Graphite studio, Google Drive, GitHub, Sheets) running side-by-side with an AI assistant.
- The user is building a beginner-friendly AI workspace for non-engineers.

## Bundled Resources
- `scripts/discover_user_world.py` — Zero-dependency Python 3 scanner that discovers the user's real projects, skills across Antigravity/Claude Code/Codex, MCP configs, installed macOS apps, and read-only local chat history paths.
- `references/design-principles.md` — The 11 prioritized UX & engineering trade-off rules (`P1–P11`) and measurable targets (`G1–G6`).
- `references/agent-adapters.md` — Drop-in SSE streaming backend adapters for **Antigravity SDK**, **Claude Code CLI**, **Codex CLI**, and **OpenAI/Anthropic/Ollama** endpoints.

---

## Step-by-Step Execution Procedure

### Step 1 — Discover the User's Real Environment (Never Hardcode Demo Data)
Run the bundled discovery script first to inspect the user's actual machine safely (read-only):

```bash
python3 <path/to/this/skill>/scripts/discover_user_world.py --pretty
```

Use the JSON output to populate:
1. **My Projects**: The user's real local repositories and project workspaces (never keep placeholder projects from someone else's machine).
2. **Apps**: Real everyday tools matching their workflow (`Brave`, `Figma` → zero-login `Graphite` / `VectorCraft` + `Figma Web`, `Google Drive`, `GitHub`, `Sheets`, plus any detected desktop apps/MCP servers).
3. **AI Helpers (Skill Folders)**: Every `SKILL.md` discovered across `~/.gemini/skills`, `~/.claude/skills`, `~/.codex/skills`, `~/.agents/skills`, and workspace `.agents/skills` / `.claude/skills`, automatically grouped into clear folders (`Strategy`, `Content`, `Design`, `3D & Motion`, `Ops`, etc.).
4. **History Sources**: Read-only paths to the user's real local transcripts (Antigravity `transcript.jsonl`, Claude Code `~/.claude/projects/*.jsonl`, Codex `~/.codex/sessions/*.jsonl`) so chats are mirrored 1:1 with zero fabricated sample data.

### Step 2 — Enforce the Zero-Jargon iPadOS Mental Model (`references/design-principles.md`)
Read `references/design-principles.md` before writing UI code. Non-negotiable rules:
1. **Three Clear Home Screen Zones + Floating Dock**:
   - **Quick Start** banner (3–4 plain-English 1-tap tasks to eliminate blank-cursor paralysis)
   - **Zone 1: My Projects** (real graphic squircles + chat counts)
   - **Zone 2: Apps** (authentic multi-color vector icons — never initial-letter boxes)
   - **Zone 3: AI Helpers** (90s 16-bit crisp pixel-art sprites inside iPadOS folders with `Active/Total` badges)
   - **Floating Liquid Glass Dock** at the bottom (`Projects | Apps | All Helpers`) with hover magnification, tooltips, and running dots + `⌘K` Spotlight search.
2. **Zero Engineer Jargon in Primary UI (`P11`)**:
   - Translate `Desktop MCP Apps` → `Apps`, `Agent Skills / SKILL.md` → `AI Helpers`, `Mount skill` → green **iOS ON/OFF Toggle Switch** per project, `SDK Ready` → `AI Ready`, `persist:` → `Signed In • Private Session`.
3. **iPadOS Glass Folders**:
   - Tapping any AI Helper folder (`Strategy`, `Design`, `Content`, etc.) opens a frosted Glass Folder overlay over the blurred wallpaper showing every skill inside, a 1-sentence plain-English description, per-project green iOS switches, and a `"Try This Helper in Project ›"` button.
4. **Liquid Glass Readability (`P4`)**:
   - Use macOS scenic wallpaper + Liquid Glass ONLY on navigation, Dock, and folder containers. Keep chat reading panes and editors on solid high-contrast surfaces (`contrast ≥ 4.5:1`, minimum font size `12px`).
5. **Bilingual Support (`EN / 中文`)**:
   - Default to pure English (`EN`) for universal open-source demos, and optionally include a 1-tap **`EN | 中文`** language switcher in the top status bar (or generate directly in the user's requested language) while keeping zero engineer jargon in every language.

### Step 3 — Choose Delivery Mode & Backend Adapter
Ask or infer which mode the user wants:
- **Mode A — Full Native Desktop OS (Recommended for macOS Intel & Apple Silicon)**:
  - Clone or scaffold the Electron + FastAPI architecture from `https://github.com/tongfangsun-collab/AI-Operating-System` (or generate the same structure locally).
  - Configure `electron/main.js` for real apps:
    - Clean macOS Chrome User-Agent + `Sec-CH-UA` headers on every persistent `<webview>` partition so Google Drive / Sheets / GitHub / Figma OAuth sign-ins work and persist.
    - `setWindowOpenHandler` allowing OAuth popup windows sharing the same session partition, and emitting `webview-new-tab` IPC for multi-tab Brave browsing.
    - Request-level `webRequest.onBeforeRequest` ad/tracker blocking on `persist:brave` powering a real clickable `🦁 N blocked` Shields badge.
    - `will-download` handler saving Graphite/Figma SVG/PNG exports and Drive downloads directly to `~/Downloads` with Finder reveal.
  - Wire `/api/chat/stream` using the user's active agent adapter from `references/agent-adapters.md` (**Antigravity SDK**, **Claude Code CLI**, **Codex CLI**, or **OpenAI/Anthropic/Ollama**), injecting the project's enabled AI Helpers into the system prompt.
- **Mode B — Instant Interactive Browser Preview**:
  - Generate a single self-contained HTML file powered by the user's discovered projects & skills so they can click through their personalized OS immediately in any browser.

### Step 4 — Verify Before Finishing
Run these mandatory checks before reporting done:
1. **Syntax**: `node --check` on all JS files and `python3 -m py_compile` on all Python files.
2. **Zero Jargon Guardrail (`G6`)**: Confirm `MCP`, `SDK`, `CSP`, `X-Frame-Options`, `JSONL`, `persist:`, and `SKILL.md` do not appear in primary visible UI copy.
3. **Skill Persistence (`G3`)**: Confirm flipping an iOS toggle switch persists the skill for that project and injects it into chat prompts.
4. **Honest History (`G5`)**: Confirm local transcript files are opened strictly read-only and zero fabricated chats are disguised as real history.
5. **Cross-Architecture Launch (`P5`)**: On macOS, ensure `PIP_ONLY_BINARY=cryptography` and automatic `x86_64` / `arm64` handling so Intel and Apple Silicon Macs launch with one command.
