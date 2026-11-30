Um **comando que roda sozinho quando algo acontece** no assistente — antes ou depois de usar uma ferramenta, ao terminar a resposta, ao abrir a sessão. Cada hook é uma **pasta** com um `hook.json` (quando roda e o que roda) e os scripts que ele chama. Ao ligar num projeto, o programa traduz o `hook.json` para o formato do assistente daquele projeto e **acrescenta** a entrada, sem apagar o que já está lá:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (os hooks do projeto só valem com o projeto marcado como **confiável** no Codex)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — não tem arquivo de hook: usa plugin em JavaScript em `.opencode/plugins/`, e por isso ligar ali fica desligado

**Não depende do programa:** o Mapa do código não instala nenhum hook — ele funciona inteiro pelo MCP. Esta categoria é só a sua biblioteca.
