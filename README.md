<div align="center">

# Antigravity UI / UX Theme Suite

**面向 Google Antigravity 桌面端的「信号灯塔」状态动效、支线提问三处联动、常亮三档限额预警与全套主题整合包**

[![Antigravity](https://img.shields.io/badge/Antigravity-2.34%2B%20%2F%202.38%2B-0D9488?style=flat-square)](#快速安装)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square)](#快速安装)
[![Zero ASAR Patch](https://img.shields.io/badge/Zero%20ASAR%20Patch-Runtime%20CDP-2563EB?style=flat-square)](#架构与无损隔离)
[![License: MIT](https://img.shields.io/badge/License-MIT-EA580C?style=flat-square)](./LICENSE)

*纯运行时轻量注入 + 官方原生插件协同 · 不改 `.asar` · 不破系统签名 · 零第三方 npm 依赖*

<br />

<img src="./assets/preview-hero-dual-mode.png" alt="Antigravity UI/UX Theme Suite 浅色与深色双模全景预览" width="100%" />

</div>

---

## 解决了什么痛点？

在 Antigravity 中并行运行多个会话、搭配右侧「支线提问（Side Question）」与左下角配额监控时，原版界面有四个高频痛点：

1. **进行中太暗淡**：原版 4 点进度图标仅 `4px` 且叠了 `opacity-70` 暗灰，浅色背景下余光几乎看不见。
2. **提问与未读混色**：等你审批/回答的阻断态与普通未读共用浅蓝，极易漏掉卡住等你确认的会话。
3. **支线提问没有运行提示**：原生 `sideQuestionView` 标签固定显示静态聊天图标；一旦切标签、收起右侧栏或切换父对话，无从判断支线在算还是已答完。
4. **限额卡片静息全灰 & Windows 浏览器打开异常**：上游默认把未悬停时的 100% 限额圆环/进度条做成淡灰，容易误以为耗尽；Windows 下右键本地中文 HTML「在浏览器中打开」也因 `url.dll` ANSI 解码与后台前台锁导致静默失效或不前置。

本仓库基于 [chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) (`v6.3.2-alpha.1`)，将**侧边栏三态视觉体系**、**支线提问三处联动**、**限额常亮三档语义色**、**8 套官方主题插件**与 **Windows 本地预览前台通道**整合为开箱即用套件，拉取后一条命令即可完整启用。

---

## 一、方案 A「信号灯塔（Precision Telemetry）」三态视觉体系

基于 **OOUX 状态优先级（`pending > running > unread > idle`）**、**三层 Design Tokens（Primitive → Semantic → Component）** 与 **WCAG 3:1 / 4.5:1 对比度规范**，严格区分动静层级——绝不让所有状态同时闪烁抢焦点：

<img src="./assets/preview-before-after-plan-a.png" alt="优化前原生弱灰点 vs 优化后方案 A 信号灯塔对比" width="100%" />

| 会话状态 | 浅色 / 深色语义色 | 图标与行级动效设计 | 设计意图 |
| :--- | :--- | :--- | :--- |
| **提问的 / 待处理** (`pending`) | `#EA580C` / `#FB923C`<br/>（高对比警示橙红） | **全栏唯一暖橙微底** + `3px` 左侧竖条 + 图标每 `3s` 轻颤 + `6.5px` 圆点 `1.6s` 雷达波 + 标题 `600` 加粗 | 最高优先级阻断态，余光 0.3 秒拉回焦点 |
| **进行中** (`running`) | `#0D9488` / `#2DD4BF`<br/>（高辨识翡翠青） | `5px` 四点阵列 `0.95s` 顺时针追逐缩放脉冲 + 柔光晕 + 行内轻扫光（无硬边条、无实底色） | 明确传达“正在计算”，不压过橙红待处理态 |
| **未阅读** (`unread`) | `#2563EB` / `#60A5FA`<br/>（饱和钴蓝） | **零循环动画**；`8.5px` 实心钴蓝圆点 + 静态 `15px` 柔光环 + 标题 `600` 加粗 | 已跑完静候查阅，安静清晰、零多余动画噪音 |
| **省电与无障碍** | 全量消费 CSS 变量 | 窗口隐藏（`data-ag-window-hidden="1"`）自动暂停全部动画；完整兼容 `prefers-reduced-motion: reduce` | 零后台空转，符合系统无障碍偏好 |

> 同步覆盖 **原生项目树**、**Recent 时间分组视图**、**折叠项目文件夹聚合角标** 三处，并通过 `syncBridge()` 在 `preset="native"` 原版配色下自动生效。

---

## 二、右侧「支线提问（Side Question）」三处实时联动

直接订阅 Antigravity 顶层 `TrajectoriesContext` 原生事件（`subscribe` / `provider.onDidChange`）并联动 Redux `sidePanelV2` 切片，实现**零轮询、事件驱动、零侵入点击逻辑**的三处同步状态指示：

<img src="./assets/preview-side-question-3surface.png" alt="右侧支线提问三处联动与悬停避让特写" width="100%" />

- **① 右侧支线标签页（`.agy-aux-tab`）**：运行时自动隐藏静态 `chat_add_on` 图标，切为 `4.5px` 翡翠青四点追逐 + 标签轻扫光；待确认染暖橙底 + 雷达波；后台答完亮静态钴蓝圆点 + 标题加粗。
- **② 右上角面板开关（`[data-testid="toggle-aux-sidebar"]`）**：右侧栏收起，或展开但停留在文件 / Diff / 终端等非支线标签时，按钮右上角亮起最高优先级状态点，悬停展示支线标题与状态摘要。
- **③ 左侧父对话行「支线」微型胶囊（`.ag-sq-row-pill`）**：在 Recent 视图与原生列表右侧独立占位，**不侵占主对话状态槽**；悬停、展开菜单或重命名时平滑淡出，完全不遮挡归档 / 置顶 / 更多按钮。

```mermaid
flowchart LR
    A["Redux sidePanelV2 + startingConversations"] --> B["按需租约管理器 (TrajectoriesContext)"]
    B -->|"仅保活当前对话支线 + 后台运行中支线"| C{"三态判定"}
    C -->|"step.status === 9 (WAITING)"| D["pending 橙红"]
    C -->|"status∈{2,3,4} / fullyIdle=false"| E["running 翡翠青"]
    C -->|"活跃态→IDLE 且非当前聚焦支线"| F["unread 钴蓝 (自动 release 租约)"]
    F -->|"切回该支线标签且窗口聚焦"| G["自动清除未读"]
```

- **零泄漏回收**：后台支线完成转 `IDLE` 后立刻 `unsubscribe()` 释放订阅租约。
- **冷启动说明**：若支线在重启前即已后台运行且本次尚未切入其父对话，切入一次父对话即自动接管。

---

## 三、侧边栏限额卡片：常亮三档语义预警色

解除上游静息态淡灰遮罩，让左下角限额圆环、进度条与紧凑双环在**未悬停时**也直接显示语义色，额度下降时自动切换预警色，并完整适配浅色、深色与 8 套主题变量：

<img src="./assets/preview-quota-vivid-states.png" alt="侧边栏限额卡片优化前静息淡灰 vs 优化后绿橙红三档常亮语义色对比" width="100%" />

| 剩余额度 | 状态（`data-level`） | 浅色原版语义色（圆环 / 进度条 / 数字） | 说明 |
| :--- | :---: | :--- | :--- |
| **`> 25%`** | `ok` | 绿色 `--ag-qb-ok`（`#1A7F37`） / 高对比正文色 | 额度充足，满环一眼区分于未加载态 |
| **`11% – 25%`** | `warn` | 琥珀橙黄 `--ag-qb-warn`（`#9A6700`） / 同色数字 | 额度偏低，无需悬停即可提前感知 |
| **`≤ 10%`** | `crit` | 警示红 `--ag-qb-crit`（`#CF222E`） / 同色数字 | 即将耗尽，强视觉提醒 |
| **同步中 / 无数据** | `muted` | 保留原生淡灰 `--ag-qb-muted` | 区分无数据与正常满额 |

> 独立维护在 `user/custom.css` 的 `__AG_USER_QUOTA_VIVID__` 围栏中，并已接入 `user/custom.js` 的 `#ag-sb-native-css-bridge`，原版浅色 / 深色及所有预设均无缝生效，后续升级内核不丢失。

---

## 四、附带的效率与内核优化

### 1. 侧边栏效率增强（`agy-sidebar-enhance`）
- **铃铛「未读置顶 + 最近」时间线视图**：点击 `Projects` 旁铃铛图标，原地按 **`进行中` → `未读` → `今天 / 昨天 / 更早`** 展示：
  - **全库捞取不截断**：`进行中` 与 `未读`（合并手动「标为未读」+ AI 新回复自然未读，手动未读排最前，包含已置顶的未读会话）全量置顶显示，不会被新对话挤掉；下方普通已读会话独立保留最近 `15` 条。
  - **铃铛实时数字角标**：铃铛右上角实时显示 `待处理 + 未读` 计数（有待处理亮橙红、仅未读亮钴蓝、归零隐藏），停留在「项目管理」视图时也会自动刷新。
  - **未读行一键已读**：未读行悬停操作栏内置快捷「标为已读 ✓」按钮，无需点开会话或展开 `⋮` 即可一键消掉待读。
- **折叠项目文件夹角标**：项目折叠时在右侧直接聚合展示待处理、进行中、未读数量，悬停列出前 4 条会话明细。

### 2. 8 套原生 Plugin Theme + Token 统计侧栏（`plugins/`）
安装时自动同步至 `~/.gemini/config/plugins/`，在 Antigravity 原生设置中直接切换：

| 预设主题 | 模式 | 主底色 | 主强调色 | 特色 |
| :--- | :---: | :---: | :---: | :--- |
| **Morandi Mineral** | Light | `#F4F1EA` | `#C86D51` | 莫兰迪古典矿物暖纸 |
| **Absolutely!** | Light | `#FCFCFB` | `#D97757` | 书卷暖白高对比 |
| **Silk Mist** | Light | `#F8F6F1` | `#C86D51` | 素绢浅雾轻编辑感 |
| **Dunhuang Fresco** | Light | `#EFE8DC` | `#C2664A` | 敦煌古壁暖赭低眩光 |
| **Meadow Inkstone** | Light | `#FAFBF9` | `#386B4B` | 草墨石砚 + 专属壁纸 |
| **Deep Mineral Slate** | Dark | `#15191C` | `#4C7C89` | 深海石青冷炭黑 |
| **Warm Parchment Night** | Dark | `#242320` | `#D97757` | 书卷暖炭夜间护眼 |
| **Forest Night** | Dark | `#181B18` | `#469155` | 幽林深松夜间平涂 |

- 同步内置 **`chuanban-token-analytics`** 零 CDP 原生右侧栏 Token 统计 Sidecar 插件。

### 3. `core/daemon.mjs` Windows 本地预览与前台拉起优化
- 替换 Windows 原有 `rundll32 url.dll,FileProtocolHandler`（解决中文 UTF-8 路径乱码与后台进程无法置顶 Chrome 问题）：在守护进程内置仅监听 `127.0.0.1` 的随机 Token 静态预览服务，交由处于前台的 Antigravity 原生 `openExternal` 拉起默认浏览器，自动置顶前台且完整加载同目录相对静态资源，附注册表默认浏览器直启兜底。
- 已同步更新 `core/manifest.json` SHA-256 哈希并以 `.gitattributes` 锁定 LF 行尾，跨平台克隆后 `node install.mjs doctor` 校验全绿。

---

## 快速安装

> **环境要求**：Node.js `>= 22.0.0`（完整 SQLite 实时指标需 `>= 22.13`），Google Antigravity `>= 2.34.0`（已实机验证至 `2.38.0`）。

### 1. 全新安装（一键全量启用）

```bash
git clone https://github.com/Kiasma1/antigravity-ui-ux-theme.git
cd antigravity-ui-ux-theme
node install.mjs
node install.mjs verify
```

### 2. 已安装上游 `chuanban-antigravity-theme-patch` 的用户

传入 `--sync-user` 会先自动备份原有 `user/` 到 `~/.gemini/antigravity/theme-patch/backups/`，再同步全套视觉、支线与常亮限额增强：

```bash
git clone https://github.com/Kiasma1/antigravity-ui-ux-theme.git
cd antigravity-ui-ux-theme
node install.mjs --sync-user
node install.mjs verify
```

### 3. 日常维护与排障

```bash
# 环境体检（字体、CDP 端口、core SHA-256 与窗口实时状态）
node install.mjs doctor

# 安全模式（临时绕过 user/ 层快速定界）
node install.mjs verify --safe-mode

# 回滚至上一次自动快照 / 彻底卸载还原官方原貌（保留 user/ 配置）
node install.mjs rollback
node install.mjs uninstall
```

---

## 架构与无损隔离

```text
antigravity-ui-ux-theme/
├── install.mjs                 # 生命周期 CLI（install / verify / doctor / rollback / uninstall）
├── core/                       # 注入内核（含 Windows 本地预览优化与同步更新后的 manifest.json）
├── user/                       # 无损改装层（独立围栏，2.5s 自动热重载）
│   ├── config.json             # 预设、汉化与模块开关
│   ├── custom.css              # 侧边栏增强 + 方案 A 三层 Token + 支线联动 + 常亮限额三档色
│   ├── custom.js               # Recent/文件夹模块 + native 桥接器 + 支线三态事件订阅器
│   └── i18n.override.json      # 个人汉化词条覆盖入口
├── plugins/                    # 官方原生插件包（8 套主题 + Token 统计右侧栏）
├── assets/                     # README 2x 高清预览图（4 张）
├── SKILL.md                    # AI Agent 部署与二次改装契约
├── CHANGELOG.md                # 上游演进记录
├── README.upstream.md          # 上游原版完整文档
└── LICENSE                     # MIT 开源协议
```

- **微调配色 / 动效**：所有方案 A 与限额常亮变量集中在 [`user/custom.css`](./user/custom.css) 的 `__AG_USER_STATUS_VISIBILITY__` 与 `__AG_USER_QUOTA_VIVID__` 围栏中，保存后守护进程 **2.5 秒内自动热重载**，无需重启 Antigravity。
- **零冲突围栏**：全部个人扩展位于独立围栏（`__AG_USER_STATUS_VISIBILITY__` / `__AG_USER_QUOTA_VIVID__` / `__AG_USER_SIDE_QUESTION_STATUS__`）并在 DOM 声明 `data-ag-plugin-ui="1"` 与 `data-ag-no-i18n="1"`，不干扰上游汉化与主线程渲染。

---

## 致谢与开源协议

本项目基于以下优秀 MIT 开源项目整合与二次增强，谨向原作者致敬：

- [Anarcadia/chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) — CDP 轻量注入内核、字体/汉化引擎、官方主题与 Token 统计插件（原版完整文档见 [README.upstream.md](./README.upstream.md)）
- `fxzer/agy-kit` — 侧边栏 Fiber/Redux 状态模型与 Recent / 文件夹状态聚合思路
- `ghang/ghang-antigravity-local-ui` — `user/` 改装层插件与外观面板集成模式

遵循 [MIT License](./LICENSE) 开源。
