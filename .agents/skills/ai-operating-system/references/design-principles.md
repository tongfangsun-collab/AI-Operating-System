# AI Operating System — Design Principles (`P1–P11`)

Every principle below is a concrete conflict-resolution rule ("When X conflicts with Y, choose X because Z").

1. **P1 — Clear 3-Zone Boundaries over a Flat Icon Wall**
   Separate **My Projects**, **Apps**, and **AI Helpers** into three distinct zones so beginners never confuse desktop apps with mountable AI skills.
2. **P2 — 3-Second Plain-English Purpose Cards over Raw `SKILL.md` Dumps**
   Summarize each helper into one everyday sentence + when to use it + ON/OFF project switches. Hide raw prompt text behind optional disclosure.
3. **P3 — Live Local Auto-Discovery over Hardcoded Lists**
   Always scan the user's real machine (`~/.gemini`, `~/.claude`, `~/.codex`, `~/.agents`, workspaces) at startup.
4. **P4 — Liquid Glass for Navigation/Chrome Only; Solid High Contrast for Content**
   Apply macOS wallpaper + frosted Liquid Glass to the home screen, Dock, and folder overlays; keep chat timelines, docs, and editors on solid surfaces with contrast `≥ 4.5:1` and font size `≥ 12px`.
5. **P5 — Zero-Friction Cross-Chip Launch over Native Compilation**
   Support both Intel (`x86_64`) and Apple Silicon (`arm64`) with prebuilt binary wheels (`PIP_ONLY_BINARY=cryptography`) and automatic Python/Node provisioning.
6. **P6 — Zero-Login Open-Source Creative Studio over Mandatory Cloud Login Walls**
   Default the Figma/design slot to a zero-login open-source vector editor (**Graphite** or **VectorCraft**) with 1-click switching to **Figma Web**, while keeping persistent OAuth for account-bound services (`Google Drive`, `GitHub`, `Sheets`).
7. **P7 — Clean English UI + Authentic App Icons + 90s Pixel AI Companions**
   Never use initial-letter placeholder boxes. Give everyday apps authentic recognizable multi-color icons and AI helpers charming 90s 16-bit crisp pixel-art sprites.
8. **P8 — Real Working App Engines over Static UI Mockups**
   In desktop Electron builds, wire standard macOS Chrome User-Agent, OAuth popup windows sharing the same session partition, request-level ad blocking (Brave Shields), multi-tab `<webview>` persistence, and real `will-download` handlers to `~/Downloads`.
9. **P9 — 100% Faithful Read-Only History Mirror over Fabricated Sample Chats**
   Read local conversation logs strictly read-only (`mode=ro`), never disguise invented demo threads as real history, and offer a live cloud webview fallback + verbatim transcript import.
10. **P10 — Persistent Floating Dock over Minimalist Empty Footer**
    Keep a macOS/iPadOS floating Dock (`Projects | Apps | All Helpers`) with hover magnification, tooltips, and running dots for 1-click switching.
11. **P11 — Zero-Jargon iPhone/iPad Mental Model over Exposing AI Engineering Terms**
    Ban `MCP`, `SDK`, `JSONL`, `CSP`, `X-Frame-Options`, `persist:`, and `SKILL.md` from primary visible UI copy. Use `Apps`, `AI Helpers`, `iPadOS Folders`, `Green iOS Switches`, and `Speak / Send`.
