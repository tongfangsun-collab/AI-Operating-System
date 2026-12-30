# Antigravity iPad OS — Design Principles (`PRINCIPLES.md`)

> 规则写法：每条原则必须是可裁决冲突的取舍规则（“当 X 与 Y 冲突时选 X，因为 Z”），按优先级编号 `P1` → `P5`。

---

## P1 — 明确分类边界优先于单一扁平图标墙
- **规则**：当「把所有图标混排在一个 iPad 网格里」与「按**用途心智模型**清晰区分三类实体（① 我的 Projects、② 电脑本地/账号联动 MCP Apps、③ 项目所需 Agent Skills）」发生冲突时，**选三类清晰分区（或专属分组/抽屉）**，因为用户核心痛点是“不知道那么多 agent 和 skills 到底是什么、什么时候用”，扁平混排只会把命令行里的信息过载照搬到桌面上。
- **反例**：把 `figma-use`、`img2threejs`、`Brave`、`TF-personal-blog` 全部平铺在同一行无标签图标里。

## P2 — 一眼看懂“何时用 + 能做什么”优先于完整展示原始 SKILL.md
- **规则**：当「直接渲染冗长的原始 `SKILL.md` Markdown 文档」与「把每个 Skill 提炼成**通俗用途卡片（什么时候用 / 适用项目 / 触发词 / 一键挂载到项目）**，并把原文折叠到二级查看」发生冲突时，**选提炼后的用途卡片**，因为用户需要 3 秒判断某个 Skill 值不值得启用，而不是读 200 行系统提示词。

## P3 — 本地真实自动发现优先于手工硬编码清单
- **规则**：当「前端写死一套固定的 Skills/MCP 示例数据」与「后端实时扫描用户 Mac 本地 `~/.gemini/`、`~/.agents/`、`mcp_config.json` 与 `/Applications`，仅在无数据时回退示例」发生冲突时，**选实时自动发现**，因为用户会不断在电脑端增删 Skills（如刚加的 `design-principles`、`project-goals`、`empirical-research`），硬编码清单第一天就会过时。

## P4 — Liquid Glass 仅用于导航与容器层，内容可读性优先于炫技
- **规则**：当「在正文/技能说明/聊天记录背后叠加高透明毛玻璃」与「仅在桌面组件、Dock、侧边栏和顶栏使用 Liquid Glass，在阅读与 Q&A 内容层使用高对比度深色实底（对比度 ≥ 4.5:1）」发生冲突时，**选内容层高对比度实底**，因为这符合 Apple HIG（`web-build.md`），避免阅读疲劳。

## P5 — 跨芯片零折腾启动优先于依赖原生编译
- **规则**：当「安装最新版需要本地编译的依赖（如 Rust/OpenSSL 编译 `cryptography`）」与「锁定/优先使用预编译 wheel（`PIP_ONLY_BINARY`）以保证 Intel `x86_64` 与 Apple Silicon M4 `arm64` 均能一键跑通」发生冲突时，**选预编译与自动架构适配**，因为用户在 iMac Intel 与 MacBook Air M4 两台机器上并行使用。
