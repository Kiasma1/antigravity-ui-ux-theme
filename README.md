# Antigravity UI / UX Theme Suite

面向 Google Antigravity 桌面端（`2.34.0+` / `2.38.0+`）的完整 UI/UX 主题与交互增强整合包——基于 [chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) (`v6.3.2-alpha.1`, MIT)，通过纯运行时 CDP 轻量注入 + 官方原生插件协同（**不改 `.asar`、不破系统签名、零第三方 npm 依赖**），开箱即用。

---

## 核心特性与优化清单

### 1. 侧边栏三态「信号灯塔（Precision Telemetry）」视觉体系
覆盖**原生侧边栏、Recent 时间分组视图、折叠项目文件夹角标**三处，使用 Primitive → Semantic → Component 三层 CSS 变量，支持浅色 / 深色双模与窗口隐藏自动暂停动画：

| 状态 | 浅色 / 深色语义色 | 动效与视觉语法 |
| :--- | :--- | :--- |
| **进行中 (`running`)** | `#0D9488` / `#2DD4BF`（翡翠青） | 5px 四点 `0.95s` 顺时针追逐脉冲 + 柔和行内扫光（零硬边条） |
| **提问的 / 待处理 (`pending`)** | `#EA580C` / `#FB923C`（警示橙红） | 全栏唯一暖橙微底 + `3px` 左侧竖条 + `1.6s` 单圈雷达波 + `3s` 轻颤图标 + 标题 `600` 加粗 |
| **未阅读 (`unread`)** | `#2563EB` / `#60A5FA`（饱和钴蓝） | 静态 `8.5px` 实心圆点 + 柔光环 + 标题 `600` 加粗（零循环动效噪音，不与进行中抢视线） |

### 2. 右侧「支线提问（Side Question）」三处联动提示
补齐原生 Antigravity 支线提问图标静态、收起面板不可见的盲区，采用原生 `TrajectoriesContext` 按需事件订阅（零轮询、后台完成自动释放租约、零侵入点击逻辑）：

- **① 右侧支线标签页 (`.agy-aux-tab`)**：运行时隐藏静态 `chat_add_on` 图标，显示翡翠青 4 点追逐 + 标签轻扫光；待处理暖橙底 + 雷达；后台跑完显示静态钴蓝未读点 + 标题加粗。
- **② 右上角面板开关 (`[data-testid="toggle-aux-sidebar"]`)**：面板收起（或展开查看文件/评审/终端等非支线标签）时，右上角显示最高优先级状态圆点与悬浮支线摘要。
- **③ 左侧父对话行「支线」微型胶囊 (`.ag-sq-row-pill`)**：在 Recent 视图与原生列表行右侧独立占位，与主对话状态槽完全共存不打架，悬停/开菜单/重命名时自动淡出避让操作按钮；切回目标支线标签页且窗口聚焦后自动消除未读。

### 3. 侧边栏效率插件与 `native` 预设桥接
- **Recent 时间分组视图**：侧边栏项目头一键切换「进行中 / 今天 / 昨天 / 更早」视图，保留原生级悬停操作栏、右键/更多菜单与折叠文件夹聚合状态角标。
- **`preset="native"` CSS 桥接 (`syncBridge`)**：即使使用官方原生浅/深配色预设，也能正常挂载侧边栏增强、方案 A 三态动效与支线联动样式，切换其它主题预设时自动去重卸载。

### 4. 内核与官方原生插件优化
- **`core/daemon.mjs` Windows 本地预览增强**：新增默认浏览器注册表解析（`resolveWin32DefaultBrowserExeSync`）与轻量本地静态 HTTP 预览服务（`ensureLocalPreviewServerAsync`），修复 Windows 下本地 HTML/资源预览打开体验，已同步刷新 `core/manifest.json` 校验哈希。
- **内置官方插件包 (`plugins/`)**：
  - `chuanban-antigravity-themes`：8 套原生 Plugin Theme 预设（莫兰迪、书卷暖白、素绢浅雾、敦煌古壁、草墨石砚、深海石青、暖纸深色、幽林深色）。
  - `chuanban-token-analytics`：零 CDP 原生右侧栏 Token 统计面板。

---

## 目录结构

```text
antigravity-ui-ux-theme/
├── install.mjs                 # 一键安装 / 验证 / 诊断 / 回滚 / 卸载 CLI
├── core/                       # 内核（daemon.mjs / runtime.js / theme.css / i18n.json / manifest.json）
├── user/                       # 完整 UI/UX 增强层（config.json / custom.css / custom.js / i18n.override.json）
├── plugins/                    # 官方原生插件包（chuanban-antigravity-themes / chuanban-token-analytics）
├── SKILL.md                    # AI Agent 自动化部署与改装说明
├── CHANGELOG.md                # 上游版本演进记录
├── README.upstream.md          # 上游原版完整文档备份
└── LICENSE                     # MIT 开源协议
```

---

## 快速安装

> 环境要求：Node.js `>= 22.0.0`（完整 SQLite 指标需 `>= 22.13`），Google Antigravity `>= 2.34.0`。

### 首次全新安装

```bash
git clone https://github.com/Kiasma1/antigravity-ui-ux-theme.git
cd antigravity-ui-ux-theme
node install.mjs
node install.mjs verify
```

### 已装过上游 `chuanban-antigravity-theme-patch` 的用户（同步本套增强）

`--sync-user` 会先自动把你现有的 `user/` 完整备份至 `~/.gemini/antigravity/theme-patch/backups/`，再同步本套 `user/` 增强层：

```bash
node install.mjs --sync-user
node install.mjs verify
```

### 常用维护命令

```bash
# 健康检查（字体 / CDP / core SHA-256 / 实时注入状态）
node install.mjs doctor

# 安全模式（临时绕过 user/ 层排障）
node install.mjs verify --safe-mode

# 回滚或彻底卸载（还原官方原貌，保留 user/ 配置）
node install.mjs rollback
node install.mjs uninstall
```

---

## 致谢与协议

本仓库基于以下 MIT 开源项目整合与二次增强，感谢原作者的出色工作：
- [Anarcadia/chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)（内核注入、字体/汉化引擎、官方主题与 Token 统计插件，完整原版说明见 [README.upstream.md](./README.upstream.md)）
- `fxzer/agy-kit`（侧边栏 Fiber/Redux 状态模型与 Recent / 文件夹状态思路）
- `ghang/ghang-antigravity-local-ui`（`user/` 层外观开关与插件挂载范式）

本项目遵循 [MIT License](./LICENSE) 开源。
