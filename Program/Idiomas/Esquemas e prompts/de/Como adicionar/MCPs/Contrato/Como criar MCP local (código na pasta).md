# So legen Sie einen lokalen MCP an (Code im Ordner)

> **Diese Datei ist der Vertrag des Typs `local`** — der MCP, dessen Server im
> eigenen Ordner des Elements liegt und mitgeht, wenn Sie ihn in einem Projekt
> einschalten.
>
> Die anderen beiden Typen haben eine eigene Datei, neben dieser:
> **Como criar MCP local (roda um comando).md** — der Ordner hat nur das
> Manifest, und der Server wird beim Start von `npx`/`docker` heruntergeladen;
> **Como criar MCP remoto (só endereço).md** — es gibt gar keinen lokalen Code.
>
> Es gibt keine Sandbox: ein eingeschalteter MCP läuft mit Ihren Rechten und kann
> alles, was Sie können. Die Absicherung ist diese Seite.

## Die zwei Dinge, die alles ändern und für die anderen Kategorien nicht gelten

> ### 1 · Einschalten **kopiert**, Ausschalten **löscht**
>
> Skills, Befehle und Agenten werden auch kopiert; aber die Kopie einer
> **Regel** oder einer **Basisanweisung** bleibt für immer im Projekt, weil Sie
> sie bearbeiten. Die Kopie eines MCP **bleibt nicht**: Ausschalten entfernt den
> Verweis **und löscht den kopierten Ordner**. Es ist die einzige Kategorie so.
>
> Die Bremse: ist die Kopie **anders** als die Vorlage der Bibliothek, fragt das
> Programm vor dem Löschen. Wenn Sie einen MCP bearbeiten wollen, bearbeiten Sie
> die **Vorlage** in `User data/MCPs/` und schalten ihn wieder ein.

> ### 2 · Der Konfigurationsbildschirm ist **optional**
>
> Eine `mcp.json` mit den vier Pflichtfeldern und sonst nichts ist ein
> vollständiger MCP. Er schaltet ein, schaltet aus und funktioniert. Der Block
> `configuracao` existiert für den, der ihn braucht — die meisten MCPs aus dem
> Internet brauchen ihn nicht.

---

## Inhalt

