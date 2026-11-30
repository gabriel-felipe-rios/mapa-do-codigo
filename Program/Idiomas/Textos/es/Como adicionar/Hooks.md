Un **comando que se ejecuta solo cuando algo ocurre** en el asistente — antes o después de usar una herramienta, al terminar la respuesta, al abrir la sesión. Cada hook es una **carpeta** con un `hook.json` (cuándo se ejecuta y qué ejecuta) y los scripts que llama. Al activarlo en un proyecto, el programa traduce el `hook.json` al formato del asistente de ese proyecto y **añade** la entrada, sin borrar lo que ya está allí:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (los hooks del proyecto solo valen con el proyecto marcado como **de confianza** en Codex)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — no tiene archivo de hook: usa un plugin en JavaScript en `.opencode/plugins/`, y por eso activarlo allí queda desactivado

**No depende del programa:** Mapa do código no instala ningún hook — funciona entero por el MCP. Esta categoría es solo su biblioteca.
