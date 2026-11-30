Ein **Befehl, der von selbst läuft, wenn etwas passiert** im Assistenten — vor oder nach der Nutzung eines Werkzeugs, am Ende der Antwort, beim Öffnen der Sitzung. Jeder Hook ist ein **Ordner** mit einer `hook.json` (wann er läuft und was er ausführt) und den Skripten, die er aufruft. Beim Einschalten in einem Projekt übersetzt das Programm die `hook.json` in das Format des Assistenten dieses Projekts und **fügt** den Eintrag **hinzu**, ohne Vorhandenes zu löschen:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (die Hooks des Projekts gelten nur, wenn das Projekt in Codex als **vertrauenswürdig** markiert ist)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — hat keine Hook-Datei: es nutzt ein JavaScript-Plugin in `.opencode/plugins/`, deshalb bleibt das Einschalten dort deaktiviert

**Hängt nicht vom Programm ab:** Mapa do código installiert keinen Hook — es funktioniert vollständig über den MCP. Diese Kategorie ist nur Ihre Bibliothek.
