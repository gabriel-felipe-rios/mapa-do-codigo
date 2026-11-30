# So legen Sie einen entfernten MCP an (nur Adresse)

> **Diese Datei ist der Vertrag des Typs `remoto`** — der MCP, der **keinen
> Prozess auf Ihrem Rechner ausführt**. Der externe Assistent spricht direkt mit
> einer HTTP-Adresse, und der Server steht auf dem Computer von jemand anderem.
>
> Die anderen beiden haben eine eigene Datei, neben dieser:
> **Como criar MCP local (código na pasta).md** — der Server gehört Ihnen und liegt im Ordner;
> **Como criar MCP local (roda um comando).md** — der Server wird beim Start heruntergeladen.

## ⚠️ Lesen Sie das vor dem Rest

Ein entfernter MCP ist der einzige der drei, bei dem **die Daten Ihren Rechner
verlassen**. Alles, was der Assistent in einem Aufruf schickt — Codeausschnitt,
Dateiname, Frage —, reist zu einem Server, der nicht Ihnen gehört.

Zwei praktische Folgen:

- **notieren Sie in der `Descrição.md`, wem diese Adresse gehört** und was sie
  empfängt. In drei Monaten wissen Sie es nicht mehr, und eine lose Adresse in
  einem Manifest erzählt diese Geschichte nicht;
- **nutzen Sie `https`.** Eine `http`-Adresse schickt den
  Authentifizierungs-Header im Klartext durchs Netz.

Nichts hier sperrt eine Adresse: die Absicherung ist diese Seite.

---

## Die zwei Dinge, die alles ändern und für die anderen Kategorien nicht gelten

> ### 1 · Einschalten **kopiert**, Ausschalten **löscht**
>
> Auch hier, wo der Ordner nur Manifest und Beschreibung ist. Einschalten kopiert
> den Ordner ins Projekt und schreibt den Verweis; Ausschalten entfernt den
> Verweis **und löscht den kopierten Ordner**. Es ist die einzige Kategorie so —
> die Kopie einer **Regel** oder einer **Basisanweisung** bleibt für immer im
> Projekt, weil Sie sie bearbeiten.
>
> Die Bremse: ist die Kopie **anders** als die Vorlage, fragt das Programm vor dem
> Löschen.

