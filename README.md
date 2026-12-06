<div align="center">

# Antigravity UI / UX Theme Suite

**面向 Google Antigravity 桌面端的全套 UI / UX 整合配置：方案 A「信号灯塔」三态动效 · 支线提问三处联动 · 铃铛未读置顶与角标 · 常亮三档限额预警 · Ponytail / ADHD 模式胶囊 · 对话书签 · Add Model 中文兼容补丁**

[![Antigravity](https://img.shields.io/badge/Antigravity-2.34%2B%20%2F%202.38%2B-0D9488?style=flat-square)](#快速安装)
[![Base Core](https://img.shields.io/badge/Core-Chuanban%20v6.3.4-2563EB?style=flat-square)](#上游来源fork-关系与开源协议总表)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square)](#快速安装)
[![License: MIT](https://img.shields.io/badge/License-MIT-EA580C?style=flat-square)](./LICENSE)

*主主题与侧边栏套件纯运行时轻量注入（零 `.asar` 修改 · 不破系统签名） · 可选 `addons/` 独立隔离*

<br />

<img src="./assets/preview-hero-dual-mode.png" alt="Antigravity UI/UX Theme Suite 浅色与深色双模全景预览" width="100%" />

</div>

---

## 上游来源、Fork 关系与开源协议总表

本仓库是一个**二次整合与深度增强的 UI/UX 配置套件**，所有上游项目均保留完整出处、原作者署名与原始开源协议边界，绝不混淆「零 ASAR 运行时主题」与「可选 ASAR 扩展补丁」：

| 模块 / 目录 | 上游 GitHub 仓库 | 原作者 | 上游协议 | 集成方式 | 本仓库二次改动与增强 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **主题注入内核 & 8 套原生主题 & Token 统计**<br/>`core/` · `install.mjs` · `plugins/chuanban-*` | [Anarcadia/chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) (`v6.3.4`) | `@Anarcadia` | MIT | 基于上游同步二开 | ① 修复 Windows 下右键本地中文 HTML「在浏览器中打开」静默失效与后台 Chrome 不前置（`127.0.0.1` 随机 Token 静态预览 + 前台 `openExternal`）；② 集成只读 SQLite `session-modes` 解析与 `__agRequestSessionModes` CDP 绑定，实时驱动 `Ponytail` / `ADHD` 模式胶囊；③ 同步重算 `core/manifest.json` SHA-256 |
| **侧边栏铃铛视图 & 折叠项目角标**<br/>`user/custom.js` · `user/custom.css` | [wysxxx/antigravity-sidebar-enhance](https://github.com/wysxxx/antigravity-sidebar-enhance) | `@wysxxx` | MIT | 深度二开内嵌 `user/` | 重构铃铛筛选：新增全库捞取不截断的独立「未读」置顶分组（手动标未读优先 + 含已置顶未读 + 普通已读独立留 15 条）、铃铛右上角实时数字角标、未读行一键「标为已读 ✓」、以及 `preset="native"` 样式桥接器 `#ag-sb-native-css-bridge` |
| **侧边栏 Fiber / Redux 状态思路** | [fxzer/agy-kit](https://github.com/fxzer/agy-kit) | `@fxzer` | MIT | 架构参考 | 沿用其 Fiber/Redux 聚合模型并扩展出「信号灯塔」三态视觉与支线三处事件订阅 |
| **左下角限额卡片样式基础** | [ghang/ghang-antigravity-local-ui](https://github.com/ghang/ghang-antigravity-local-ui) | `@ghang` | MIT | 已合入上游 `v6.3.4` + `user/` 覆盖 | 新增 `__AG_USER_QUOTA_VIVID__` 围栏，解除上游静息淡灰遮罩，让圆环/进度条/数字在未悬停时常亮绿 / 橙黄 / 红三档语义预警色 |
| **对话内消息书签 & 跨会话定位**<br/>`plugins/agy-bookmarks/` | [LNPANDY/agy-bookmarks](https://github.com/LNPANDY/agy-bookmarks) (`v0.2.0`) | `@LNPANDY` | MIT | 原样打包附带（可选启用） | 保留上游 MIT 源码与独立安装脚本，支持对话内收藏单条消息、备注、色标与跨会话跳转 |
| **自定义模型 / Add Model 中文汉化兼容**<br/>`addons/antigravity-add-model-zh/` | [vahapogut/antigravity-add-model](https://github.com/vahapogut/antigravity-add-model) | `@vahapogut` | Apache-2.0 | 仅存标准 `.patch` + 自动化脚本（可选，**修改 `app.asar`**） | 21 行 `zh-i18n-compat.patch` 补齐中文汉化后的 4 处 DOM 挂载锚点（`系统设置` / `模型与用量·模型配置` / `刷新配额` / `模型·查看用量`），让设置页 `Custom Models / Add model` 与下拉搜索框在中文界面正常显示 |
| **会话模式胶囊 `Ponytail` / `ADHD`**<br/>`core/daemon.mjs` · `user/custom.js` · `user/custom.css` | [Kiasma1/antigravity-codex-theme](https://github.com/Kiasma1/antigravity-codex-theme)（适配 [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) · [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd)） | `@Kiasma1` | MIT | 从本人旧 Fork 迁入并适配 `v6.3.4` | 常驻左下角「系统设置」行右侧：后台通过 `withReadOnlyDb` 只读解析当前会话 SQLite `<user_rules>`、历史指令与插件开关，绿/灰胶囊精准显示 `Ponytail`（含 `·U` / `·L` 等级）与 `ADHD` 实时状态；点击可循环填入切换指令且保护未发草稿，经 `#ag-sb-native-css-bridge` 兼容 `preset="native"` |
| **本仓库原创增强**<br/>`user/custom.css` · `user/custom.js` | [Kiasma1/antigravity-ui-ux-theme](https://github.com/Kiasma1/antigravity-ui-ux-theme) | `@Kiasma1` | MIT | 原创围栏模块 | ① 方案 A「信号灯塔」三层 Token 与动静分层视觉；② 右侧「支线提问（Side Question）」三处零轮询事件联动；③ 限额常亮语义色；④ 铃铛未读置顶重构；⑤ `Ponytail` / `ADHD` 会话模式胶囊 |

---

## 解决了哪些核心痛点？

1. **进行中太暗淡、提问与未读混色**：原版 4 点图标仅 `4px` 淡灰，等待你拍板的「提问态」和「普通未读」共用浅蓝，多会话并行时极易漏看卡住的任务。
2. **右侧支线提问完全无提示**：原生 `sideQuestionView` 标签硬编码静态图标，一旦切标签或收起右侧栏，不知道后台支线在算还是已答完。
3. **铃铛视图挤掉手动标记的「稍后阅读」**：原版铃铛只截最近 15 条，几天前专门标未读提醒自己以后看的重要会话会被新对话挤出列表，且铃铛图标本身没有角标计数。
4. **限额卡片 100% 却是淡灰**：上游默认把未悬停时的满额圆环/进度条做成淡灰，容易误以为额度耗尽或未加载。
5. **中文汉化下 `antigravity-add-model` 消失 & Windows 浏览器打开不前置**：汉化后上游英文 DOM 正则失配导致设置页看不到 `Add model`；Windows 下右键本地中文 HTML「在浏览器中打开」因 `url.dll` ANSI 解码与后台前台锁导致失效或不置顶。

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

---

## 二、铃铛视图升级：全库未读置顶、实时角标与一键已读

面向把「标为未读」当成**稍后阅读 / 待办清单**的重度多会话工作流，彻底重构了侧边栏铃铛按钮与列表筛选逻辑：

<img src="./assets/preview-bell-unread-inbox.png" alt="铃铛视图升级：全库未读置顶、实时数字角标与悬停一键标为已读对比" width="100%" />

- **独立「未读」置顶分组**：按 **`进行中` → `未读` → `今天 / 昨天 / 更早`** 排列；`进行中` 与 `未读` 从全库所有会话中捞取且**永不截断**，下方普通已读会话独立保留最近 `15` 条。
- **手动未读优先 + 完整清单**：合并你手动右键「标为未读」的旧会话与 AI 新回复自然未读，**手动标未读排在最前**，即使该会话同时已在顶部「已置顶」区也会保留在「未读」分组里，确保折叠置顶区也不漏看。
- **铃铛右上角实时数字角标**：显示 `待处理 + 未读` 总数（超 99 显示 `99+`）；有待处理亮橙红、仅未读亮钴蓝、归零自动隐藏，停留在「项目管理」视图时同样实时刷新。
- **未读行悬停一键「标为已读 ✓」**：悬停在未读行上时，操作栏最左侧新增 `✓` 按钮，不用点开会话或展开 `⋮` 即可一键消掉待读。

---

## 三、右侧「支线提问（Side Question）」三处实时联动

直接订阅 Antigravity 顶层 `TrajectoriesContext` 原生事件（`subscribe` / `provider.onDidChange`）并联动 Redux `sidePanelV2` 切片，实现**零轮询、事件驱动、零侵入点击逻辑**的三处同步提示：

<img src="./assets/preview-side-question-3surface.png" alt="右侧支线提问三处联动与悬停避让特写" width="100%" />

- **① 右侧支线标签页（`.agy-aux-tab`）**：运行时自动隐藏静态 `chat_add_on` 图标，切换为 `4.5px` 翡翠青四点追逐 + 标签轻扫光；待确认染暖橙底 + 雷达波；后台答完亮静态钴蓝圆点 + 标题加粗。
- **② 右上角面板开关（`[data-testid="toggle-aux-sidebar"]`）**：右侧栏收起，或展开但停留在文件 / Diff / 终端等非支线标签时，按钮右上角亮起最高优先级状态点，悬停展示支线标题与状态摘要。
- **③ 左侧父对话行「支线」微型胶囊（`.ag-sq-row-pill`）**：在铃铛视图与原生列表行右侧独立占位，**不侵占主对话状态槽**；悬停、展开菜单或重命名时平滑淡出，100% 不遮挡操作按钮。

```mermaid
flowchart LR
    A["Redux sidePanelV2 + startingConversations"] --> B["按需租约管理器 (TrajectoriesContext)"]
    B -->|"仅保活当前对话支线 + 后台运行中支线"| C{"三态判定"}
    C -->|"step.status === 9 (WAITING)"| D["pending 橙红"]
    C -->|"status∈{2,3,4} / fullyIdle=false"| E["running 翡翠青"]
    C -->|"活跃态→IDLE 且非当前聚焦支线"| F["unread 钴蓝 (自动 release 租约)"]
    F -->|"切回该支线标签且窗口聚焦"| G["自动清除未读"]
```

---

## 四、侧边栏限额卡片：常亮三档语义预警色

解除上游静息态淡灰遮罩，让左下角限额圆环、进度条与紧凑双环在**未悬停时**也直接展示语义色，额度下降时自动切换预警色，自动跟随浅色 / 深色与全部 8 套主题配色变量：

<img src="./assets/preview-quota-vivid-states.png" alt="侧边栏限额卡片优化前静息淡灰 vs 优化后绿橙红三档常亮语义色对比" width="100%" />

| 剩余额度 | 状态（`data-level`） | 浅色原版语义色（圆环 / 进度条 / 数字） | 说明 |
| :--- | :---: | :--- | :--- |
| **`> 25%`** | `ok` | 绿色 `--ag-qb-ok`（`#1A7F37`） / 深色正文 | 额度充足，满环一眼区分于未加载态 |
| **`11% – 25%`** | `warn` | 琥珀橙黄 `--ag-qb-warn`（`#9A6700`） / 同色数字 | 额度偏低，无需悬停即可提前感知 |
| **`≤ 10%`** | `crit` | 警示红 `--ag-qb-crit`（`#CF222E`） / 同色数字 | 即将耗尽，强视觉提醒 |
| **同步中 / 无数据** | `muted` | 保留原生淡灰 `--ag-qb-muted` | 区分无数据与正常满额 |

---

## 五、可选扩展：`antigravity-add-model` 中文汉化兼容补丁

如果你同时使用 [vahapogut/antigravity-add-model](https://github.com/vahapogut/antigravity-add-model) 在 Antigravity 内接入自定义 OpenAI / Anthropic / Ollama 模型，开启中文汉化后会因标题被译为「模型与用量 / 模型配置」导致 `Custom Models / Add model` 挂载失败。

仓库在 [`addons/antigravity-add-model-zh/`](./addons/antigravity-add-model-zh/) 提供仅 21 行的标准补丁与跨平台拉取构建脚本，零侵扰主主题的零 ASAR 架构：

<img src="./assets/preview-add-model-zh-compat.png" alt="antigravity-add-model 中文汉化兼容补丁挂载效果对比" width="100%" />

```bash
# 1. 自动克隆上游 vahapogut/antigravity-add-model、打中文兼容补丁并构建 dist/
node addons/antigravity-add-model-zh/apply-zh-patch.mjs

# 2. 完全退出 Antigravity 桌面客户端后部署（会修改 app.asar，详见 addons 目录说明）
node addons/antigravity-add-model-zh/apply-zh-patch.mjs --skip-build --deploy
```

---

## 六、内置原生插件与 Windows 内核优化

### 1. 8 套官方主题 + Token 统计侧栏 + 对话书签（`plugins/`）
- **8 套原生主题（`chuanban-antigravity-themes` `v6.3.4`）**：Morandi Mineral、Absolutely!、Silk Mist、Dunhuang Fresco、Meadow Inkstone（含专属壁纸）、Deep Mineral Slate、Warm Parchment Night、Forest Night，安装主包时自动同步至 `~/.gemini/config/plugins/`。
- **Token 统计右侧栏（`chuanban-token-analytics` `v6.3.4`）**：零 CDP 原生 Sidecar 面板，实时统计会话 Token 消耗与模型配额。
- **对话内消息书签（`plugins/agy-bookmarks` `v0.2.0`，MIT · [LNPANDY/agy-bookmarks](https://github.com/LNPANDY/agy-bookmarks)）**：支持收藏对话内任意关键回答、添加备注与色标、跨会话一键定位，按需一条命令安装：
  ```bash
  node plugins/agy-bookmarks/scripts/install.mjs
  ```

### 2. `core/daemon.mjs` Windows 本地预览优化 & `Ponytail / ADHD` 模式胶囊
- **Windows 本地中文 HTML 预览与前台拉起**：替换上游 Windows 下会导致中文路径乱码和后台窗口不置顶的 `rundll32 url.dll,FileProtocolHandler`，在守护进程内置仅绑定 `127.0.0.1` 的随机 Token 静态预览服务（严格限制在目标文件目录内、禁止 `..` 越界），交由当前处于前台的 Antigravity 原生 `openExternal` 拉起默认浏览器，自动置顶前台并完整加载同目录相对静态资源。
- **`Ponytail` / `ADHD` 实时模式胶囊**：常驻侧边栏左下角「系统设置」行右侧（侧栏过窄或首页自动隐藏）。守护进程复用 `withReadOnlyDb` 只读读取当前会话 `.db` 中的 `<user_rules>`、历史指令与 `~/.gemini/config/config.json` 插件状态，实时推送并显示 `Ponytail`（`·U` / `·L` 对应 `ultra` / `lite`）与 `ADHD` 绿/灰胶囊；点击循环向输入框填入 `/ponytail full → ultra → lite → stop` 或 `/i-have-adhd ↔ stop adhd mode`（输入框存在未发草稿时自动提示并拒绝覆盖）。
- **完整校验**：已同步更新 `core/manifest.json`（`v6.3.4`）SHA-256 校验哈希并用 `.gitattributes` 锁定 LF 行尾，跨平台克隆后 `node install.mjs doctor` 校验全绿。

---

## 快速安装

> **环境要求**：Node.js `>= 22.0.0`（完整 SQLite 实时指标需 `>= 22.13`），Google Antigravity `>= 2.34.0`（已实机验证至 `2.38.0`）。

### 1. 全新安装主主题套件（零 `.asar` 修改）

```bash
git clone https://github.com/Kiasma1/antigravity-ui-ux-theme.git
cd antigravity-ui-ux-theme
node install.mjs install
node install.mjs verify
```

### 2. 已安装上游 `chuanban-antigravity-theme-patch` 的用户

传入 `--sync-user` 会先自动备份你原有的 `user/` 到 `~/.gemini/antigravity/theme-patch/backups/`，再同步全套视觉、铃铛未读、支线联动与常亮限额增强：

```bash
git clone https://github.com/Kiasma1/antigravity-ui-ux-theme.git
cd antigravity-ui-ux-theme
node install.mjs install --sync-user
node install.mjs verify
```

### 3. 按需加装配套插件 / 可选扩展

```bash
# 可选 A：安装对话消息书签插件（零 ASAR，原生 Sidecar 插件）
node plugins/agy-bookmarks/scripts/install.mjs

# 可选 B：构建并部署 Add Model 中文兼容补丁（会修补 app.asar，需先退出 Antigravity）
node addons/antigravity-add-model-zh/apply-zh-patch.mjs
```

### 4. 日常维护与排障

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

## 仓库目录架构

```text
antigravity-ui-ux-theme/
├── install.mjs                        # 生命周期 CLI（v6.3.4：install / verify / doctor / rollback / uninstall）
├── core/                              # 注入内核（v6.3.4 + Windows 前台本地预览修复 + 同步 manifest.json）
├── user/                              # 无损改装层（独立围栏，2.5s 自动热重载）
│   ├── config.json                    # 预设、汉化与模块开关
│   ├── custom.css                     # 侧边栏增强 + 方案 A + 支线联动 + 铃铛角标 + 常亮限额三档色
│   ├── custom.js                      # 铃铛未读置顶与一键已读 + native 桥接 + 支线三态订阅器
│   └── i18n.override.json             # 个人汉化词条覆盖入口
├── plugins/                           # 官方原生插件包（零 ASAR）
│   ├── chuanban-antigravity-themes/   # 8 套主题预设（v6.3.4）
│   ├── chuanban-token-analytics/      # Token 统计右侧栏 Sidecar（v6.3.4）
│   └── agy-bookmarks/                 # 对话消息书签插件（v0.2.0，LNPANDY/agy-bookmarks）
├── addons/                            # 可选高级扩展（独立隔离）
│   └── antigravity-add-model-zh/      # vahapogut/antigravity-add-model 中文汉化兼容 .patch 与构建脚本
├── assets/                            # README 2x 高清预览图（共 6 张）
├── SKILL.md                           # AI Agent 部署与二次改装契约
├── CHANGELOG.md                       # 上游演进记录
├── README.upstream.md                 # 上游原版完整文档
└── LICENSE                            # MIT 开源协议
```

- **微调配色 / 动效**：所有方案 A 与限额常亮变量集中在 [`user/custom.css`](./user/custom.css) 的 `__AG_USER_STATUS_VISIBILITY__` 与 `__AG_USER_QUOTA_VIVID__` 围栏中，保存后守护进程 **2.5 秒内自动热重载**，无需重启 Antigravity。
- **零冲突围栏**：个人扩展均位于独立围栏并声明 `data-ag-plugin-ui="1"` 与 `data-ag-no-i18n="1"`，不干扰上游汉化与主线程流式渲染。

---

## 开源协议

本仓库主体代码遵循 [MIT License](./LICENSE) 开源；[`addons/antigravity-add-model-zh/`](./addons/antigravity-add-model-zh/) 对应的上游项目 [vahapogut/antigravity-add-model](https://github.com/vahapogut/antigravity-add-model) 遵循 Apache-2.0 License，[`plugins/agy-bookmarks/`](./plugins/agy-bookmarks/) 遵循其目录内附带的 MIT License。
