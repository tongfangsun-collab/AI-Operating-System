# Antigravity iPad OS — Project Goals (`GOALS.md`)

> 每个目标包含：Metric（指标）、Baseline（实测基线）、Target（目标）、Guardrail（护栏指标）与 Method（可复现验证命令）。

---

## G1 — 3 秒内分辨“电脑本地 MCP Apps”与“项目 Agent Skills”
- **向上对齐**：核心产品目标（解决“不知道 Antigravity 里一堆 agent/skills 是什么、怎么组织”）。
- **Metric**：首页与导航中三类实体（`Projects` / `Desktop MCP Apps` / `Project Agent Skills`）的显式分类覆盖率，以及每个 Skill 具备中文/通俗“用途摘要 + 适用场景标签 + 一键绑定到项目”的比例。
- **Baseline（改造前实测）**：`0%`（旧版 `renderer/app.js` 仅平铺 Projects 与 4 个 MCP Apps，完全未展示或分类任何 Agent Skills）。
- **Target**：`100%` 已发现 Skills 自动归类到语义分组（如 *产品与决策 / 设计与前端 / 3D 与视觉 / 办公与自动化*），且与 *Desktop MCP Apps*（Brave / Figma / Google Drive / GitHub）视觉与交互彻底分离。
- **Guardrail**：首页首屏可见分区数 `≤ 3`（不把桌面做成复杂后台表单）；最小字号 `≥ 12px`。
- **Method**：
  ```bash
  curl -s http://127.0.0.1:8765/api/catalog | jq '{desktopMcpApps: (.desktopMcpApps|length), skillGroups: (.skillGroups|length), totalSkills: (.skills|length), uncategorized: ([.skills[] | select(.category == null or .category == "")] | length)}'
  ```

## G2 — Mac 本地 Skills / MCPs / Apps 自动发现与解析准确率
- **向上对齐**：子系统目标（后端自动发现引擎 `backend/discovery.py` → 支撑 G1 实时准确展示）。
- **Metric**：成功解析 `SKILL.md` YAML frontmatter（`name` + `description` + 来源路径 `global`/`workspace`/`builtin`）的成功率与响应延迟。
- **Baseline（改造前实测）**：`0` 个 Skills 被扫描（旧版 `backend/server.py` 仅检查 `mcp_config.json`，未扫描任何 `SKILL.md`）。
- **Target**：解析成功率 `100%`（支持 `~/.gemini/skills`、`~/.gemini/config/skills`、`~/.gemini/antigravity/skills`、`~/.agents/skills` 及各项目 `.agents/skills`），单次 `/api/catalog` 响应 `< 150ms`。
- **Guardrail**：单个损坏/无 frontmatter 的 `SKILL.md` 不得导致接口 500 崩溃（必须优雅降级提取文件名与首段文本）。
- **Method**：
  ```bash
  python3 -c "import time; from backend.discovery import build_catalog; t=time.perf_counter(); c=build_catalog(); dt=(time.perf_counter()-t)*1000; print(f'skills={len(c[\"skills\"])} groups={len(c[\"skillGroups\"])} ms={dt:.1f}')"
  ```

## G3 — Skill 一键挂载到 Project 并在 Q&A 中生效
- **向上对齐**：核心产品目标（让 Skills 不只是“能看懂”，而是“点一下就能在对应项目里用起来”）。
- **Metric**：用户可在 iPad OS 里将任意 Skill 绑定/解绑到指定 Project（持久化到 `~/.antigravity-ipad-os/data.json`），并在该 Project 的 `/api/chat/stream` 系统提示词中自动注入已挂载的 Skills 摘要。
- **Baseline（改造前实测）**：`0` 个 Project 支持挂载/解绑 Skills（旧版仅静态列出 `mcps` 数组）。
- **Target**：`POST /api/projects/{id}/skills` 持久化成功率 `100%`，刷新页面后状态保留，且 `_build_system_and_prompt` 自动包含已挂载 Skills。
- **Guardrail**：不得破坏既有 `projects` 数据结构与 `threads` 历史聊天记录（向后兼容旧 `data.json`）。
- **Method**：
  ```bash
  python3 -c "from backend import store; from backend.server import _build_system_and_prompt, ChatStreamRequest; store.toggle_project_skill('tf-blog', 'design-principles', True); sys_p, _ = _build_system_and_prompt(ChatStreamRequest(mode='project', prompt='test', projectId='tf-blog', threadId='cloudflare')); assert 'design-principles' in sys_p; print('G3_PASS')"
  ```
