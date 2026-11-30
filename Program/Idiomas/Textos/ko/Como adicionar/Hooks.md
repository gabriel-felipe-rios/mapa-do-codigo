어시스턴트에서 **무언가 일어날 때 저절로 실행되는 명령** — 도구 사용 전후, 응답이 끝날 때, 세션이 열릴 때. 각 훅은 `hook.json`(언제 실행하고 무엇을 실행하는지)과 그것이 호출하는 스크립트가 든 **폴더**입니다. 프로젝트에서 켜면 프로그램은 `hook.json`을 그 프로젝트 어시스턴트의 형식으로 번역하고, 있는 것을 지우지 않고 항목을 **추가**합니다:

- **Claude Code** — `.claude/settings.json`
- **Cursor** — `.cursor/hooks.json`
- **Codex** — `.codex/config.toml` (프로젝트의 훅은 Codex에서 프로젝트가 **신뢰됨**으로 표시되어 있을 때만 적용)
- **Gemini CLI** — `.gemini/settings.json`
- **OpenCode** — 훅 파일이 없습니다: `.opencode/plugins/`의 JavaScript 플러그인을 쓰므로, 거기서는 켜기가 꺼진 채로 남습니다

**프로그램에 의존하지 않음:** Mapa do código는 훅을 하나도 설치하지 않습니다 — 모든 것이 MCP로 동작합니다. 이 카테고리는 당신의 라이브러리일 뿐입니다.