> ### 2 · Der Konfigurationsbildschirm ist **optional**
>
> Eine `mcp.json` mit den Pflichtfeldern und sonst nichts ist ein vollständiger
> MCP. Und hier nützt der Block `configuracao` noch weniger als bei den anderen
> beiden: ein entfernter Server **bekommt keine Befehlszeile**. Siehe
> [Teil 6](#6--konfiguration-und-werkzeuge-anhaken-hier-fast-nicht-vorhanden).

---

## Inhalt

| Teil | Was er enthält |
|---|---|
| [1 · Was der Typ `remoto` ist](#1--was-der-typ-remoto-ist) | und wann ein anderer Typ richtig ist |
| [2 · Das Manifest](#2--das-manifest-mcpjson) | Feld für Feld |
| [3 · Passwörter](#3--passwörter-die-strengste-regel-der-drei-typen) | die strengste Regel der drei Typen |
| [4 · `${PASTA}`](#4--pasta-nützt-hier-kaum-etwas) | nützt hier kaum etwas |
| [5 · Der Schlüssel](#5--der-schlüssel-der-name-kleingeschrieben-mit-bindestrich) | der Name kleingeschrieben, mit Bindestrich |
| [6 · Konfiguration](#6--konfiguration-und-werkzeuge-anhaken-hier-fast-nicht-vorhanden) | und Werkzeuge anhaken |
| [7 · Symptome und Ursachen](#7--wenn-es-nicht-funktioniert-symptom--ursache) | wenn es nicht funktioniert |
| [8 · Bevor es fertig ist](#8--bevor-es-fertig-ist) | die Prüfliste |

---

## 1 · Was der Typ `remoto` ist

Ein MCP, dessen Ordner in der Bibliothek **nur die Verpackung** enthält:

```
User data/MCPs/{Name Ihres MCP}/
├── mcp.json          ← Pflicht, im Stammverzeichnis
└── Descrição.md      ← wem die Adresse gehört, was sie empfängt, was sie zurückgibt
```

Es gibt keinen Prozess, kein `comando`, keine `args`. Was das Programm in die
Registrierung schreibt, ist eine Adresse und, falls vorhanden, Header.

### Wann ein anderer Typ richtig ist

| Wenn… | Der Typ ist |
|---|---|
| es keinen lokalen Prozess gibt: nur eine HTTP-Adresse | **`remoto`** — diese Datei |
| der Code des Servers in Ihrem Ordner liegt | `local` |
| der Server beim Start von `npx`/`uvx`/`docker` heruntergeladen wird | `comando` |

⚠️ Viele MCPs aus dem Internet bieten **beide Formen** — ein `npx`-Paket und eine
gehostete Adresse. Hier sind das verschiedene Elemente: ein `comando` und ein
`remoto`. Mischen Sie die Felder beider nicht in einem Manifest; der `tipo`
entscheidet das ganze Format.

---

## 2 · Das Manifest `mcp.json`

Die Feldnamen und die Werte von `tipo` sind feste Namen des Programms und
bleiben genau wie unten, auf Portugiesisch.

### Die Felder, die alle drei Typen haben

| Feld | Pflicht | Was es ist |
|---|---|---|
| `nome` | ja | muss **dem Ordnernamen entsprechen**, Buchstabe für Buchstabe |
| `versao` | ja | freier Text |
| `descricao` | ja | ein Satz, in der Bibliothek angezeigt |
| `tipo` | ja | `local`, `comando` oder `remoto` — und nur diese drei |

### Die Felder des Typs `remoto`

| Feld | Pflicht | Was es ist |
|---|---|---|
| `transporte` | ja | `http` oder `sse` — und nur diese beiden |
| `url` | ja | die Adresse. Nutzen Sie `https` |
| `headers` | nein | bei jedem Aufruf gesendete Header |

### Vollständiges Beispiel

```json
{
  "nome": "Entfernter Dienst",
  "versao": "1",
  "descricao": "Fragt den Firmenkatalog ab. Die Daten verlassen diesen Rechner.",
  "tipo": "remoto",
  "transporte": "http",
  "url": "https://mcp.beispiel.com/v1",
  "headers": { "Authorization": "Bearer ${MEIN_DIENST_TOKEN}" }
}
```

⚠️ **Schreiben Sie nie `command`, `args`, `type` oder `env` ins Manifest.** Das
Format der Registrierung wird **aus `tipo` abgeleitet**: das Programm baut
`{type, url, headers}` selbst. `type` von Hand zu schreiben schüfe ein zweites
Format, das es verstehen müsste — und ein Manifest, das `remoto` sagt und
`command` schreibt, ließe sich nicht sinnvoll ablehnen.

⚠️ **`transporte` ist nicht `type`.** Der Feldname hier ist `transporte`; `type`
ist der Name, den es **in der Registrierung** bekommt, und den schreibt das
Programm.

---

## 3 · Passwörter: die strengste Regel der drei Typen

⛔ **Das Programm LEHNT ein entferntes Manifest mit ausgeschriebenem Passwort
AB.** Das ist keine Warnung: es schaltet nicht ein.

Geprüft wird der **Name des Headers** — `Authorization`, `X-Api-Key`,
`Proxy-Token`, jeder, der `authorization`, `api-key`, `apikey`, `token`,
`secret`, `password`, `senha` oder `bearer` enthält. Enthält der Wert irgendetwas,
das nicht aus einem `${...}` kommt (außer dem Präfix `Bearer`/`Basic`/`Token`),
wird er abgelehnt.

| Wert | Akzeptiert? |
|---|---|
| `"Bearer ${MEIN_TOKEN}"` | ✅ |
| `"${MEIN_TOKEN}"` | ✅ |
| `"Bearer sk-abc123"` | ❌ abgelehnt |
| `"sk-abc123"` | ❌ abgelehnt |

⚠️ **Geprüft wird der NAME des Headers, nicht ob der Wert wie ein Passwort
aussieht.** Ein Token ist eine Zeichenfolge wie jede andere, und keine Heuristik
über den Wert unterscheidet ein Geheimnis von einer öffentlichen ID. Folge: ein
Header mit ungewöhnlichem Namen **kommt** mit wörtlichem Wert **durch** — und
dass darin kein Passwort steht, liegt in Ihrer Verantwortung.

Der Grund für die Strenge ist konkret: **die Vorlage wird in jedes Projekt
kopiert, in dem Sie sie einschalten, und Projekte gehen nach Git.** Ein im
Manifest geschriebenes Token sickert in alle auf einmal, und eine entfernte
Adresse ist genau der Fall, in dem das Token für den Finder etwas wert ist.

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
das ergäbe einen Server, der in der nächsten Sitzung mit 401 antwortet, mit einer
Meldung, die keine Variable erwähnt.

### ⚠️ Der aufgelöste Wert BLEIBT in der Registrierungsdatei

Das `${...}` schützt die **Vorlage**, die Sie versionieren. Die
Registrierungsdatei des Projekts (`.mcp.json` oder Entsprechung) bekommt das
Token **schon aufgelöst** — sie braucht es, damit der Assistent sich anmelden
kann. Setzen Sie diese Datei in die `.gitignore` des Projekts.

---

## 4 · `${PASTA}` nützt hier kaum etwas

`${PASTA}` wird zum absoluten Pfad der Kopie im Projekt und wird auch in `url`
und `headers` aufgelöst. Aber **ein entfernter Server kann einen Pfad Ihres
Rechners nicht nutzen** — er steht auf einem anderen Computer.

Wenn Sie in einem entfernten Manifest `${PASTA}` wollen, ist wahrscheinlich ein
anderer Typ richtig.

⚠️ **Und schreiben Sie keinen Rechnerpfad an seine Stelle**, aus demselben Grund
wie bei den anderen beiden Typen: **es gibt heute zwei Ordner dieses
Programms**, einer mit "- backup" im Namen, und die Vorlage muss beide
überstehen.

---

## 5 · Der Schlüssel: der Name kleingeschrieben, mit Bindestrich

Der in die Registrierungsdatei geschriebene Schlüssel ist der Name des Elements
**kleingeschrieben, Leerzeichen werden zu Bindestrichen, Akzente fallen weg**:

| Ordnername | Schlüssel |
|---|---|
| `Entfernter Dienst` | `entfernter-dienst` |
| `Katalog der Firma` | `katalog-der-firma` |

**Dieser Schlüssel erscheint in der Adresse des Werkzeugs** für den externen
Assistenten (`mcp__entfernter-dienst__suchen`).

⚠️ Den Ordner später umzubenennen ändert die Adresse aller Werkzeuge, und jeder
Prompt, der die alte nannte, funktioniert nicht mehr.

---

## 6 · Konfiguration und Werkzeuge anhaken: hier fast nicht vorhanden

Der Block `configuracao` ist bei jedem Typ optional, und bei diesem nützt er noch
weniger:

⚠️ **Ein entfernter Server BEKOMMT KEINE BEFEHLSZEILENARGUMENTE.** Es gibt keinen
lokalen Prozess, der sie empfängt. Deshalb **fügt** das Programm die
`--argumente` der Felder und das `--enabled` der Werkzeuge bei einem entfernten
Element **nicht hinzu** — sie würden an einen Ort geschrieben, den niemand
liest.

Was noch sinnvoll zu deklarieren ist:

- **`ferramentas`**, nur damit der Bildschirm **listet**, was diese Adresse
  anbietet. Das ist Dokumentation für Sie, um sich zu erinnern, was Sie
  eingeschaltet haben;
- **sonst nichts**. `campos` und `lista_de_ligadas` bei einem entfernten Element
  speichern die Wahl und kommen nirgendwo an.

Hat der entfernte Dienst Optionen, gehören sie in die `url` (als Parameter) oder
in die `headers` — und sind dann fest im Manifest, nicht pro Projekt gewählt.

---

## 7 · Wenn es nicht funktioniert: Symptom → Ursache

Die Meldungen des Programms können auf Portugiesisch erscheinen; sie werden hier
so zitiert, wie sie erscheinen.

| Symptom | Wahrscheinliche Ursache |
|---|---|
| "tem o valor escrito por extenso" (hat den Wert ausgeschrieben) | wörtliches Passwort in einem Header: ersetzen Sie es durch `${VARIABLENNAME}` |
| "está sem o campo url" (das Feld url fehlt) | wörtlich: das Feld fehlt oder ist leer |
| "o campo transporte diz X" (das Feld transporte sagt X) | nur `http` und `sse` werden akzeptiert |
| "está sem o campo obrigatório tipo" (das Pflichtfeld tipo fehlt) | `"tipo": "remoto"` fehlt |
| "o campo nome diz A, mas a pasta se chama B" (das Feld nome sagt A, der Ordner heißt aber B) | benennen Sie eines von beiden um |
| "pede variáveis de ambiente que esta máquina não tem" (verlangt Umgebungsvariablen, die dieser Rechner nicht hat) | legen Sie die Variable an und **öffnen Sie das Programm neu** |
| Eingeschaltet, aber die Werkzeuge erscheinen nicht | man muss eine **neue** Sitzung des Assistenten öffnen |
| Der Assistent beschwert sich über die Anmeldung (401/403) | die Variable existiert, aber der Wert ist falsch, oder das Token ist abgelaufen |
| Werkzeug an-/abgehakt und nichts hat sich geändert | so gewollt: ein entferntes Element bekommt die Liste nicht (Teil 6) |
| Funktioniert an einem Tag und am nächsten nicht | es ist ein fremder Dienst — er kann ausgefallen sein |

---

## 8 · Bevor es fertig ist

- [ ] `mcp.json` im Stammverzeichnis, mit `nome` gleich dem Ordnernamen
- [ ] `Descrição.md` sagt, **wem die Adresse gehört** und was diesen Rechner verlässt
- [ ] Die `url` ist `https`
- [ ] Kein Passwort im Manifest — nur `${VARIABLENNAME}`
- [ ] Die Registrierungsdatei des Projekts steht in dessen `.gitignore`
- [ ] Kein `command`, `args`, `env` oder `type` im Manifest
- [ ] Weder `campos` noch `lista_de_ligadas` deklariert (sie erreichen den Server nicht)
- [ ] Einschalten in einem Testprojekt schreibt den Eintrag und **behält** die der anderen MCPs
- [ ] Ausschalten entfernt den Eintrag und löscht die Kopie
- [ ] Die Werkzeuge erscheinen in einer **neuen** Sitzung des Assistenten
