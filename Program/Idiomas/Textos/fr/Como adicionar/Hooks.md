Une **commande qui s'exécute toute seule quand quelque chose arrive** dans l'assistant — avant ou après l'utilisation d'un outil, à la fin de la réponse, à l'ouverture de la session. Chaque hook est un **dossier** avec un `hook.json` (quand il s'exécute et ce qu'il exécute) et les scripts qu'il appelle. À l'activation dans un projet, le programme traduit le `hook.json` au format de l'assistant de ce projet et **ajoute** l'entrée, sans effacer ce qui s'y trouve déjà :

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (les hooks du projet ne valent qu'avec le projet marqué comme **fiable** dans Codex)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — n'a pas de fichier de hook : il utilise un plugin JavaScript dans `.opencode/plugins/`, c'est pourquoi l'activation y reste désactivée

**Ne dépend pas du programme :** Mapa do código n'installe aucun hook — il fonctionne entièrement par le MCP. Cette catégorie est seulement votre bibliothèque.
