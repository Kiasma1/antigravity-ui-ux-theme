# Antigravity Add Model · 中文汉化兼容补丁（可选扩展）

> **上游仓库**：[vahapogut/antigravity-add-model](https://github.com/vahapogut/antigravity-add-model)（Apache-2.0 License）  
> **侵入边界提醒**：本扩展属于**可选组件**。不同于主主题包（纯运行时 CDP 注入，零 `.asar` 修改），上游 `antigravity-add-model` 会通过 `scripts/deploy.mjs` 修补 Antigravity 客户端的 `app.asar` 并运行本地模型代理；使用前请先阅读上游仓库的 Terms of Service 与备份说明。

## 为什么需要这个补丁？

开启本主题包的中文汉化后，Antigravity 设置页中的英文标题会被实时译为中文，导致上游 `src/customPreload.ts` 的 DOM 挂载选择器全部失配，**Custom Models / Add model** 区域与模型搜索框无法显示（即使底层本地代理正在正常运行）。

[`zh-i18n-compat.patch`](./zh-i18n-compat.patch) 以仅 21 行精准补丁同时兼容英文原版与中文汉化 DOM 锚点：

| 挂载点 | 原版仅匹配 | 补丁后兼容（中英双语） |
| :--- | :--- | :--- |
| 设置弹窗容器 | `[aria-label="Settings"]` | `Settings` + `系统设置` |
| 模型设置页标题 | `Models & Usage` / `Model Settings` / `MCP Servers` | 新增 `模型与用量` / `模型配置` / `模型设置` / `MCP 服务器` |
| 刷新配额按钮 | `Refresh` / `refresh quota` | 新增 `刷新` / `刷新配额` |
| 模型选择下拉框 | `Model` / `View Usage` | 新增 `模型` / `查看用量`（恢复下拉搜索框） |

## 使用方法

```bash
# 1. 自动克隆上游仓库、打上中文兼容补丁并构建 dist/
node addons/antigravity-add-model-zh/apply-zh-patch.mjs

# 2. 完全退出 Antigravity 桌面客户端后执行部署（Windows / macOS / Linux 通用）
node addons/antigravity-add-model-zh/apply-zh-patch.mjs --skip-build --deploy
```

部署完成后重新打开 Antigravity，进入 **系统设置 → 模型配置**，滚动到底部即可看到 **Custom Models** 与 **Add model**。
