# 自动起中文标题 (`auto-zh-title`)

Antigravity 全对话自动起简体中文标题工具：通过非阻塞 `Stop` Hook（`<50ms`）在后台读取完整多轮对话上下文，自动把英文标题改写为 8–22 字精准简体中文标题，并支持三处存储无损同步与一键回滚。

## 工作机制

1. **实时兜底（`--hook-stop`）**：每轮对话结束由 `~/.gemini/config/hooks.json` 触发，立即派生后台进程读取 `conversation_summaries.db` 全文（跳过已有中文或已归档/子会话），生成标题后原子写入 `annotations/<cid>.pbtxt` 并排队至 `pending_zh_titles.json`。
2. **双引擎策略**：
   - 优先使用环境变量 `DEEPSEEK_API_KEY`（`deepseek-chat`，通读多轮问答与结论生成准确标题）；
   - 未配置密钥或请求失败时，自动降级到 `deep_translator`（`GoogleTranslator`，仅翻译原英文标题，可选安装 `pip install deep-translator`）。
3. **启动前离线三库同步（`--sync-pending`）**：在 Antigravity 尚未启动前运行一次，可将排队标题与漏网英文标题无损同步至 `annotations/*.pbtxt`、`conversation_summaries.db`（含 FTS 索引与 `raw_summary` Protobuf）和 `agyhub_summaries_proto.pb`。

## 安装与使用

```bash
# 通过仓库一键安装脚本启用 Stop Hook（会自动填入本机 Python 与脚本绝对路径）
node install.mjs --with-auto-zh-title

# 配置 DeepSeek API Key（可选，强烈推荐以获得全上下文概括能力）
# Windows PowerShell（永久用户环境变量）:
[Environment]::SetEnvironmentVariable("DEEPSEEK_API_KEY", "sk-your-key", "User")
# macOS / Linux:
export DEEPSEEK_API_KEY="sk-your-key"
```

### 常用 CLI 命令

```bash
# 仅试跑一条会话的中文标题生成（只读不写入）
python ~/.gemini/antigravity/scripts/title_zh_tool.py --dry-translate <conversation_id>

# 启动 Antigravity 前执行一次离线三库同步（可加进你的启动脚本）
python ~/.gemini/antigravity/scripts/title_zh_tool.py --sync-pending

# 手动修改单条标题（要求先完全退出 Antigravity，自动生成带 restore.py 的完整快照备份）
python ~/.gemini/antigravity/scripts/title_zh_tool.py --offline --single <conversation_id> "新的中文标题"

# 无损 Protobuf 编解码自检
python ~/.gemini/antigravity/scripts/title_zh_tool.py --self-check
```
