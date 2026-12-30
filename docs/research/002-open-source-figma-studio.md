# Research 002: Open-Source Adobe Illustrator / Vector Editor Integration

- **Date**: 2026-12-29
- **Aligned Principles**: `P6` (Zero-login local creative studio), `P5` (Zero-friction Intel & M4 startup)

---

## 1. Falsifiable Claim
> "Instead of requiring a Figma login or a basic hand-rolled box editor, we can embed a real GitHub open-source Adobe Illustrator / vector editor (such as **Graphite** or **VectorCraft**) directly in Electron with zero signup."

## 2. Open-Source GitHub Candidates Evaluated
| Project | GitHub Repo | Zero-Login Web/WASM? | Strengths |
| :--- | :--- | :--- | :--- |
| **Graphite** | `GraphiteEditor/Graphite` | **Yes** (`https://editor.graphite.art`) | Full Rust/WebAssembly vector & procedural graphics editor (layers, Bezier pen, gradients, effects, SVG/PNG export, zero signup). |
| **VectorCraft** | `storytold/vectorcraft` | **Yes** (Rust + WASM + MCP server!) | Clean-room open-source Adobe Illustrator alternative with Pen, Pathfinder booleans, and built-in MCP server for AI agents. |
| **OP Studio** | `ZSeven-W/op-studio` | Local Rust app + MCP | Open-source AI-native vector & 3D editor with MCP server. |

## 3. Verdict: **Adopt**
- Wire the **Figma** Desktop App in Electron directly to **Graphite** (`https://editor.graphite.art`) as the default zero-login vector editor inside the persistent `<webview>`, with 1-click toolbar switches to **VectorCraft** (`https://getartcraft.com/apps/vectorcraft`) and **Figma Web** (`https://www.figma.com`).
- Keep **Google Drive**, **GitHub**, **Google Sheets**, and **Brave** on persistent account-linked Chromium `<webview>` sessions.
