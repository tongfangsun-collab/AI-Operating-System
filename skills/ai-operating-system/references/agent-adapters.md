# Multi-Agent Backend Adapters (`POST /api/chat/stream`)

Your AI Operating System frontend speaks a single, simple Server-Sent Events (SSE) protocol:
- `data: {"type": "token", "text": "..."}`
- `data: {"type": "done"}`

Swap the backend streaming function to match whichever AI agent the user runs:

## 1. Antigravity Python SDK (Default in `AI-Operating-System`)
```python
from google.antigravity import Agent, LocalAgentConfig

config = LocalAgentConfig(system_instructions=system_instructions)
async with Agent(config) as agent:
    response = await agent.chat(full_prompt)
    async for token in response:
        yield _sse({"type": "token", "text": token})
```

## 2. Claude Code CLI (`claude` on PATH)
```python
import asyncio

proc = await asyncio.create_subprocess_exec(
    "claude", "-p", full_prompt,
    "--append-system-prompt", system_instructions,
    "--output-format", "text",
    cwd=workspace_path,
    stdout=asyncio.subprocess.PIPE,
    stderr=asyncio.subprocess.PIPE,
)
while chunk := await proc.stdout.read(256):
    yield _sse({"type": "token", "text": chunk.decode("utf-8", errors="replace")})
await proc.wait()
```

## 3. OpenAI Codex CLI (`codex` on PATH)
```python
import asyncio

prompt_with_sys = f"{system_instructions}\n\n{full_prompt}"
proc = await asyncio.create_subprocess_exec(
    "codex", "exec", prompt_with_sys,
    cwd=workspace_path,
    stdout=asyncio.subprocess.PIPE,
    stderr=asyncio.subprocess.PIPE,
)
while chunk := await proc.stdout.read(256):
    yield _sse({"type": "token", "text": chunk.decode("utf-8", errors="replace")})
await proc.wait()
```

## 4. Local Ollama / OpenAI-Compatible Endpoint
Point any OpenAI-compatible streaming client (`openai` Python SDK or `httpx`) to `http://127.0.0.1:11434/v1/chat/completions` with `stream=True`, forwarding each delta token as `_sse({"type": "token", "text": delta})`.
