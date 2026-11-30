# So legen Sie einen lokalen MCP an (führt einen Befehl aus)

> **Diese Datei ist der Vertrag des Typs `comando`** — der MCP, dessen Ordner
> **keinen Server hat**: nur das Manifest und die Beschreibung. Der Server ist ein
> Paket aus dem Internet, das beim Start von `npx`, `uvx`, `bunx` oder `docker`
> heruntergeladen und ausgeführt wird.
>
> Das ist der Typ der allermeisten fertigen MCPs, die Sie finden.
>
> Die anderen beiden haben eine eigene Datei, neben dieser:
> **Como criar MCP local (código na pasta).md** — der Server gehört Ihnen und liegt im Ordner;
> **Como criar MCP remoto (só endereço).md** — es gibt keinen lokalen Prozess.

## Beginnen Sie hier

Ein MCP aus dem Internet ist meist so dokumentiert:

```json
{ "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/pfad"]
    } } }
```

Das hierher zu bringen heißt **übersetzen**, nicht kopieren. Die `mcp.json` hier
**hat kein** `command` und keine `args` im Zielformat: sie deklariert den
`tipo`, und das Programm **leitet** das Format der Registrierung **ab**. So sieht
es aus:

```json
{
  "nome": "Filesystem",
  "versao": "1",
  "descricao": "Liest und schreibt Dateien in einem Ordner Ihrer Wahl.",
  "tipo": "comando",
  "comando": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"],
  "env": {},
  "pasta_do_programa": ""
}
```

---

## Die zwei Dinge, die alles ändern und für die anderen Kategorien nicht gelten

> ### 1 · Einschalten **kopiert**, Ausschalten **löscht**
>
> Auch hier, wo der Ordner fast leer ist. Einschalten kopiert Manifest und
> Beschreibung ins Projekt; Ausschalten entfernt den Verweis **und löscht den
> kopierten Ordner**. Es ist die einzige Kategorie so — die Kopie einer
> **Regel** oder einer **Basisanweisung** bleibt für immer im Projekt, weil Sie
> sie bearbeiten.
>
> Die Bremse: ist die Kopie **anders** als die Vorlage, fragt das Programm vor dem
> Löschen.