| Teil | Was er enthält |
|---|---|
| [1 · Was ein lokaler MCP ist](#1--was-ein-lokaler-mcp-ist) | und wann ein anderer Typ richtig ist |
| [2 · Der Ordner](#2--der-ordner) | was darin sein muss |
| [3 · Das Manifest](#3--das-manifest-mcpjson) | Feld für Feld |
| [4 · `${PASTA}`](#4--pasta-und-warum-ein-rechnerpfad-bricht) | und warum ein Rechnerpfad bricht |
| [5 · Passwörter](#5--passwörter-gehören-nie-in-die-vorlage) | nie in die Vorlage |
| [6 · Der Schlüssel](#6--der-schlüssel-der-name-kleingeschrieben-mit-bindestrich) | der Name kleingeschrieben, mit Bindestrich |
| [7 · Der Konfigurationsblock](#7--der-konfigurationsblock-optional) | optional |
| [8 · Werkzeuge anhaken](#8--werkzeuge-anhaken-die-falle-nr-1-dieser-kategorie) | die Falle Nr. 1 |
| [9 · Der Server](#9--der-server-selbst) | was er tun muss |
| [10 · Symptome und Ursachen](#10--wenn-es-nicht-funktioniert-symptom--ursache) | wenn es nicht funktioniert |
| [11 · Bevor es fertig ist](#11--bevor-es-fertig-ist) | die Prüfliste |

---

## 1 · Was ein lokaler MCP ist

Ein MCP-Server, dessen **Code im Ordner des Elements liegt**. Beim Einschalten
wird der ganze Ordner ins Projekt kopiert, und der registrierte Verweis zeigt
auf diese Kopie.

Das fertige Beispiel ist **Outros projetos**, in `User data/MCPs/Outros projetos/`:
reines Python, ohne SDK, ohne Abhängigkeit außer der Standardbibliothek.

### Wann ein anderer Typ richtig ist

| Wenn… | Der Typ ist |
|---|---|
| der Code des Servers in Ihrem Ordner liegt | **`local`** — diese Datei |
| der Ordner nur das Manifest hat und der Server von `npx`/`uvx`/`docker` kommt | `comando` |
| es keinen lokalen Code gibt: Sie sprechen mit einer HTTP-Adresse | `remoto` |

⚠️ **Der Unterschied zwischen `local` und `comando` ist, wer den Code hat, und er
existiert nur zum PRÜFEN.** In der Registrierung werden beide genau dasselbe.
`local` zu deklarieren lässt das Programm prüfen, dass die angegebene Datei im
Ordner existiert; `comando` lässt es prüfen, dass die ausführbare Datei im PATH
existiert. Das eine gegen das andere zu tauschen bricht heute nichts — es
tauscht nur, welchen Fehler Sie bekommen, wenn etwas fehlt.

---

## 2 · Der Ordner

Ein Ordner in `User data/MCPs/` **ist ein MCP, wenn er `mcp.json` im
Stammverzeichnis hat**. Ohne diese Datei erscheint er in der Liste, verweigert
aber das Einschalten und sagt das.

Es ist dieselbe Regel wie die `extensao.json` der Erweiterungen und die
`plugin.json` der Plugins — keine dritte Erfindung.

```
User data/MCPs/{Name Ihres MCP}/
├── mcp.json          ← Pflicht, im Stammverzeichnis
├── Descrição.md      ← was die Bibliothek auf der Karte zeigt
└── servidor.py       ← und was Ihr Server sonst braucht
```

Der Ordnername ist der Name des Elements, und er geht **vollständig** ans Ziel:
`Outros projetos` bleibt `Outros projetos` im Projekt, mit Leerzeichen und
Großbuchstaben. (Skills und Befehle werden zu Slugs, weil der Assistent sie am
Ordnernamen erkennt; ein MCP wird nicht erkannt — der Verweis speichert den
Pfad.)

⚠️ **`__pycache__`, `.git`, `node_modules` und `.venv` gehen in der Kopie nicht
mit.** Verlassen Sie sich auf der anderen Seite nicht darauf.

---

## 3 · Das Manifest `mcp.json`

Die Feldnamen und die Werte von `tipo` sind feste Namen des Programms und
bleiben genau wie unten, auf Portugiesisch.

### Die Felder, die alle drei Typen haben

| Feld | Pflicht | Was es ist |
|---|---|---|
| `nome` | ja | muss **dem Ordnernamen entsprechen**, Buchstabe für Buchstabe |
| `versao` | ja | freier Text |
| `descricao` | ja | ein Satz, in der Bibliothek angezeigt |
| `tipo` | ja | `local`, `comando` oder `remoto` — und nur diese drei |

### Die Felder des Typs `local`

| Feld | Pflicht | Was es ist |
|---|---|---|
| `comando` | ja | die ausführbare Datei, die den Server startet (`python`, `node`…) |
| `args` | ja | die Befehlszeile. **Mindestens ein Eintrag muss `${PASTA}` haben** |
| `env` | nein | Umgebungsvariablen des Prozesses |
| `pasta_do_programa` | nein | lassen Sie `""`; das Programm füllt es aus (siehe unten) |

⚠️ **Schreiben Sie nie `command`, `url` oder `type` ins Manifest.** Das Format
der Registrierung wird **aus `tipo` abgeleitet** — das Programm baut
`{command, args, env}` selbst. Ein Manifest, das `remoto` sagt und `command`
schreibt, ließe sich nicht sinnvoll ablehnen, und deshalb gibt es diese Namen
hier einfach nicht.

### Vollständiges, minimales Beispiel

```json
{
  "nome": "Mein MCP",
  "versao": "1",
  "descricao": "Ein Satz, der sagt, was er beantwortet.",
  "tipo": "local",
  "comando": "python",
  "args": ["${PASTA}/servidor.py"],
  "env": {},
  "pasta_do_programa": ""
}
```

### `pasta_do_programa` — das Feld, das das PROGRAMM ausfüllt

Es beginnt in der Vorlage als `""` und bekommt **in der Kopie** den Pfad der
Installation des Code-Assistenten. Darüber findet ein eigenständiger Server die
Daten, die das Programm erzeugt hat.

⚠️ **Füllen Sie es nicht von Hand aus.** Die Vorlage geht nach Git, und ein darin
geschriebener Rechnerpfad bricht beim ersten Mal, wenn der Programmordner
umzieht — und es gibt **heute zwei Ordner dieses Programms**, einer mit
"- backup" im Namen.

⚠️ Verschieben Sie den Programmordner nach dem Einschalten, muss der Server das
in der Antwort sagen ("das Programm ist nicht mehr in X; schalten Sie diesen MCP
aus und wieder ein"). Ohne diesen Satz ist das Symptom "die Werkzeuge haben leer
geantwortet", und die Suche dauert eine halbe Stunde.

---

## 4 · `${PASTA}`, und warum ein Rechnerpfad bricht

`${PASTA}` wird zum **absoluten Pfad der Kopie im Projekt** — nie zu dem der
Vorlage.

```json
"args": ["${PASTA}/servidor.py", "--config", "${PASTA}/config.json"]
```

Es existiert, weil **das Manifest keinen Rechnerpfad enthalten darf**. Zwei
Gründe, und der zweite ist der, der beißt:

1. das Ziel der Kopie ist einstellbar (Einstellungen → MCP-Server), also kennt
   nicht einmal das Programm den Pfad vor dem Kopieren;
2. **es gibt heute zwei Ordner dieses Programms**, und die Vorlage muss beide
   überstehen.

Ein fest eingetragener Pfad funktioniert auf Ihrem Rechner, heute, und bricht
still an dem Tag, an dem sich eines der beiden ändert — der Server startet
einfach nicht, und der MCP verschwindet ohne jeden Fehler aus der Sitzung.

---

## 5 · Passwörter gehören nie in die Vorlage

⛔ **Die Vorlage speichert nie Passwort oder Token.** Schreiben Sie
`${VARIABLENNAME}`, und das Programm löst es beim Schreiben der Registrierung über
die gleichnamige Umgebungsvariable auf.

```json
"env": { "MEIN_SCHLUESSEL": "${MEIN_API_SCHLUESSEL}" }
```

Der Grund ist konkret: **die Vorlage wird in jedes Projekt kopiert, in dem Sie
sie einschalten, und Projekte gehen nach Git**. Ein im Manifest geschriebenes
Token sickert in alle auf einmal.

### So legen Sie die Variable unter Windows an

1. Startmenü → `Umgebungsvariablen` eintippen → **Umgebungsvariablen für dieses
   Konto bearbeiten**;
2. unter **Benutzervariablen** auf **Neu…** klicken;
3. **Name der Variablen**: genau das, was im Manifest zwischen `${` und `}`
   steht;
4. **Wert der Variablen**: das Token;
5. **OK** in beiden Fenstern.

⚠️ **Schließen und öffnen Sie Mapa do código danach neu.** Ein bereits laufender
Prozess sieht keine Variable, die nach ihm angelegt wurde.

Existiert die Variable beim Einschalten nicht, **verweigert** das Programm und
nennt alle fehlenden. Es schreibt das rohe `${...}` nicht in die Registrierung:
das ergäbe einen Server, der in der nächsten Sitzung mit einer Meldung scheitert,
die keine Variable erwähnt.

---

## 6 · Der Schlüssel: der Name kleingeschrieben, mit Bindestrich

Der in die Registrierungsdatei geschriebene Schlüssel ist der Name des Elements
**kleingeschrieben, Leerzeichen werden zu Bindestrichen, Akzente fallen weg**:

| Ordnername | Schlüssel |
|---|---|
| `Outros projetos` | `outros-projetos` |
| `Consulta à API` | `consulta-a-api` |

**Dieser Schlüssel erscheint in der Adresse des Werkzeugs** für den externen
Assistenten:

```
mcp__outros-projetos__ler_arquivo
```

⚠️ Folge: **den Ordner später umzubenennen ändert die Adresse aller
Werkzeuge**, und jeder Prompt, der die alte Adresse nannte, funktioniert nicht
mehr. Wählen Sie den Namen, bevor Sie einen Prompt schreiben, der davon abhängt.

---

## 7 · Der Konfigurationsblock (optional)

**Das Fehlen ist die Regel.** Ohne diesen Block schaltet das Element ein und aus,
und der Reiter Dateien zeigt seine Karte und die Dateien des Ordners. Das ist kein
unvollständiges Element — es ist der Fall der meisten MCPs.

Mit ihm bekommen Sie einen Reiter **Konfiguration** in der Karte, **pro
Projekt**. Die Schlüsselnamen und die `tipo`-Werte der Felder sind fest und
bleiben genau wie unten, auf Portugiesisch.

```json
"configuracao": {
  "lista_de_ligadas": { "como": "argumento", "nome": "--enabled" },
  "ferramentas": [
    { "nome": "suchen", "descricao": "was es tut, in einer Zeile" }
  ],
  "campos": [
    {
      "chave": "tiefe",
      "tipo": "numero",
      "argumento": "--tiefe",
      "rotulo": "Wie viele Ebenen hinab",
      "ajuda": "Kleiner Text unter dem Feld.",
      "padrao": 3
    }
  ]
}
```

### Die fünf Feldtypen

| `tipo` | Der Bildschirm zeichnet | Der Server bekommt |
|---|---|---|
| `texto` | ein Textfeld | `--schlüssel wert` |
| `numero` | ein Zahlenfeld | `--schlüssel 3` |
| `marcar` | ein Kontrollkästchen | `--schlüssel true` oder `--schlüssel false` |
| `escolher` | eine Liste mit einer Auswahl | `--schlüssel option` |
| `varios` | mehrere Kontrollkästchen | `--schlüssel a,b,c` |

`opcoes` ist die von Hand geschriebene Liste. `opcoes_de` lässt das **Programm**
sie ausfüllen: heute gibt es einen Wert, `"projetos"`, der die in der App
registrierten Projekte bringt.

⚠️ **Ohne `argumento` wird der Wert zu `--{chave}`.** Und ein Feld, dessen Wert
Ihr Server nicht empfangen kann, ist ein Feld, das speichert und nirgendwo
ankommt.

⚠️ **Die Wahl gilt pro Projekt.** In Projekt B haken Sie einiges an, in C
anderes. Ein Feld zu ändern **schreibt den Verweis sofort neu**, wenn der MCP
dort schon eingeschaltet ist.

---

## 8 · Werkzeuge anhaken: die Falle Nr. 1 dieser Kategorie

`ferramentas` zu deklarieren lässt den Bildschirm die Werkzeuge **listen**.
`lista_de_ligadas` zu deklarieren lässt den Bildschirm jedes **an- und
abhaken**.

**Das sind zwei Dinge, und das zweite ist nicht automatisch.**

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **Ein Server, der `ferramentas` deklariert und `lista_de_ligadas` nicht,
zeigt die Liste OHNE die Kästchen — und das ist richtig, keine Einschränkung zum
Umgehen.** Das `--enabled` ist eine Erfindung **dieses Programms**, nicht des
MCP-Protokolls: ein fremder Server, der es bekommt, stirbt am unbekannten
Argument, und das Symptom ist ein MCP, der sich verbindet und ohne Fehler aus der
Sitzung verschwindet.

Deklarieren Sie `lista_de_ligadas` nur, wenn **Ihr** Server dieses Argument lesen
kann.

⚠️ **Alles angehakt schickt eine LEERE Liste.** Das Programm übergibt das
Argument nur, wenn ein Werkzeug abgehakt wurde, und das Fehlen bedeutet "alle".
Dadurch erscheint ein neues Werkzeug von selbst, statt zu verschwinden, weil es
nicht auf einer alten Liste steht.

---

## 9 · Der Server selbst

Ein MCP-stdio-Server: er liest JSON-RPC aus `stdin`, eine Nachricht pro Zeile,
und antwortet über `stdout`. Er muss `initialize`, `notifications/initialized`,
`ping`, `tools/list` und `tools/call` behandeln.

Das vollständige Beispiel, in reinem Python und ohne SDK, ist
`User data/MCPs/Outros projetos/servidor.py`.

Drei Dinge sind Pflicht und leicht zu vergessen:

### ⚠️ 1 · `reconfigure(encoding='utf-8')` — der am schwersten zu findende Fehler

```python
for strom in (sys.stdout, sys.stdin):
    try:
        strom.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass
```

Claude Code startet den Prozess mit stdout in der **Codepage der Konsole**
(cp1252 unter Windows), die kein `≤`, `→` oder `⚠️` hat. Ohne diese Zeilen
**funktioniert der Handshake, und `tools/list` beendet den Prozess** — der Server
verbindet sich und verschwindet, ohne Meldung irgendwo.

### ⚠️ 2 · Ein Werkzeugfehler kommt als TEXT zurück

```python
try:
    text = handler(args)
except Exception as e:
    text = 'Fehler im Werkzeug %s: %s' % (name, e)
```

Eine Ausnahme, die der Schleife entkommt, bringt den ganzen Server wegen eines
falsch getippten Dateinamens zu Fall.

### ⚠️ 3 · `protocolVersion` in `initialize`

```python
{'protocolVersion': '2024-11-05',
 'capabilities': {'tools': {}},
 'serverInfo': {'name': 'mein-mcp', 'version': '1.0.0'}}
```

### Und eines, das keine Pflicht ist, aber eine halbe Stunde Suche spart

**Die Beschreibung jedes Werkzeugs liest das Modell, um zu entscheiden, ob es
aufruft.** Hat Ihr MCP ein Werkzeug mit demselben Namen wie ein anderes, schon
eingeschaltetes, **entscheidet die Beschreibung** — nicht der Name. Beginnen Sie
die Beschreibung damit, *worüber* es antwortet.

---

## 10 · Wenn es nicht funktioniert: Symptom → Ursache

Die Meldungen des Programms können auf Portugiesisch erscheinen; sie werden hier
so zitiert, wie sie erscheinen.

| Symptom | Wahrscheinliche Ursache |
|---|---|
| Das Element erscheint in der Liste, lässt sich aber nicht einschalten | die `mcp.json` fehlt im Stammverzeichnis oder ist kein gültiges JSON |
| "está sem o campo obrigatório X" (das Pflichtfeld X fehlt) | wörtlich: das Feld X fehlt |
| "o campo nome diz A, mas a pasta se chama B" (das Feld nome sagt A, der Ordner heißt aber B) | benennen Sie eines von beiden um |
| "aponta para X, que não existe dentro da pasta" (zeigt auf X, das im Ordner nicht existiert) | `args` zeigt auf eine Datei, die nicht im Ordner des Elements liegt |
| Eingeschaltet, aber die Werkzeuge erscheinen nicht | man muss eine **neue** Sitzung des Assistenten öffnen; dieselbe neu zu öffnen verbindet nicht neu |
| Verbindet sich und verschwindet bei `tools/list` | das `reconfigure(encoding='utf-8')` fehlt |
| Die Werkzeuge verschwinden, wenn Sie eines abhaken | Sie haben `lista_de_ligadas` deklariert, und der Server versteht das Argument nicht |
| Funktioniert auf einem Rechner und auf einem anderen nicht | ein Rechnerpfad im Manifest statt `${PASTA}` |
| "pede variáveis de ambiente que esta máquina não tem" (verlangt Umgebungsvariablen, die dieser Rechner nicht hat) | legen Sie die Variable an und **öffnen Sie das Programm neu** |
| Alles antwortet leer | `pasta_do_programa` zeigt auf einen Ordner, den es nicht mehr gibt: aus- und wieder einschalten |

---

## 11 · Bevor es fertig ist

- [ ] `mcp.json` im Stammverzeichnis, mit `nome` gleich dem Ordnernamen
- [ ] `Descrição.md` im Stammverzeichnis, sagt, was er tut und was er **nicht** tut
- [ ] Kein Rechnerpfad im Manifest — nur `${PASTA}`
- [ ] Kein Passwort im Manifest — nur `${VARIABLENNAME}`
- [ ] `pasta_do_programa` als `""` gelassen
- [ ] Das `reconfigure(encoding='utf-8')` steht im Server
- [ ] `tools/list` antwortet bei lebendem Prozess, und die Beschreibungen behalten ihre Akzente
- [ ] Keine Ausnahme entkommt der Hauptschleife
- [ ] `lista_de_ligadas` nur deklariert, wenn der Server das Argument versteht
- [ ] Einschalten in einem Testprojekt kopiert den Ordner und schreibt den Eintrag
- [ ] Einschalten **behält** die Einträge der anderen MCPs in derselben Datei
- [ ] Ausschalten entfernt den Eintrag und löscht die Kopie
- [ ] Die Werkzeuge erscheinen in einer **neuen** Sitzung des Assistenten
