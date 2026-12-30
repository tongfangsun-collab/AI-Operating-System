# Research 002: Zero-Login Local Figma Studio vs Open-Source Alternatives

- **Date**: 2026-12-29
- **Aligned Principles**: `P6` (Zero-login local creative studio), `P5` (Zero-friction Intel & M4 startup)
- **Aligned Goals**: `G1` (Clear separation of Apps vs Skills), `G2` (Fast local startup)

---

## 1. Falsifiable Claim
> "Embedding an open-source Figma alternative (Penpot) inside Electron lets the user click the Figma icon and edit designs locally with zero login and zero extra setup."

## 2. Desk Check & Option Comparison
| Open-Source Option | Login Required? | Local Setup Cost | Figma-like UI Fidelity |
| :--- | :--- | :--- | :--- |
| **Penpot** (`penpot/penpot`) | Yes (local account + Postgres/Redis/Docker) | High (Docker Desktop + ~2 GB RAM) | Very High |
| **Excalidraw** | No | Low (JS bundle) | Low (whiteboard/sketch, not UI frames/tokens) |
| **Embedded Local Vector UI Studio (`figma-studio.js`)** | **No (Zero login)** | **Zero (built into Electron, < 20 KB)** | **High** (Move/Frame/Rect/Ellipse/Text, Layers, X/Y/W/H, Fill/Radius/Glass Blur, Export HTML/Tailwind, Save/Load JSON) |

## 3. Verdict: **Adapt**
- Do **not** force Docker/Penpot just to open the Figma icon (violates `P5` zero-friction Intel & M4 startup).
- **Adapt**: Ship a **real, interactive, zero-login Local Figma Studio** directly inside the Figma icon (`renderer/figma-studio.js`) where users can immediately drag, resize, add Frames/Rectangles/Ellipses/Text, edit fill/radius/opacity/glass blur in the right-hand Inspector, export clean HTML/Tailwind code, and ask the embedded AI Dialog to modify or generate code from the live canvas — while keeping a single toolbar button to open **Live Figma Web** or self-hosted **Penpot** whenever needed.
