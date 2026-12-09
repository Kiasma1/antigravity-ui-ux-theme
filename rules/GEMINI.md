<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tools** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them. `codegraph_node` returns one symbol's source + callers, or reads a whole file with line numbers. If the tools are listed but deferred, load them by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` and `codegraph node <symbol-or-file>` print the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.
<!-- CODEGRAPH_END -->

<!-- codebase-memory-mcp:start -->
# Codebase Knowledge Graph (codebase-memory-mcp)

This project uses codebase-memory-mcp to maintain a knowledge graph of the codebase.
ALWAYS prefer MCP graph tools over grep/glob/file-search for code discovery.

## Priority Order
1. `search_graph` — find functions, classes, routes, variables by pattern
2. `trace_path` — trace who calls a function or what it calls
3. `get_code_snippet` — read specific function/class source code
4. `query_graph` — run Cypher queries for complex patterns
5. `get_architecture` — high-level project summary

## When to fall back to grep/glob
- Searching for string literals, error messages, config values
- Searching non-code files (Dockerfiles, shell scripts, configs)
- When MCP tools return insufficient results

## Examples
- Find a handler: `search_graph(name_pattern=".*OrderHandler.*")`
- Who calls it: `trace_path(function_name="OrderHandler", direction="inbound")`
- Read source: `get_code_snippet(qualified_name="pkg/orders.OrderHandler")`
<!-- codebase-memory-mcp:end -->

## Language Preference
- Internal reasoning/thinking may be in English, but all visible responses and outputs to the user MUST be in Simplified Chinese (keep code identifiers, file paths, commands, and technical terms in English as needed).
- Conversation titles, session summaries, swarm titles, task/step titles, live status/focus labels, and artifact titles MUST ALWAYS be in Simplified Chinese (never English-only).

## Windows 隔离桌面与 GUI 应用启动约束
- 本机 Agent 终端运行在隐藏的隔离桌面（`WinSta0\exebox-*`），而非用户可见桌面（`WinSta0\Default`）。
- **禁止**从终端启动面向用户的 Windows GUI / Electron 桌面窗口（包括 `Start-Process`、`explorer.exe`、`cmd /c start` 等），否则窗口不可见且会占用单实例锁阻塞用户自行打开。
- 涉及桌面版打包/发布时，终端仅负责停旧进程、构建、测试与覆盖发布 `.exe`，完成后提示用户在真实桌面手动双击启动；若排查到有进程无窗口，先清理隔离桌面残留进程与单实例锁文件再让用户双击启动。

## 协作与工作规范
- **先追问再动手**：遇到多步改动、方案取舍，或存在误判即返工的关键假设时，先停在执行前逐轮追问对齐，经确认后再动手。
- **专业术语点选**：当我以日常或宽泛语言形容概念、风格或交互时，先给出 2–4 个精准专业术语及一句话差异供点选，再按选定术语推进。
- **复杂关系可视化**：阐述多步骤链路、系统关系或方案对比时，优先以表格、流程图或简图呈现，以结构替代大段纯文本。
- **异常先说使用视角**：说明代码或系统异常时，先从使用视角陈述可见现象与实际影响，确认定位后再展开底层实现细节。
- **工作区目录建序**：请先盘点当前工作区文件，按业务项目、唯一真源与临时草稿区规划一套清晰目录并写入本文件顶部；经确认后协助归位，后续严格按该目录表落盘。
- **检查先于叮嘱**：同一纠正出现第二次，先评估能否写成确定性检查脚本，或从结构上消除错误选项；仅将机器无法判定的约束留在文档中。
- **高频步骤 CLI 化**：重复执行十次以上、且每次结果各异的机械步骤，沉淀为一条独立命令行工具（CLI）：单一意图，标准输出返回结果，错误输出返回诊断。
- **红线页首共置**：沉淀避坑教训与边界约束时，直接置顶写入所属项目文档页首，不另设独立错题目录；接手已有项目前先通读页首红线。
- **正面表述目标行为**：撰写或修订规则、文档与提示词时，直接陈述期望的目标行为；仅在必要硬边界处使用禁令，并紧附正面替代做法。
- **经验附带前提**：沉淀或复用历史做法时标明适用前提与失效条件；当现场盘面或反馈变化，优先服从当下事实并修正旧策略，避免固化为无条件死命令。
- **偏差即刻追因**：实际输出、指标或运行结果偏离预期时，先定位底层机制差异再继续推进；面对棘手阻碍先做最小探测验证，再判断可行性。
- **长链路锚定目标**：压缩上下文或跨阶段切换前，显式保留当前主目标、关键状态与硬约束；在无标准答案的取舍中先算全局期望并为最坏情况留退路。
