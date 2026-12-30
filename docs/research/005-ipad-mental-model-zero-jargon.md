# Research 005: Translating AI Agent Concepts into Zero-Jargon iPhone / iPad Mental Models

- **Date**: 2026-12-30
- **Driven By**: `empirical-research` + `design-principles` (`P1`, `P2`, `P8`, `P10`, `P11`) + `project-goals` (`G6`)

---

## 1. User Signal (Why v5 Preview Failed the Beginner Test)
When testing v5 preview, the user immediately surfaced two critical UX failures for non-engineers:
1. **Opaque Skill Folders**: Tapping `Strategy` did not reveal which exact skills inside it were installed or enabled ("录用的") for their projects (`design-principles`, `project-goals`, `empirical-research`).
2. **Developer Popups Instead of Working Apps**: Tapping `Brave`, `Figma`, or `Google Drive` in the preview popped up an engineer-facing modal mentioning `CSP`, `X-Frame-Options`, and `git pull` — completely alienating someone who knows iPhone/iPad but knows nothing about AI engineering.

## 2. Falsifiable Claim
> *"Mapping every AI coding-agent abstraction onto an existing iPhone/iPad habit — (1) Skill Categories → iPadOS SpringBoard Folders with live iOS ON/OFF switches per project, (2) MCP Tools → Familiar full-screen Apps with zero jargon labels, (3) Prompt Engineering → iMessage-style chat with 1-tap visual starter cards & active helper badges — eliminates all engineer vocabulary from the primary UI and lets a non-programmer understand and operate every folder and app in 1 tap."*

## 3. Concept Translation Table (iPadOS Mental Model)

| Developer / AI Term (Banned from Primary UI) | iPhone / iPad Mental Model Used Instead | User Action (Already Known from iPad) |
| :--- | :--- | :--- |
| `Desktop MCP Apps` / `persist:brave` | **Apps** (`Brave`, `Figma`, `Google Drive`, `GitHub`, `Sheets`) | Tap an app icon → App opens immediately full-screen |
| `Project Agent Skills` / `SKILL.md` | **AI Helpers** (grouped in **iPadOS App Folders**) | Tap `Strategy` folder → Folder zooms open showing `design-principles`, `project-goals`, `empirical-research` with **green iOS toggle switches** |
| `Mount skill to project` | **Enabled for TF-personal-blog** (`ON / OFF` green switch) | Flip switch just like iPhone Settings |
| `Connecting SDK...` | **Ready** (green status dot) | Glanceable status bar like Wi-Fi / Battery |
| `Import Transcript (JSONL / MD)` | **Import Past Chat** | Pick a file or paste chat text |
| `CSP / X-Frame-Options popup` | **Full Interactive Workspace** (in Preview) & **Live Web Engine** (in Mac Electron) | Never block the user with developer error dialogs |

## 4. Verdict
- **Adopt** — Enforce `P11` and `G6` across BOTH the interactive Prototype A preview (`proto_a_guided_launchpad.html`) and the Mac Electron desktop app (`renderer/`). Every folder must open as an authentic iPadOS Glass Folder showing all enrolled skills + live project switches, and every app icon must open directly into a genuinely usable workspace.
