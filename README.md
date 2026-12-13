# Antigravity Zero-Theme UX Companion (`v7.1.0`)

> **100% 保留 Antigravity 原生外观** · 基于 **[WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools)** + 自研原生 Sidecar 伴生插件 **`agy-powertools-mods-sidebar-companion` (`v1.4.0`)** + 社区完整运行时汉化 + 默认联动安装 **[vahapogut/antigravity-add-model](https://github.com/vahapogut/antigravity-add-model)**（自动附带中文设置页兼容补丁；如需零改 `app.asar` 传 `--no-add-model`）。

![配额双环卡片、新会话默认模型选择器与模式胶囊预览](assets/preview-v7-hero-quota-default.png)

> 如需旧版主题美化补丁（Morandi / Onyx / Claude Warm 主题架构），已完整归档至 Git Tag [`v6.3.4-legacy`](https://github.com/Kiasma1/antigravity-ui-ux-theme/tree/v6.3.4-legacy)。

---

## 核心特性一览

| 模块 | 能力亮点 | 实现方式 |
| :--- | :--- | :--- |
| **社区完整运行时汉化** | 注入 `6,424` 条词典 + `118` 核心前缀词组，动态翻译宿主界面；Powertools 关闭宿主汉化（`localizeHostUi: false`）仅保留自有面板中文，支持 `1` 条命令同步上游最新词库 | Sidecar CDP 运行时注入（零改 `app.asar`） |
| **配额双环 + 默认模型选择器** | 左下角「设置」上方展示当前模型池的「周限额 + 5h 限额」双环（`>25%` 翠绿 / `11–25%` 琥珀 / `≤10%` 绯红 / 周满自动置灰 `--`）；悬停弹出「模型额度与默认」面板，按 **6 个模型家族（20 项）** 分组一键切换新会话默认模型，原生落盘 `antigravity_state.pbtxt` 且不影响当前会话 | Redux `modelQuotaApi` + `modelSelection/modelPicked` + `better-ui` 同心圆角精修 |
| **实时 SQLite 模式胶囊** | 左下角与「设置」同行光学对齐展示 `Ponytail`（含 `·U` / `·L` 档位）与 `ADHD` 胶囊；点击 `Ponytail` 循环填入档位，`ADHD` 支持**已有草稿末尾追加**与 `stop adhd mode ↔ /i-have-adhd` **原地双向切换**（不覆盖前置草稿与多段落） | `node:sqlite` 只读会话库 + `StaticRange` 尾部替换 |
| **方案 A「信号灯塔」三态视觉** | 进行中：翡翠青四点顺时针追逐 + 柔光扫描；待处理：暖橙 3px 左侧竖条 + 雷达波 + 加粗标题；未读：静态钴蓝大圆点 + 柔光晕（无常驻动画，窗口隐藏自动暂停零 GPU 开销） | 零主题覆盖状态 CSS（明/暗双主题适配） |
| **侧栏铃铛「未读收件箱」** | 侧栏标题一键切换收件箱视图：`进行中 → 全库未读置顶（手动标未读优先）→ 近 15 条已读`，悬停一键 `✓` 标为已读，清爽无角标计数器 | 基于 `wysxxx/antigravity-sidebar-enhance` 改造 |
| **支线提问三处零轮询联动** | 右侧支线标签页、右上角侧栏开关徽点、左侧父对话行「支线」胶囊三处实时同步 `进行中 / 待处理 / 未读` 状态 | 事件驱动订阅 `TrajectoriesContext` + `sidePanelV2` |
| **自动起中文标题（Stop Hook）** | 每轮对话结束 `<50ms` 非阻塞触发后台读取完整多轮上下文，优先用 `DEEPSEEK_API_KEY`（无密钥降级 `deep_translator`）生成 8–22 字简体中文标题，原子写入 `annotations/*.pbtxt` 并支持启动前三库无损同步与回滚 | `addons/auto-zh-title/title_zh_tool.py` + `hooks.json` |
| **自定义模型桌面补丁联动** | `node install.mjs` 默认拉取/更新上游 `vahapogut/antigravity-add-model`，自动打上中文「设置 → 模型配额与用量」兼容补丁后编译并预检；退出客户端时自动部署，运行中则安全停在构建完成并生成一键落盘命令（传 `--no-add-model` 可跳过） | `addons/add-model/patch-zh-ui.mjs` + 上游 `scripts/deploy.mjs` |
| **全局规则模板（GEMINI & AGENTS）** | 收录脱敏版全局 `GEMINI.md`（CodeGraph / codebase-memory-mcp 检索优先级、全中文标题与输出、Windows 隔离桌面防误启 GUI 红线、12 条协作规范）与全局 `AGENTS.md`（工程极简原则、ADHD 行动导向输出、`ponytail` 默认启用） | `rules/GEMINI.md` + `rules/AGENTS.md` |

---

## 视觉预览

### 1. 零主题原生三层架构与社区完整汉化

![v7 零主题架构与社区汉化概览](assets/preview-v7-stack-i18n.png)

### 2. 方案 A「信号灯塔（Precision Telemetry）」三态高可见度对比

![方案 A 信号灯塔三态对比](assets/preview-before-after-plan-a.png)

### 3. 侧栏铃铛「未读收件箱」（全库未读置顶 · 手动未读优先 · 悬停一键 ✓ · 无角标）

![侧栏铃铛未读收件箱预览](assets/preview-bell-unread-inbox.png)

### 4. 右侧「支线提问（Side Question）」三处零轮询联动

![支线提问三处联动预览](assets/preview-side-question-3surface.png)

---

## 上游项目与配套生态（致谢）

本仓库仅打包自研伴生插件与脱敏推荐预设，不搬运第三方插件源码。以下列出全部上游依赖与本机实测推荐搭配的开源仓库：

| 项目 | 上游 GitHub 链接 | 角色 / 说明 |
| :--- | :--- | :--- |
| **Agy Powertools** | https://github.com/WhiteBr1ck/agy-powertools | 核心增强底座（推荐配合本仓 `presets/agy-powertools-settings.json` 零主题预设：`customCssEnabled: false`、`localizeHostUi: false`） |
| **Antigravity Add Model** | https://github.com/vahapogut/antigravity-add-model | 自定义第三方模型 / 本地网关桌面补丁（`install.mjs` 默认联动拉取、打中文设置页兼容补丁并部署；上游原仓不搬运源码） |
| **Antigravity 中文汉化** | https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization | 运行时社区完整汉化词典上游（当前内置 `v2.39.0 @ 57753a1`，共 `6,424` 词条 + `118` 核心词） |
| **Antigravity Sidebar Enhance** | https://github.com/wysxxx/antigravity-sidebar-enhance | 侧栏铃铛视图与折叠项目文件夹状态角标上游基础（MIT） |
| **Ponytail** | https://github.com/DietrichGebert/ponytail | 极简高级工程师规则插件（与左下角 `Ponytail·U/L` 胶囊实时 SQLite 联动） |
| **i-have-adhd** | https://github.com/ayghri/i-have-adhd | ADHD 行动导向输出规则插件（与左下角 `ADHD` 胶囊实时联动，支持末尾追加与双向切换） |
| **Agy Bookmarks** | https://github.com/LNPANDY/agy-bookmarks | 推荐配套：会话内消息书签、颜色标签与跨会话检索 |
| **Split Workbench** | https://github.com/RZRZ-Q/antigravity-split-workbench | 推荐配套：右侧自动分屏文件、网页预览与工作台 |
| **本仓旧版主题归档** | https://github.com/Kiasma1/antigravity-ui-ux-theme/tree/v6.3.4-legacy | 历史 `v6.3.4` 主题补丁归档（基于 `chuanban-antigravity-theme-patch`） |

---

## 仓库目录结构

```text
antigravity-ui-ux-theme/
├── install.mjs                                        # 跨平台一键安装 / 同步 / 卸载脚本
├── presets/
│   └── agy-powertools-settings.json                   # 脱敏 Agy Powertools 零主题推荐预设
├── addons/
│   ├── add-model/                                     # vahapogut/antigravity-add-model 中文设置页兼容补丁与单测
│   │   ├── patch-zh-ui.mjs                            # 仅修补中文「设置」弹窗与「模型配额与用量」标题选择器（幂等+漂移即报错）
│   │   └── patch-zh-ui.test.mjs                       # node:test 单元测试
│   └── auto-zh-title/                                 # 自动起中文标题 Stop Hook 工具（Python 跨平台脱敏版）
│       ├── title_zh_tool.py                           # 全对话上下文中文标题生成 + 三处存储无损 Protobuf 同步 + 备份回滚
│       ├── hooks.template.json                        # ~/.gemini/config/hooks.json 配置模板
│       └── README.md                                  # 环境变量、降级策略与 CLI 用法说明
├── rules/
│   ├── GEMINI.md                                      # 脱敏全局 ~/.gemini/GEMINI.md（语言偏好、隔离桌面红线、12 条协作规范）
│   └── AGENTS.md                                      # 脱敏全局 ~/AGENTS.md（工程极简原则、i-have-adhd、ponytail 常驻配置）
├── plugins/
│   └── agy-powertools-mods-sidebar-companion/         # 自研原生 Sidecar 伴生插件 (v1.4.0)
│       ├── plugin.json
│       ├── sidecars/companion/                        # CDP Sidecar 守护进程（支持 2s 文件热重载与失败重试）
│       ├── lib/
│       │   ├── client-bundle.js                       # 运行时主包（灯塔 + 支线 + 铃铛 + 胶囊 + 配额与默认模型）
│       │   ├── quota-widget.js                        # 独立可维护配额与默认模型模块源码
│       │   ├── session-modes.mjs                      # 只读 SQLite Ponytail / ADHD 状态读取器
│       │   ├── community-zh-i18n.js                   # 内置社区完整中文运行时词库
│       │   └── community-zh-i18n.meta.json            # 上游版本与 commit 溯源记录
│       └── scripts/
│           └── sync-community-i18n.mjs                # 1 命令拉取最新社区汉化词库 CLI
└── assets/                                            # 5 张 2x 高清无隐私预览图
```

---

## 快速安装

### 前置条件

1. 安装官方原版 **Google Antigravity**（若需连装 `antigravity-add-model` 桌面补丁，运行安装前建议先完全退出 Antigravity）
2. 安装 **Node.js `>= 22.12`**（`antigravity-add-model` 上游最低要求；如使用 `--no-add-model` 仅装伴生插件则 `>= 20` 即可）
3. 安装 **Git**（用于默认拉取/更新上游 `vahapogut/antigravity-add-model`）
4. 按需先安装核心上游 **[WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools)**（以及可选的 `ponytail`、`i-have-adhd`、`agy-bookmarks`、`split-workbench`）

### 一键安装伴生插件 + 应用零主题预设 + 联动安装自定义模型补丁

```bash
git clone https://github.com/Kiasma1/antigravity-ui-ux-theme.git
cd antigravity-ui-ux-theme

# 先干跑预览将要执行的操作（不写磁盘）
node install.mjs --dry-run

# 正式安装（安装/启用伴生插件 + 应用 Powertools 预设 + 联动拉取/修补/部署 antigravity-add-model）
node install.mjs
```

### 常用参数

| 命令 | 作用 |
| :--- | :--- |
| `node install.mjs` | 安装/更新伴生插件、应用零主题 Powertools 预设，并联动安装 `antigravity-add-model`（含中文设置页兼容补丁） |
| `node install.mjs --no-add-model` | 跳过 `antigravity-add-model`，保持 100% 零改 `app.asar` |
| `node install.mjs --with-auto-zh-title` | 额外安装 `title_zh_tool.py` 并自动在 `~/.gemini/config/hooks.json` 注册 `auto-zh-title` Stop 钩子 |
| `node install.mjs --with-global-rules` | 额外安装脱敏版 `rules/GEMINI.md`（至 `~/.gemini/GEMINI.md`）与 `rules/AGENTS.md`（至 `~/AGENTS.md`，原有文件自动备份 `.bak`） |
| `node install.mjs --all` | 一次安装伴生插件 + 零主题预设 + `antigravity-add-model` + 自动中文标题钩子 + 全局规则模板 |
| `node install.mjs --no-powertools-preset` | 保留你现有的 Agy Powertools 设置不变 |
| `node install.mjs --sync-i18n` | 安装后顺带从 `Antigravity-Chinese-Localization` 拉取最新词库并重建 `community-zh-i18n.js` |
| `node install.mjs --uninstall` | 卸载伴生插件并还原/移除 `antigravity-add-model`（加 `--no-add-model` 可仅卸伴生插件；加 `--with-auto-zh-title` 可一并移除钩子） |

> 若执行 `node install.mjs` 时 Antigravity 仍在运行，脚本不会强杀宿主进程：会先完成伴生插件安装、`antigravity-add-model` 克隆、中文补丁与编译预检，并输出退出 Antigravity 后执行的落盘命令（Windows 下同时生成可双击的 `apply-add-model.cmd`）。安装完成后手动重启 Antigravity 即可生效；后续修改 `lib/client-bundle.js` 仍会在 **2 秒内热重载**。

### 单独更新社区汉化词库

```bash
node ~/.gemini/config/plugins/agy-powertools-mods-sidebar-companion/scripts/sync-community-i18n.mjs
```

---

## 隐私与安全声明

- `presets/agy-powertools-settings.json`、`addons/auto-zh-title/title_zh_tool.py` 与 `rules/GEMINI.md` / `rules/AGENTS.md` 均已彻底脱敏，不含任何个人 API Key、Provider ID、本机用户名路径、个人业务工作区指针、代理地址、WebDAV 凭据或账号信息。
- `auto-zh-title` 仅从用户环境变量读取 `DEEPSEEK_API_KEY`（未配置时自动降级 `deep_translator`），不硬编码密钥。
- 本插件仅通过本地回环（`127.0.0.1`）连接 Antigravity 原生 CDP 端口，且只以只读方式读取本地会话 SQLite 状态与 Redux 缓存，不向任何第三方服务器上传数据。
- `antigravity-add-model` 源码在安装时直接从上游官方仓库拉取至 `~/.gemini/antigravity/addons/antigravity-add-model`，本仓仅对其 `src/customPreload.ts` 增补 2 处中文设置页选择器（不搬运上游二进制或代码），卸载时可通过 `--restore` 无损还原 `app.asar`。
- 所有预览图均使用脱敏示例数据渲染，不包含真实会话记录。

## License

[MIT](LICENSE)
