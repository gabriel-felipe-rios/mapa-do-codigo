# Come creare un MCP locale (codice nella cartella)

> **Questo file è il contratto del tipo `local`** — l'MCP il cui server sta
> nella cartella stessa dell'elemento e va insieme quando lo attivi in un
> progetto.
>
> Gli altri due tipi hanno un file proprio, accanto a questo:
> **Como criar MCP local (roda um comando).md** — la cartella ha solo il
> manifesto e il server viene scaricato sul momento da `npx`/`docker`;
> **Como criar MCP remoto (só endereço).md** — non c'è nessun codice locale.
>
> Non c'è sandbox: un MCP attivato gira con i tuoi privilegi e può fare tutto
> ciò che puoi fare tu. La protezione è questa pagina.

## Le due cose che cambiano tutto, e che non valgono per le altre categorie

> ### 1 · Attivare **copia**, disattivare **cancella**
>
> Anche skill, comandi e agenti vengono copiati; ma la copia di una **regola** o
> di un'**istruzione base** resta nel progetto per sempre, perché la modifichi.
> La copia di un MCP **non resta**: disattivare toglie il riferimento **e
> cancella la cartella copiata**. È l'unica categoria così.
>
> Il freno: se la copia è **diversa** dal modello della libreria, il programma
> chiede prima di cancellare. Se vuoi modificare un MCP, modifica il
> **modello**, in `User data/MCPs/`, e riattivalo.

> ### 2 · La schermata di configurazione è **facoltativa**
>
> Un `mcp.json` con i quattro campi obbligatori e nient'altro è un MCP completo.
> Si attiva, si disattiva e funziona. Il blocco `configuracao` esiste per chi ne
> ha bisogno — la maggior parte degli MCP da internet non ne ha.

---

## Indice

