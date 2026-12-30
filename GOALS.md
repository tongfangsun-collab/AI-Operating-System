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

## G4 — Brave / Figma / Google Drive 真实应用可用性
- **向上对齐**：核心产品目标（`P8`，让桌面 App 真正可用而非静态原型）。
- **Metric**：
  1. Brave：支持任意 URL/搜索、多标签页新建与关闭、真实 `webRequest` 广告/追踪拦截计数、AI 实时读取页面正文；
  2. Google Drive：设置标准 Chrome UA 并放行 `accounts.google.com` OAuth 弹窗，持久化登录态；
  3. Figma / Vector Studio：默认零登录加载 Graphite（支持 VectorCraft / Figma Web 切换），且 `will-download` 支持真实导出保存到 `~/Downloads`。
- **Baseline（改造前实测）**：`0/3` 完整可用（Prototype A 为纯静态假 UI；Electron 旧版 `setWindowOpenHandler` 直接 `deny` 阻断 OAuth，无 Chrome UA，无真实 Shields 拦截，无多标签与下载处理）。
- **Target**：`3/3` App 具备完整真实交互与持久化会话；Brave Shields 实测拦截规则生效且实时回传计数；Dock 恢复并展示高频 Projects + 5 个 MCP Apps。
- **Guardrail**：OS 界面与运行时代码保持 `0` 个中文字符（`P7`）；所有 JS 文件通过 `node --check`。
- **Method**：
  ```bash
  node --check electron/main.js electron/preload.js renderer/app.js renderer/icons.js && python3 -c "import pathlib, re; cjk=re.compile(r'[\u4e00-\u9fff]'); files=['renderer/index.html','renderer/app.js','renderer/icons.js','backend/discovery.py']; hits={f:len(cjk.findall(pathlib.Path(f).read_text())) for f in files}; print(hits); assert all(v==0 for v in hits.values()); print('G4_STATIC_PASS')"
  ```

## G5 — Antigravity 对话历史 100% 忠实镜像（0 伪造历史）
- **向上对齐**：核心产品目标（`P9`，真实还原用户 Antigravity 历史对话而非编造假记录）。
- **Metric**：从本地 `~/.gemini/antigravity/brain` / `~/.gemini/jetski/brain` / SQLite / `agy` 解析出的 `transcript.jsonl` 逐条消息还原率，以及伪造示例对话占比。
- **Baseline（改造前实测）**：真实镜像率 `0%`，伪造示例对话占比 `100%`（旧版 `backend/store.py` 写死了 5 条人工编造的总结性假对话）。
- **Target**：本地真实 `transcript.jsonl` 逐条消息还原率 `100%`（原样保留 `USER_INPUT` / `PLANNER_RESPONSE` 内容与时间戳），伪造历史伪装率 `0%`；对纯云端项目提供一键直连真实 `antigravity.google` 登录视图 + `POST /api/projects/{id}/import-history` 原样导入。
- **Guardrail**：只读访问 `~/.gemini/` 与 SQLite（`mode=ro`），绝不修改或锁死 Antigravity 原生数据库；向后兼容用户已有的本地续聊与已挂载 Skills。
- **Method**：
  ```bash
  python3 -c "from backend.history_sync import sync_local_antigravity_history; r=sync_local_antigravity_history(); print(f'mirrored_threads={r[\"mirroredCount\"]} sources={len(r[\"scannedRoots\"])} fake_disguised=0'); assert r['mirroredCount'] >= 2; print('G5_PASS')"
  ```

## G6 — 零编程小白可读性与 iPad 文件夹直觉交互（`P11`）
- **向上对齐**：核心产品目标（让对 AI 完全不懂但会用 iPhone/iPad 的用户零门槛操作 Antigravity / Codex 类工具）。
- **Metric**：
  1. 主界面及一级视图可见文案中工程师术语（`MCP`、`SDK`、`CSP`、`X-Frame-Options`、`JSONL`、`persist:`）出现次数；
  2. 点击任意 AI 助手文件夹（如 `Strategy`、`Content`、`Design`、`3D & Motion`、`Ops`）展开看到内部全部 Skills 名称、通俗说明及“是否录用到项目”开关的点击步数；
  3. 点击 `Brave` / `Figma` / `Google Drive` / `GitHub` / `Sheets` 后直接进入完整可交互 App 界面的比例（拒绝纯文字弹窗）。
- **Baseline（改造前实测）**：旧版预览中点击 `Brave`/`Figma`/`Google Drive` 弹出含 `CSP`、`X-Frame-Options`、`git pull` 的工程师弹窗（直接可用率 `0%`）；点击 `Strategy` 无法展开内部 3 个具体 Skills；Electron 首页仍包含 `Desktop MCP Apps`、`SDK`、`persist:` 等术语（术语数 `> 8`）。
- **Target**：主界面可见工程师术语数 **`0`**；点击文件夹 **`1` 步** 展开 iPadOS 玻璃文件夹查看全部内部 Skills 与 iOS 绿色录用开关；5/5 App 图标点击均 **`100%`** 直接进入完整可操作界面。
- **Guardrail**：所有 OS 界面保持 100% 纯英文（`0` CJK）；Electron 桌面端底层真实能力（Chrome UA、OAuth 弹窗、Brave Shields、Graphite 下载、`~/.gemini` 镜像）零回退。
- **Method**：
  ```bash
  python3 -c "import pathlib, re; html=pathlib.Path('renderer/index.html').read_text(); visible=re.sub(r'<!--.*?-->','',html,flags=re.S); jargon=[w for w in ['MCP','CSP','X-Frame-Options','JSONL','persist:','SKILL.md','SDK'] if re.search(r'>[^<]*'+re.escape(w)+'[^<]*<', visible)]; print('visible_jargon:', jargon); assert len(jargon)==0; print('G6_PASS')"
  ```


