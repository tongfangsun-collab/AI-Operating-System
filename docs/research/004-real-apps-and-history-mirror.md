# Research 004: Real Functional Apps (Brave / Figma / Drive) & 100% Antigravity History Mirror

- **Date**: 2026-12-30
- **Driven By**: `empirical-research` + `design-principles` (`P8`, `P9`, `P10`) + `project-goals` (`G4`, `G5`)

---

## Claim A — Real Functional Brave, Figma & Google Drive inside Electron

### 1. Falsifiable Claim
> *"Replacing static UI mockups with persistent-partition Electron `<webview>` instances configured with a standard macOS Chrome User-Agent, OAuth popup `BrowserWindow` forwarding, `webRequest` ad/tracker blocking (Brave Shields), and `will-download` handlers enables Brave, Google Drive, and Graphite/Figma to work like real native apps (login persists, tabs work, ads block, files export/download)."*

### 2. Desk Check against `PRINCIPLES.md` & `GOALS.md`
- **P6** (Zero-login creative studio): Graphite (`editor.graphite.art`) & VectorCraft load zero-login in `<webview partition="persist:figma">` with real WASM editing and real file export via `will-download`; Figma Web stays 1 click away.
- **P8** (Real functional apps beat visual mockups): Eliminates fake clickable cards in Brave/Drive.
- **G4** (Real app capability): Directly addresses Google Sign-In failure (`"This browser or app may not be secure"`), broken OAuth popups (`action: 'deny'`), and fake Shields counter.
- **Artifact Sandbox Constraint (Verified)**: In chat HTML previews (`.html` artifacts), CSP and third-party `X-Frame-Options` / `frame-ancestors` headers block embedding `drive.google.com`, `youtube.com`, and `editor.graphite.art`. Therefore, real app execution **must** live in the Electron desktop app (`./start-mac.sh`), while the HTML artifact strictly serves as an interactive visual design preview.

### 3. Low-Cost Empirical Check
- Audited `electron/main.js` (lines 29–37): confirmed `setWindowOpenHandler` unconditionally returned `{ action: 'deny' }` and lacked any `setUserAgent`, `webRequest.onBeforeRequest`, or `will-download` hooks.
- Confirmed Electron `^35.0.0` (Chromium 134+) supports:
  1. `session.fromPartition(p).setUserAgent(chromeUA)` (removing `Electron/35.x` token that triggers Google Sign-In rejection).
  2. `setWindowOpenHandler` returning `{ action: 'allow', overrideBrowserWindowOptions: { webPreferences: { session } } }` for OAuth domains (`accounts.google.com`, `github.com/login`, `figma.com/login`) while emitting `webview-new-tab` IPC for multi-tab Brave browsing.
  3. `session.fromPartition('persist:brave').webRequest.onBeforeRequest` cancelling ad/tracker hosts and emitting real blocked counts to the renderer.
  4. `session.on('will-download')` saving real exported SVGs/PNGs/Drive downloads to `~/Downloads` with Finder reveal.

### 4. Verdict (Claim A)
- **Adopt** — Implement all four Electron main-process upgrades (`Chrome UA`, `OAuth popups + multi-tab IPC`, `real Brave Shields webRequest blocker`, `real download handler`) and wire real multi-tab Brave, real Google Drive, and real Graphite/VectorCraft/Figma Web into the Prototype A Electron renderer.

---

## Claim B — 100% Faithful Mirror of Antigravity Chat History

### 1. Falsifiable Claim
> *"Scanning local Antigravity transcript/database stores (`~/.gemini/antigravity/brain`, `~/.gemini/jetski/brain`, `~/.gemini/config/projects`, `~/.gemini/antigravity-cli/cache/last_conversations.json`, SQLite DBs, and `agy conversations list`) can 100% mirror a user's Antigravity chat history into the iPad OS Projects without inventing fake threads."*

### 2. Desk Check against `PRINCIPLES.md` & `GOALS.md`
- **P3** (Real auto-discovery beats hardcoded data) & **P9** (Faithful 1:1 history mirror beats invented samples).
- **G5** (100% verbatim fidelity for synced threads; 0% fabricated threads disguised as real history).

### 3. Low-Cost Empirical Experiment (Executed 2026-12-30)
1. **Inspected local `~/.gemini` filesystem**:
   - Found real Antigravity conversation transcripts at:
     `~/.gemini/antigravity/brain/<conv_id>/.system_generated/logs/transcript.jsonl` (and `transcript_full.jsonl`).
   - Verified exact JSONL line schema:
     - `{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":"...","content":"<USER_REQUEST>\n...\n</USER_REQUEST>..."}`
     - `{"step_index":1,"source":"MODEL","type":"PLANNER_RESPONSE","status":"DONE","created_at":"...","model":"...","content":"..."}`
2. **Consulted official Antigravity docs** (`antigravity.google/docs/cli/conversations`, `/docs/projects`, `/docs/cli/commands/resume`):
   - Confirmed project definitions live in `~/.gemini/config/projects/<project_id>.json`.
   - Confirmed workspace-to-conversation mapping lives in `~/.gemini/antigravity-cli/cache/last_conversations.json`.
   - Confirmed saved local CLI/App conversations use SQLite databases and `agy conversations list --limit 0` is strictly read-only.
   - **Critical Limitation Found**: The user's two projects (`TF-personal-blog-online/` and `tongfangsun-collab/tongfangsun-collab.github.io`) display the **Cloud / Remote Agents** icon in Antigravity. Remote Agent conversations may be stored server-side and **not** mirrored to local disk unless opened locally or cached by the Antigravity desktop app.
   - **Python SDK Check**: Inspected `google.antigravity` (`v2026`) — exposes `Agent`, `LocalAgentConfig`, and `Conversation`, but has no public cloud conversation-listing API for Remote Agent threads.

### 4. Verdict (Claim B)
- **Adapt (Hybrid 3-Layer Real Mirror)** — Because local disk holds 100% of local CLI/App/SDK transcripts while Remote Agent cloud threads may live server-side:
  1. **Layer 1 (Automatic Local Mirror)**: `backend/history_sync.py` automatically scans `~/.gemini/antigravity/brain`, `~/.gemini/jetski/brain`, `~/.gemini/config/projects`, `last_conversations.json`, read-only SQLite DBs, and `agy conversations list`, parsing 100% verbatim messages with exact timestamps and marking them `source: "antigravity_mirror"`.
  2. **Layer 2 (Zero Fake Data + Live Cloud Antigravity Tab)**: Never show invented threads as real history. Every Project view includes a 1-click **"Live Antigravity Cloud"** toggle that loads the real logged-in `https://antigravity.google` web app inside a persistent partition (`persist:antigravity`), giving 100% live access to cloud threads!
  3. **Layer 3 (Direct Transcript Import & Custom Path Scan)**: Support importing `transcript.jsonl`, `.json`, or `.md` transcripts and adding any Mac-specific Antigravity data folder path without code changes.
