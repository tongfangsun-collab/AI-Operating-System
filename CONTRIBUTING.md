# Contributing to AI Operating System

Thank you for helping make AI tools feel as intuitive as an iPad!

## Core Philosophy

Before opening a PR, skim [`PRINCIPLES.md`](./PRINCIPLES.md) and [`GOALS.md`](./GOALS.md). Two rules guide every contribution:

1. **Zero engineer jargon in the primary UI (`P11`)** — If a non-programmer who uses an iPhone or iPad wouldn't understand a label (`MCP`, `SDK`, `JSONL`, `persist:`), translate it into a familiar everyday concept (`Apps`, `AI Helpers`, `Folders`, `iOS Switches`).
2. **Real functionality over static mockups (`P8`)** — Desktop apps should work with real sessions, OAuth popups, real downloads, and live AI context.

## Quick Local Dev Setup (macOS Intel & Apple Silicon M4)

```bash
git clone https://github.com/tongfangsun-collab/AI-Operating-System.git
cd AI-Operating-System
GEMINI_API_KEY="your_api_key_here" ./start-mac.sh
```

## Checks Before Opening a Pull Request

```bash
# 1. Verify JavaScript & Python syntax
node --check electron/main.js electron/preload.js renderer/app.js renderer/icons.js
python3 -m py_compile backend/server.py backend/store.py backend/discovery.py backend/history_sync.py

# 2. Verify zero engineer jargon in primary UI
python3 -c "import pathlib, re; html=pathlib.Path('renderer/index.html').read_text(); visible=re.sub(r'<!--.*?-->','',html,flags=re.S); jargon=[w for w in ['MCP','CSP','X-Frame-Options','JSONL','persist:','SKILL.md','SDK'] if re.search(r'>[^<]*'+re.escape(w)+'[^<]*<', visible)]; assert len(jargon)==0, jargon; print('OK')"
```

## Ideas We Welcome
- Additional zero-login open-source creative tools in the Apps grid
- New everyday AI Helper skills (in `.agents/skills/`) with crisp 16×16 pixel sprites
- Linux & Windows desktop polish alongside macOS Intel / Apple Silicon
