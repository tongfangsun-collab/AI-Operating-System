# Research 001: Skills 与 Desktop MCP Apps 分类及本地自动发现方案

- **日期**：2026-12-29
- **对齐原则**：`P1`（三类明确分区）、`P2`（通俗用途卡片优先）、`P3`（本地实时自动发现优先）
- **对齐目标**：`G1`（3 秒内分辨）、`G2`（100% 解析率且 `< 150ms`）、`G3`（一键挂载到项目）

---

## 1. 可证伪声明（Falsifiable Claim）
> “通过后端递归扫描本机 `~/.gemini/` 与 `/opt/antigravity/plugins` 下的所有 `SKILL.md` 文件，可以在 `< 150ms` 内返回干净、无噪音的用户 Skills 清单，直接用于 iPad OS 首页展示。”

## 2. 快速桌面检查（Desk Check）
- **对照 `P1`**：如果把用户自己装的 Project Skills 与 Brave/Figma/Google Drive 等电脑本地 MCP Apps 混排，用户仍然分不清“哪个是软件、哪个是项目能力”。必须在数据模型中拆分为三个顶层集合：`projects`、`desktopMcpApps`、`skills`（按语义归类为 `skillGroups`）。
- **对照 `P2`**：`SKILL.md` 原文通常有 80–300 行英文提示词，直接展示会违反 `P2`。必须提取 `name`、`description`、自动归纳通俗的一句话用途、适用阶段标签，并把原文折叠到详情抽屉。
- **对照 `G2`**：需要验证真实磁盘扫描耗时与结果噪音。

## 3. 最低成本证伪实验（Experiment）
在当前环境对 `~/.gemini/skills`、`/opt/antigravity/builtin/skills`、`/opt/antigravity/plugins` 执行真实 `SKILL.md` 扫描并计时：

- **实测结果**：
  - 扫描到 **`1,571` 个 `SKILL.md`**（其中绝大部分来自 `/opt/antigravity/plugins` 预装但未连接的所有官方/第三方插件包）
  - 耗时 **`2,598.3 ms`**（超出 `G2` 目标 `< 150ms` 约 17 倍！）
  - `100%` 的 `SKILL.md` 均包含标准 YAML frontmatter（`name:` + `description:`）

## 4. 结论（Verdict）：**Adapt**
- **为什么不是直接 Adopt 原方案**：无限制扫描 `/opt/antigravity/plugins` 会带来 1,500+ 条噪音并拖慢到 2.6 秒，直接破坏 `P1` 与 `G2`。
- **具体调整（Adapt 方案）**：
  1. **精准限定扫描目录**（仅扫描用户主动安装/使用的目录）：
     - `~/.gemini/skills/*/SKILL.md`
     - `~/.gemini/config/skills/*/SKILL.md`
     - `~/.gemini/antigravity/skills/*/SKILL.md`
     - `~/.agents/skills/*/SKILL.md`
     - 已注册项目的 `<workspacePath>/.agents/skills/*/SKILL.md`
     - 本机 `mcp_config.json` 中已配置的 MCP Servers（用来标记哪些 Desktop MCP Apps 已连接）
  2. **三区清晰数据模型（落实 `P1`）**：
     - **Zone 1 — My Projects**：你的真实项目（带历史聊天 + 已挂载的 Project Skills 徽章）。
     - **Zone 2 — My Mac MCP Apps**：电脑端常用软件（Brave、Figma、Google Drive、GitHub、Google Sheets），点开是原生 WebView + 右侧 AI Dialog。
     - **Zone 3 — Project Agent Skills（文件夹/分组图标 + Skill Library 视图）**：把所有 Agent Skills 自动归类为 4 个清晰文件夹/分组：
       - **产品与决策**（`design-principles`、`project-goals`、`empirical-research`）
       - **设计与前端**（`figma-design-to-code`、`figma-generate-design`、`projectDlayout`、`web-app-development`、`generative_ui`）
       - **3D 与视觉**（`img2threejs`、`figma-3d-transforms`、`figma-shaders`）
       - **工程与系统**（`agy-customizations`、`env-setup`、`antigravity-guide`、`migrate-workflows`）
  3. **一键挂载闭环（落实 `G3`）**：点开任意 Skill 卡片，一眼看到「解决什么问题 / 维护什么文档 / 什么时候用」，点击开关即可直接挂载或卸载到 `TF-personal-blog` 或 `tongfang.github.io`，并在该项目 Q&A 时自动注入。
