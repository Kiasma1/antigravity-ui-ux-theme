<div align="center">

<img src="assets/logo.svg" width="88" height="88" alt="Agy Bookmarks Logo" />

# Agy Bookmarks

**专为 Google Antigravity 2.0 打造的会话内消息书签与跨会话精准跳转插件**

[简体中文](README.md) | [English](README_EN.md)

`MIT License` | `Node >= 22.13` | `Antigravity 2.0` | `Zero Dependencies`

</div>

<p align="center">
  <img src="docs/images/hero-preview.png" alt="Agy Bookmarks 界面预览" width="100%" />
</p>

---

## 为什么需要 Agy Bookmarks？

在长对话、复杂调试或多轮架构讨论中，关键结论、报错分析与设计决策很快就会被上百条消息淹没；一旦执行 `/compact` 或开启新会话，想找回某一句精准回答更是费时费力。

**Agy Bookmarks** 让你像在代码编辑器里打书签一样，随手收藏任意一条用户提问或 AI 回答，随时检索、一键跳回原位置，或直接引用到新对话中。

## 核心特性

1. **多入口一键收藏（消息 / 侧边栏文档 / 产物卡片 / 划词片段）**：
   - 任意用户提问或 AI 回答旁一键标星；
   - **侧边栏打开的 Artifact / 文档**、对话流中的**产物卡片（`artifact-card`）**与概览中的**产物列表（`artifact-row`）**均支持一键收藏（三处自动按 URI 同步星标），点击书签直接调原生接口在右侧栏重新打开并回到原滚动位置；
   - **划词收藏**：在对话消息或侧边栏文档中拖选任意文字即浮出「收藏选中」轻胶囊，点击书签跳回并高亮该片段。
2. **自定义标题、备注与 5 色标签**：支持为每条书签编辑标题、补充个人备注，并用 **琥珀 / 蓝 / 绿 / 紫 / 玫红** 5 色标签分类筛选。
3. **精准步号定位 + 抗历史加载漂移锁**：自动提取 Antigravity 真实 `stepIndex` 与 `turnIndex`，目标不在当前视口时自动触发历史分片加载，并启用最长 **2.8 秒抗漂移滚动稳定锁**（彻底抵御 Antigravity 加载长历史时的视口乱跳；一旦触碰滚轮或方向键即刻释放让权），命中后触发柔和脉冲高亮。
4. **悬浮抽屉 + 官方右侧栏双向实时同步**：在主画布随时按快捷键（`Alt+B` / `Cmd+Shift+B`）呼出悬浮书签抽屉，同时与官方右侧 Aux Pane 的 **Bookmarks** 面板双向实时同步。
5. **一键引用到输入框 & 导出 Markdown / JSON**：支持把收藏的片段直接插入当前输入框，或导出为 Markdown / JSON 备份；即使 `/compact` 压缩历史或开启全新会话，重要结论依然随时可召回。
6. **极致轻量与完全隔离**：零第三方依赖、零混淆导出依赖、绝不修改 Antigravity 客户端安装包；全部标识与资源均独立命名空间隔离，与 `agy-powertools` 100% 和平共存。

---

## 安装方式

### 方式一：直接发给 Antigravity 自动安装（推荐）

将下面这段指令直接发送给 Antigravity，即可自动拉取仓库并完成本地安装：

```text
请帮我安装 Agy Bookmarks 插件：克隆 https://github.com/LNPANDY/agy-bookmarks 到临时目录并运行安装脚本（macOS/Linux 用 sh ./install.sh，Windows 用 powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1），安装完成后告诉我结果。
```

### 方式二：手动克隆并运行安装脚本

#### macOS / Linux / WSL

```bash
git clone https://github.com/LNPANDY/agy-bookmarks.git
cd agy-bookmarks
sh ./install.sh
```

#### Windows（PowerShell）

```powershell
git clone https://github.com/LNPANDY/agy-bookmarks.git
cd agy-bookmarks
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

> **说明**：
> - 安装脚本会优先使用本机 `node >= 22.13`，若未安装则自动回退至 Antigravity 内置的 `agy-node`。
> - 安装过程采用同级临时目录原子替换，**不会强制关闭 Antigravity**；重开 Antigravity 或在插件设置中刷新即可在右侧栏看到 **Bookmarks**。
> - 覆盖更新会 **100% 保留您已有的书签和设置**。

---

## 调试端口说明

Agy Bookmarks 通过本地调试通道向对话画布注入消息收藏按钮与悬浮抽屉：

- **已安装 `agy-powertools`**：无需任何额外配置，Agy Bookmarks 会自动发现并共享现有的调试端口，开箱即用。
- **未安装 `agy-powertools`（独立使用）**：请在启动 Antigravity 时附加 `--remote-debugging-port=0` 参数：

| 平台 | 启动命令 |
| --- | --- |
| **macOS** | `open -a "Antigravity" --args --remote-debugging-port=0` |
| **Linux** | `antigravity --remote-debugging-port=0` |
| **Windows** | `Antigravity.exe --remote-debugging-port=0` |

---

## 快捷键

| 操作 | macOS | Windows / Linux |
| --- | --- | --- |
| 打开 / 收起主画布悬浮书签抽屉 | `Cmd + Shift + B` / `Option + B` | `Alt + B` |
| 在抽屉内快速聚焦搜索框 | `/` 或直接输入 | `/` 或直接输入 |
| 关闭悬浮抽屉 / 取消编辑 | `Esc` | `Esc` |

---

## 数据存储与目录结构

所有插件代码与书签数据严格分离存储：

- **插件安装目录**：`~/.gemini/config/plugins/agy-bookmarks/`
- **书签与设置数据目录**：`~/.gemini/antigravity/plugin_data/agy-bookmarks/`

覆盖升级插件时只更新插件目录，绝不触碰数据目录。

---

## 更新与卸载

### 更新插件

重新拉取最新代码并执行一次 `sh ./install.sh`（Windows 执行 `.\install.ps1`）即可完成原子覆盖更新，原有书签与设置完整保留。

### 卸载插件

默认卸载**仅移除插件本身，完整保留您的书签数据**，防止误删珍贵记录：

```bash
# macOS / Linux / WSL（默认保留书签数据）
sh ./uninstall.sh

# 如需同时彻底清空书签数据
sh ./uninstall.sh --purge-data
```

```powershell
# Windows（默认保留书签数据）
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1

# 如需同时彻底清空书签数据
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1 --purge-data
```

---

## 隐私与安全

- **100% 本地运行**：所有书签、备注与配置仅保存在您本机 `~/.gemini/antigravity/plugin_data/agy-bookmarks/` 目录中。
- **零遥测、零联网上报**：插件不采集任何统计数据，不向任何第三方服务器发送请求。
- **零侵入客户端**：不修改 Antigravity 客户端程序文件，卸载即彻底恢复干净状态。

---

## License

[MIT](LICENSE)