| Parte | Cosa contiene |
|---|---|
| [1 · Cos'è un MCP locale](#1--cosè-un-mcp-locale) | e quando il tipo giusto è un altro |
| [2 · La cartella](#2--la-cartella) | cosa deve esserci dentro |
| [3 · Il manifesto](#3--il-manifesto-mcpjson) | campo per campo |
| [4 · `${PASTA}`](#4--pasta-e-perché-un-percorso-della-macchina-si-rompe) | e perché un percorso della macchina si rompe |
| [5 · Password](#5--le-password-non-vanno-mai-nel-modello) | mai nel modello |
| [6 · La chiave](#6--la-chiave-il-nome-in-minuscolo-con-trattini) | il nome in minuscolo, con trattini |
| [7 · Il blocco di configurazione](#7--il-blocco-di-configurazione-facoltativo) | facoltativo |
| [8 · Spuntare strumenti](#8--spuntare-strumenti-la-trappola-n-1-di-questa-categoria) | la trappola n. 1 |
| [9 · Il server](#9--il-server-in-sé) | cosa deve fare |
| [10 · Sintomi e cause](#10--quando-non-funziona-sintomo--causa) | quando non funziona |
| [11 · Prima di dirlo pronto](#11--prima-di-dirlo-pronto) | la lista di controllo |

---

## 1 · Cos'è un MCP locale

Un server MCP il cui **codice sta nella cartella dell'elemento**. Quando lo
attivi, l'intera cartella viene copiata nel progetto e il riferimento registrato
punta a quella copia.

L'esempio pronto è **Outros projetos**, in `User data/MCPs/Outros projetos/`:
Python puro, senza SDK, senza dipendenze oltre la libreria standard.

### Quando il tipo giusto è un altro

| Se… | Il tipo è |
|---|---|
| il codice del server è nella tua cartella | **`local`** — questo file |
| la cartella ha solo il manifesto e il server arriva da `npx`/`uvx`/`docker` | `comando` |
| non c'è codice locale: parli con un indirizzo HTTP | `remoto` |

⚠️ **La differenza tra `local` e `comando` è chi ha il codice, ed esiste solo
per VERIFICARE.** Nella registrazione entrambi diventano esattamente la stessa
cosa. Dichiarare `local` fa verificare al programma che il file indicato esista
nella cartella; dichiarare `comando` gli fa verificare che l'eseguibile esista
nel PATH. Scambiare l'uno con l'altro oggi non rompe niente — scambia solo quale
errore ricevi quando manca qualcosa.

---

## 2 · La cartella

Una cartella in `User data/MCPs/` **è un MCP se ha `mcp.json` nella radice**.
Senza quel file appare nella lista ma rifiuta di attivarsi, dicendolo.

È la stessa regola dell'`extensao.json` delle estensioni e del `plugin.json` dei
plugin — non una terza invenzione.

```
User data/MCPs/{Nome del tuo MCP}/
├── mcp.json          ← obbligatorio, nella radice
├── Descrição.md      ← ciò che la libreria mostra sulla scheda
└── servidor.py       ← e quant'altro serve al tuo server
```

Il nome della cartella è il nome dell'elemento, e va **intero** a destinazione:
`Outros projetos` resta `Outros projetos` nel progetto, con spazi e maiuscole.
(Skill e comandi diventano slug perché l'assistente li scopre dal nome della
cartella; un MCP non viene scoperto — il riferimento conserva il percorso.)

⚠️ **`__pycache__`, `.git`, `node_modules` e `.venv` non vanno nella copia.**
Non contarci dall'altra parte.

---

## 3 · Il manifesto `mcp.json`

I nomi dei campi e i valori di `tipo` sono nomi fissi del programma e restano
esattamente come sotto, in portoghese.

### I campi comuni ai tre tipi

| Campo | Obbligatorio | Cos'è |
|---|---|---|
| `nome` | sì | deve **coincidere con il nome della cartella**, lettera per lettera |
| `versao` | sì | testo libero |
| `descricao` | sì | una frase, mostrata nella libreria |
| `tipo` | sì | `local`, `comando` o `remoto` — e solo questi tre |

### I campi del tipo `local`

| Campo | Obbligatorio | Cos'è |
|---|---|---|
| `comando` | sì | l'eseguibile che avvia il server (`python`, `node`…) |
| `args` | sì | la riga di comando. **Almeno una voce deve avere `${PASTA}`** |
| `env` | no | variabili d'ambiente del processo |
| `pasta_do_programa` | no | lascialo `""`; lo compila il programma (vedi sotto) |

⚠️ **Non scrivere mai `command`, `url` o `type` nel manifesto.** Il formato della
registrazione **deriva da `tipo`** — il programma costruisce
`{command, args, env}` da solo. Un manifesto che dice `remoto` e scrive `command`
non si potrebbe rifiutare in modo sensato, ed è per questo che questi nomi qui
semplicemente non esistono.

### Esempio completo, minimo

```json
{
  "nome": "Il mio MCP",
  "versao": "1",
  "descricao": "Una frase che dice a cosa risponde.",
  "tipo": "local",
  "comando": "python",
  "args": ["${PASTA}/servidor.py"],
  "env": {},
  "pasta_do_programa": ""
}
```

### `pasta_do_programa` — il campo che compila il PROGRAMMA

Comincia come `""` nel modello e riceve, **nella copia**, il percorso
dell'installazione dell'Assistente di codice. È da lì che un server autonomo
trova i dati che il programma ha generato.

⚠️ **Non compilarlo a mano.** Il modello va in Git, e un percorso della macchina
scritto lì si rompe la prima volta che la cartella del programma si sposta — e
**oggi ci sono due cartelle di questo programma**, una con "- backup" nel nome.

⚠️ Se sposti la cartella del programma dopo averlo attivato, il server deve
dirlo nella risposta ("il programma non è più in X; disattiva e riattiva questo
MCP"). Senza quella frase il sintomo è "gli strumenti hanno risposto vuoto", e
l'indagine dura mezz'ora.

---

## 4 · `${PASTA}`, e perché un percorso della macchina si rompe

`${PASTA}` diventa il **percorso assoluto della copia nel progetto** — mai
quello del modello.

```json
"args": ["${PASTA}/servidor.py", "--config", "${PASTA}/config.json"]
```

Esiste perché **il manifesto non può avere un percorso della macchina scritto
dentro**. Due motivi, e il secondo è quello che morde:

1. la destinazione della copia è configurabile (Impostazioni → Server MCP),
   quindi nemmeno il programma conosce il percorso prima di copiare;
2. **oggi ci sono due cartelle di questo programma**, e il modello deve
   sopravvivere a entrambe.

Un percorso scritto a mano funziona sulla tua macchina, oggi, e si rompe in
silenzio il giorno in cui una delle due cose cambia — il server semplicemente
non parte, e l'MCP sparisce dalla sessione senza alcun errore.

---

## 5 · Le password non vanno mai nel modello

⛔ **Il modello non conserva mai password o token.** Scrivi `${NOME_VARIABILE}`,
e il programma lo risolve dalla variabile d'ambiente con lo stesso nome quando
scrive la registrazione.

```json
"env": { "MIA_CHIAVE": "${MIA_API_KEY}" }
```

Il motivo è concreto: **il modello viene copiato in ogni progetto in cui lo
attivi, e i progetti vanno in Git**. Un token scritto nel manifesto trapela in
tutti in una volta.

### Come creare la variabile su Windows

1. Menu Start → digita `variabili d'ambiente` → **Modifica le variabili
   d'ambiente relative al tuo account**;
2. in **Variabili utente**, clicca **Nuova…**;
3. **Nome variabile**: esattamente ciò che sta tra `${` e `}` nel manifesto;
4. **Valore variabile**: il token;
5. **OK** in entrambe le finestre.

⚠️ **Chiudi e riapri Mapa do código dopo.** Un processo già in esecuzione non
vede una variabile creata dopo di lui.

Se la variabile non esiste all'attivazione, il programma **rifiuta** e dice il
nome di tutte quelle che mancano. Non scrive il `${...}` grezzo nella
registrazione: darebbe un server che fallisce nella sessione successiva con un
messaggio che non menziona nessuna variabile.

---

## 6 · La chiave: il nome in minuscolo, con trattini

La chiave scritta nel file di registrazione è il nome dell'elemento **in
minuscolo, con gli spazi che diventano trattini e gli accenti tolti**:

| Nome della cartella | Chiave |
|---|---|
| `Outros projetos` | `outros-projetos` |
| `Consulta à API` | `consulta-a-api` |

**Questa chiave è ciò che compare nell'indirizzo dello strumento** per
l'assistente esterno:

```
mcp__outros-projetos__ler_arquivo
```

⚠️ Conseguenza: **rinominare la cartella dopo cambia l'indirizzo di tutti gli
strumenti**, e ogni prompt che citava l'indirizzo vecchio smette di funzionare.
Scegli il nome prima di scrivere un prompt che ne dipende.

---

## 7 · Il blocco di configurazione (facoltativo)

**L'assenza è la norma.** Senza questo blocco, l'elemento si attiva e si
disattiva, e la scheda File mostra la sua scheda e i file della cartella. Non è
un elemento incompleto — è il caso della maggior parte degli MCP.

Con esso, ottieni una scheda **Configurazione** dentro la scheda, **per
progetto**. I nomi delle chiavi e i valori di `tipo` dei campi sono fissi e
restano esattamente come sotto, in portoghese.

```json
"configuracao": {
  "lista_de_ligadas": { "como": "argumento", "nome": "--enabled" },
  "ferramentas": [
    { "nome": "cercare", "descricao": "cosa fa, in una riga" }
  ],
  "campos": [
    {
      "chave": "profondita",
      "tipo": "numero",
      "argumento": "--profondita",
      "rotulo": "Quanti livelli scendere",
      "ajuda": "Testo piccolo sotto il campo.",
      "padrao": 3
    }
  ]
}
```

### I cinque tipi di campo

| `tipo` | Lo schermo disegna | Il server riceve |
|---|---|---|
| `texto` | una casella di testo | `--chiave valore` |
| `numero` | una casella numerica | `--chiave 3` |
| `marcar` | una casella di spunta | `--chiave true` o `--chiave false` |
| `escolher` | una lista a scelta singola | `--chiave opzione` |
| `varios` | diverse caselle di spunta | `--chiave a,b,c` |

`opcoes` è la lista scritta a mano. `opcoes_de` chiede al **programma** di
compilarla: oggi c'è un valore, `"projetos"`, che porta i progetti registrati
nell'app.

⚠️ **Senza `argumento`, il valore diventa `--{chave}`.** E un campo il cui valore
il tuo server non sa ricevere è un campo che salva e non arriva da nessuna
parte.

⚠️ **La scelta è per progetto.** Nel progetto B spunti alcune cose, nel C altre.
Cambiare un campo **riscrive il riferimento subito**, se l'MCP è già attivo lì.

---

## 8 · Spuntare strumenti: la trappola n. 1 di questa categoria

Dichiarare `ferramentas` fa **elencare** gli strumenti allo schermo.
Dichiarare `lista_de_ligadas` fa **spuntare e togliere la spunta** a ciascuno.

**Sono due cose, e la seconda non è automatica.**

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **Un server che dichiara `ferramentas` e non dichiara `lista_de_ligadas`
mostra la lista SENZA le caselle — ed è giusto, non un limite da aggirare.** Il
`--enabled` è un'invenzione di **questo programma**, non del protocollo MCP: un
server esterno che lo riceve muore per l'argomento sconosciuto, e il sintomo è
un MCP che si connette e sparisce dalla sessione, senza errore.

Dichiara `lista_de_ligadas` solo se il **tuo** server sa leggere
quell'argomento.

⚠️ **Tutto spuntato invia una lista VUOTA.** Il programma passa l'argomento solo
quando qualche strumento è stato tolto, e l'assenza significa "tutti". È questo
che fa comparire da solo uno strumento nuovo, invece di sparire perché non è in
una lista vecchia.

---

## 9 · Il server in sé

Un server MCP stdio: legge JSON-RPC da `stdin`, un messaggio per riga, e
risponde su `stdout`. Deve gestire `initialize`, `notifications/initialized`,
`ping`, `tools/list` e `tools/call`.

L'esempio completo, in Python puro e senza SDK, è
`User data/MCPs/Outros projetos/servidor.py`.

Tre cose sono obbligatorie e facili da dimenticare:

### ⚠️ 1 · `reconfigure(encoding='utf-8')` — il difetto più difficile da diagnosticare

```python
for stream in (sys.stdout, sys.stdin):
    try:
        stream.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass
```

Claude Code avvia il processo con stdout nella **code page della console**
(cp1252 su Windows), che non ha `≤`, `→` né `⚠️`. Senza queste righe, **l'handshake
funziona e `tools/list` termina il processo** — il server si connette e sparisce,
senza messaggi da nessuna parte.

### ⚠️ 2 · Un errore di strumento torna come TESTO

```python
try:
    testo = handler(args)
except Exception as e:
    testo = 'Errore nello strumento %s: %s' % (name, e)
```

Un'eccezione che sfugge al ciclo fa cadere l'intero server per un nome di file
scritto male.

### ⚠️ 3 · `protocolVersion` in `initialize`

```python
{'protocolVersion': '2024-11-05',
 'capabilities': {'tools': {}},
 'serverInfo': {'name': 'mio-mcp', 'version': '1.0.0'}}
```

### E una che non è obbligatoria, ma risparmia mezz'ora di indagine

**La descrizione di ogni strumento è ciò che il modello legge per decidere se
chiamarlo.** Se il tuo MCP ha uno strumento con lo stesso nome di un altro già
attivo, è la **descrizione a decidere** — non il nome. Comincia la descrizione
dicendo *su cosa* risponde.

---

## 10 · Quando non funziona: sintomo → causa

I messaggi del programma possono comparire in portoghese; qui sono citati come
compaiono.

| Sintomo | Causa probabile |
|---|---|
| L'elemento compare nella lista ma rifiuta di attivarsi | manca `mcp.json` nella radice, o non è un JSON valido |
| "está sem o campo obrigatório X" (manca il campo obbligatorio X) | è letterale: manca il campo X |
| "o campo nome diz A, mas a pasta se chama B" (il campo nome dice A, ma la cartella si chiama B) | rinomina uno dei due |
| "aponta para X, que não existe dentro da pasta" (punta a X, che non esiste dentro la cartella) | `args` punta a un file che non è nella cartella dell'elemento |
| Attivato, ma gli strumenti non compaiono | bisogna aprire una **nuova** sessione dell'assistente; riaprire la stessa non riconnette |
| Si connette e sparisce su `tools/list` | manca il `reconfigure(encoding='utf-8')` |
| Gli strumenti spariscono quando ne togli la spunta a uno | hai dichiarato `lista_de_ligadas` e il server non capisce l'argomento |
| Funziona su una macchina e non su un'altra | un percorso della macchina scritto nel manifesto, invece di `${PASTA}` |
| "pede variáveis de ambiente que esta máquina não tem" (chiede variabili d'ambiente che questa macchina non ha) | crea la variabile e **riapri il programma** |
| Tutto risponde vuoto | `pasta_do_programa` punta a una cartella che non esiste più: disattiva e riattiva |

---

## 11 · Prima di dirlo pronto

- [ ] `mcp.json` nella radice, con `nome` uguale al nome della cartella
- [ ] `Descrição.md` nella radice, che dice cosa fa e cosa **non** fa
- [ ] Nessun percorso della macchina nel manifesto — solo `${PASTA}`
- [ ] Nessuna password nel manifesto — solo `${NOME_VARIABILE}`
- [ ] `pasta_do_programa` lasciato come `""`
- [ ] Il `reconfigure(encoding='utf-8')` è nel server
- [ ] `tools/list` risponde con il processo vivo, e le descrizioni mantengono gli accenti
- [ ] Nessuna eccezione sfugge al ciclo principale
- [ ] `lista_de_ligadas` dichiarato solo se il server capisce l'argomento
- [ ] Attivare in un progetto di prova copia la cartella e scrive la voce
- [ ] Attivare **mantiene** le voci degli altri MCP nello stesso file
- [ ] Disattivare toglie la voce e cancella la copia
- [ ] Gli strumenti compaiono in una **nuova** sessione dell'assistente