> ### 2 · Der Konfigurationsbildschirm ist **optional**
>
> Eine `mcp.json` mit den Pflichtfeldern und sonst nichts ist ein vollständiger
> MCP. Der Block `configuracao` existiert für den, der ihn braucht — und ein MCP
> aus dem Internet braucht ihn fast nie, aus dem Grund in [Teil 6](#6--werkzeuge-anhaken-fast-nie-möglich-und-das-ist-richtig).

---

## Inhalt

| Teil | Was er enthält |
|---|---|
| [1 · Was der Typ `comando` ist](#1--was-der-typ-comando-ist) | und wann ein anderer Typ richtig ist |
| [2 · Das Manifest](#2--das-manifest-mcpjson) | Feld für Feld |
| [3 · Die PATH-Prüfung](#3--die-path-prüfung) | der Fehler, der sagt, was zu installieren ist |
| [4 · `${PASTA}`](#4--pasta-wenn-der-code-nicht-ihnen-gehört) | wenn der Code nicht Ihnen gehört |
| [5 · Passwörter](#5--passwörter-gehören-nie-in-die-vorlage) | nie in die Vorlage |
| [6 · Werkzeuge anhaken](#6--werkzeuge-anhaken-fast-nie-möglich-und-das-ist-richtig) | fast nie möglich |
| [7 · Der Schlüssel](#7--der-schlüssel-der-name-kleingeschrieben-mit-bindestrich) | der Name kleingeschrieben, mit Bindestrich |
| [8 · Symptome und Ursachen](#8--wenn-es-nicht-funktioniert-symptom--ursache) | wenn es nicht funktioniert |
| [9 · Bevor es fertig ist](#9--bevor-es-fertig-ist) | die Prüfliste |

---

## 1 · Was der Typ `comando` ist

Ein MCP, dessen Ordner in der Bibliothek **nur die Verpackung** ist:

```
User data/MCPs/{Name Ihres MCP}/
├── mcp.json          ← Pflicht, im Stammverzeichnis
└── Descrição.md      ← was die Bibliothek zeigt, und wo Sie notieren,
                         woher er kommt und was er mit Ihren Daten macht
```

Der echte Server wird beim Start von der ausführbaren Datei heruntergeladen, die
Sie deklarieren.

### Wann ein anderer Typ richtig ist

| Wenn… | Der Typ ist |
|---|---|
| der Ordner nur Manifest und Beschreibung hat; der Server kommt von `npx`/`uvx`/`docker` | **`comando`** — diese Datei |
| der Code des Servers in Ihrem Ordner liegt | `local` |
| es keinen lokalen Prozess gibt: Sie sprechen mit einer HTTP-Adresse | `remoto` |

⚠️ **Der Unterschied zwischen `comando` und `local` ist, wer den Code hat, und er
existiert nur zum PRÜFEN.** In der Registrierung werden beide genau dasselbe
(`{command, args, env}`). `comando` zu deklarieren lässt das Programm prüfen,
dass die ausführbare Datei im **PATH** ist; `local` lässt es prüfen, dass die
angegebene Datei **im Ordner** existiert. Das eine gegen das andere zu tauschen,
tauscht nur, welchen Fehler Sie bekommen, wenn etwas fehlt.

### ⚠️ Ein MCP aus dem Internet ist fremder Code, der mit Ihren Rechten läuft

Es gibt keine Sandbox. Bevor Sie ein Paket einschalten, das Sie nicht geschrieben
haben, wissen Sie, wem es gehört und was es liest. Notieren Sie das in der
`Descrição.md` — in drei Monaten wissen Sie es nicht mehr.

---

## 2 · Das Manifest `mcp.json`

Die Feldnamen und die Werte von `tipo` sind feste Namen des Programms und
bleiben genau wie unten, auf Portugiesisch.

### Die Felder, die alle drei Typen haben

| Feld | Pflicht | Was es ist |
|---|---|---|
| `nome` | ja | muss **dem Ordnernamen entsprechen**, Buchstabe für Buchstabe |
| `versao` | ja | freier Text — nehmen Sie die Version des Pakets, die Sie festgelegt haben |
| `descricao` | ja | ein Satz, in der Bibliothek angezeigt |
| `tipo` | ja | `local`, `comando` oder `remoto` — und nur diese drei |

### Die Felder des Typs `comando`

| Feld | Pflicht | Was es ist |
|---|---|---|
| `comando` | ja | die ausführbare Datei: `npx`, `uvx`, `bunx`, `docker`, `node`… |
| `args` | nein | die Argumente, der Reihe nach |
| `env` | nein | Umgebungsvariablen des Prozesses |
| `pasta_do_programa` | nein | lassen Sie `""`; das Programm füllt es aus |

⚠️ **Schreiben Sie nie `command`, `url` oder `type` ins Manifest.** Das sind die
Namen des **Ziel**formats, und das Programm schreibt sie aus `tipo`.

### ⚠️ Legen Sie die Version des Pakets fest

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem@2025.8.21", "${PASTA}"]
```

Ohne die Version lädt `npx -y` in jeder Sitzung die neueste herunter. Der MCP
ändert sein Verhalten von selbst, an einem Tag, an dem Sie nichts angefasst haben
— und `tools/list` kann sogar die Größe ändern.

---

## 3 · Die PATH-Prüfung

Beim Einschalten prüft das Programm, dass der `comando` **im PATH dieses
Rechners existiert**. Wenn nicht, verweigert es **vor jedem Kopieren** und sagt,
was zu installieren ist:

| Befehl | Was der Fehler installieren lässt |
|---|---|
| `npx`, `npm`, `node` | Node.js |
| `bunx` | Bun |
| `uvx`, `uv` | uv (`pip install uv`) |
| `docker` | Docker Desktop |
| `python`, `py` | Python, im PATH |
| `deno` | Deno |
| jeder andere | "installieren Sie das Programm, das diesen Befehl bereitstellt, oder schreiben Sie seinen vollen Pfad ins Manifest" |

⚠️ **Installiert und der Fehler bleibt? Schließen und öffnen Sie Mapa do código
neu.** Ein bereits laufender Prozess sieht keine PATH-Änderung, die nach ihm
gemacht wurde.

⚠️ **Ein voller Pfad funktioniert, bindet das Manifest aber an den Rechner.**
Schreiben Sie `"comando": "C:\\Program Files\\nodejs\\npx.cmd"`, funktioniert das
Element auf keinem anderen Rechner mehr — und die Vorlage geht mit dem Projekt
nach Git. Reparieren Sie lieber den PATH.

---

## 4 · `${PASTA}`, wenn der Code nicht Ihnen gehört

`${PASTA}` wird zum **absoluten Pfad der Kopie im Projekt**. Hier zeigt es selten
auf eine Datei (es gibt keine) und dient etwas anderem: dem fremden Server zu
sagen, **in welchem Ordner er arbeiten darf**.

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"]
```

⚠️ **Schreiben Sie keinen Rechnerpfad an seine Stelle.** Das Ziel der Kopie ist
einstellbar (Einstellungen → MCP-Server), und **es gibt heute zwei Ordner dieses
Programms**, einer mit "- backup" im Namen. Ein fest eingetragener Pfad
funktioniert auf Ihrem Rechner, heute, und bricht still, wenn sich eines der
beiden ändert.

Muss der fremde Server auf einen Ordner **außerhalb** des MCP zeigen — das
Stammverzeichnis Ihres Projekts, zum Beispiel —, kommt das nicht aus `${PASTA}`:
deklarieren Sie ein Konfigurationsfeld vom Typ `texto` (Teil 7 der Datei zum Typ
`local`) und lassen Sie den Benutzer es pro Projekt ausfüllen.

---

## 5 · Passwörter gehören nie in die Vorlage

⛔ **Die Vorlage speichert nie Passwort oder Token.** Schreiben Sie
`${VARIABLENNAME}`, und das Programm löst es beim Schreiben der Registrierung über
die gleichnamige Umgebungsvariable auf.

```json
"env": { "GITHUB_TOKEN": "${MEIN_GITHUB_TOKEN}" }
```

Bei diesem Typ beißt die Regel am meisten: ein MCP aus dem Internet will fast
immer einen API-Schlüssel, und seine Dokumentation zeigt den Schlüssel im
Beispiel meist ausgeschrieben. **Kopieren Sie es nicht so.** Die Vorlage wird in
jedes Projekt kopiert, in dem Sie sie einschalten, und Projekte gehen nach Git —
ein im Manifest geschriebenes Token sickert in alle auf einmal.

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
nennt alle fehlenden. Es schreibt das rohe `${...}` nicht: das ergäbe einen
Server, der in der nächsten Sitzung mit einer Meldung scheitert, die keine
Variable erwähnt.

---

## 6 · Werkzeuge anhaken: fast nie möglich, und das ist richtig

Sie können die Werkzeuge eines fremden MCP im Block `configuracao` deklarieren,
und der Bildschirm **listet** sie. Aber die **Kästchen** zum Anhaken zeichnet er
nur, wenn Sie auch deklarieren, wie der Server die Liste der eingeschalteten
bekommt:

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **Bei einem MCP aus dem Internet deklarieren Sie das fast nie.** Das
`--enabled` ist eine Erfindung **dieses Programms**, nicht des MCP-Protokolls.
Ein fremder Server, der es bekommt, stirbt am unbekannten Argument — und das
Symptom ist ein MCP, der sich verbindet und **aus der Sitzung verschwindet**,
ohne Fehler irgendwo, genau nachdem Sie das erste Werkzeug abgehakt haben.

Nur `ferramentas` zu deklarieren, ohne `lista_de_ligadas`, ist der richtige Weg:
der Bildschirm zeigt, was dieser Server anbietet, ohne eine Steuerung zu
versprechen, die es nicht gibt.

Hat das Paket ein **eigenes** Argument dafür (manche haben eines, unter anderem
Namen), dann ja: tragen Sie dessen Namen in `"nome"` ein.

---

## 7 · Der Schlüssel: der Name kleingeschrieben, mit Bindestrich

Der in die Registrierungsdatei geschriebene Schlüssel ist der Name des Elements
**kleingeschrieben, Leerzeichen werden zu Bindestrichen, Akzente fallen weg**:

| Ordnername | Schlüssel |
|---|---|
| `Filesystem` | `filesystem` |
| `Websuche` | `websuche` |

**Dieser Schlüssel erscheint in der Adresse des Werkzeugs** für den externen
Assistenten (`mcp__filesystem__read_file`), und er **muss nicht** dem Namen
entsprechen, den die Dokumentation des Pakets verwendet — die Adresse gehört
Ihnen.

⚠️ Den Ordner später umzubenennen ändert die Adresse aller Werkzeuge, und jeder
Prompt, der die alte nannte, funktioniert nicht mehr.

---

## 8 · Wenn es nicht funktioniert: Symptom → Ursache

Die Meldungen des Programms können auf Portugiesisch erscheinen; sie werden hier
so zitiert, wie sie erscheinen.

| Symptom | Wahrscheinliche Ursache |
|---|---|
| "não está no PATH desta máquina" (ist nicht im PATH dieses Rechners) | installieren Sie, was der Fehler nennt, und **öffnen Sie das Programm neu** |
| Installiert, neu geöffnet, und es bleibt | das Installationsprogramm hat den PATH des Benutzers nicht angefasst; prüfen Sie in einem neuen Terminal |
| Das Element erscheint in der Liste, lässt sich aber nicht einschalten | die `mcp.json` fehlt im Stammverzeichnis oder ist kein gültiges JSON |
| "está sem o campo obrigatório X" (das Pflichtfeld X fehlt) | wörtlich: das Feld X fehlt |
| "o campo nome diz A, mas a pasta se chama B" (das Feld nome sagt A, der Ordner heißt aber B) | benennen Sie eines von beiden um |
| Eingeschaltet, aber die Werkzeuge erscheinen nicht | man muss eine **neue** Sitzung des Assistenten öffnen |
| Es funktionierte, und eines Tages änderte es sich von selbst | `npx -y` ohne festgelegte Version hat eine neue Version geladen |
| Die Werkzeuge verschwinden, wenn Sie eines abhaken | Sie haben `lista_de_ligadas` bei einem Server deklariert, der das Argument nicht versteht |
| "pede variáveis de ambiente que esta máquina não tem" (verlangt Umgebungsvariablen, die dieser Rechner nicht hat) | legen Sie die Variable an und **öffnen Sie das Programm neu** |
| Der erste Aufruf dauert sehr lange | das ist der Download des Pakets; danach liegt es im Cache |

---

## 9 · Bevor es fertig ist

- [ ] `mcp.json` im Stammverzeichnis, mit `nome` gleich dem Ordnernamen
- [ ] `Descrição.md` sagt, **wem das Paket gehört** und worauf es zugreift
- [ ] Die Version des Pakets ist in `args` **festgelegt**
- [ ] Kein Rechnerpfad im Manifest — auch nicht im `comando`
- [ ] Kein Passwort im Manifest — nur `${VARIABLENNAME}`
- [ ] `pasta_do_programa` als `""` gelassen
- [ ] `lista_de_ligadas` **nicht** deklariert (außer das Paket hat dieses Argument)
- [ ] Einschalten in einem Testprojekt schreibt den Eintrag und **behält** die der anderen MCPs
- [ ] Ausschalten entfernt den Eintrag und löscht die Kopie
- [ ] Die Werkzeuge erscheinen in einer **neuen** Sitzung des Assistenten
