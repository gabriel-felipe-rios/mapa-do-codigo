在助手中**发生某事时自动运行的命令** — 使用工具之前或之后、回答结束时、会话打开时。每个钩子是一个**文件夹**，里面有一个 `hook.json`（何时运行、运行什么）以及它调用的脚本。在项目中开启时，程序把 `hook.json` 转换成该项目助手的格式，并**追加**条目，不删除已有内容:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml`（项目的钩子只有在 Codex 中把项目标记为**受信任**时才生效）
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — 没有钩子文件: 它使用 `.opencode/plugins/` 中的 JavaScript 插件，所以在那里开启功能保持关闭

**不依赖程序:** Mapa do código 不安装任何钩子 — 它完全通过 MCP 工作。这个类别只是你的库。
