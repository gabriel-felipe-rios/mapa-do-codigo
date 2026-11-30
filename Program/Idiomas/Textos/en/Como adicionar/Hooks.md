A **command that runs by itself when something happens** in the assistant — before or after using a tool, when the answer finishes, when the session opens. Each hook is a **folder** with a `hook.json` (when it runs and what it runs) and the scripts it calls. When turned on in a project, the program translates the `hook.json` into the format of that project's assistant and **adds** the entry, without deleting what is already there:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (project hooks only apply with the project marked as **trusted** in Codex)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — has no hook file: it uses a JavaScript plugin in `.opencode/plugins/`, so turning it on there stays disabled

**It does not depend on the program:** Mapa do código installs no hook — it works entirely through the MCP. This category is just your library.
