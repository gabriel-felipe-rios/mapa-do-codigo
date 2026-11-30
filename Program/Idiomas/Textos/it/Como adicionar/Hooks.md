Un **comando che gira da solo quando succede qualcosa** nell'assistente — prima o dopo l'uso di uno strumento, alla fine della risposta, all'apertura della sessione. Ogni hook è una **cartella** con un `hook.json` (quando gira e cosa esegue) e gli script che chiama. Attivandolo in un progetto, il programma traduce l'`hook.json` nel formato dell'assistente di quel progetto e **aggiunge** la voce, senza cancellare ciò che c'è già:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (gli hook del progetto valgono solo con il progetto segnato come **attendibile** in Codex)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — non ha un file di hook: usa un plugin JavaScript in `.opencode/plugins/`, e per questo lì l'attivazione resta disattivata

**Non dipende dal programma:** Mapa do código non installa nessun hook — funziona interamente tramite il MCP. Questa categoria è solo la tua libreria.
