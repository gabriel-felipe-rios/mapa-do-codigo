# Come creare un MCP locale (esegue un comando)

> **Questo file è il contratto del tipo `comando`** — l'MCP la cui cartella
> **non ha il server**: solo il manifesto e la descrizione. Il server è un
> pacchetto da internet, scaricato ed eseguito sul momento da `npx`, `uvx`,
> `bunx` o `docker`.
>
> È il tipo della stragrande maggioranza degli MCP pronti che trovi.
>
> Gli altri due hanno un file proprio, accanto a questo:
> **Como criar MCP local (código na pasta).md** — il server è tuo e sta nella cartella;
> **Como criar MCP remoto (só endereço).md** — non c'è nessun processo locale.

## Comincia da qui

Un MCP da internet di solito è documentato così:

```json
{ "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/percorso"]
    } } }
```

Portarlo qui significa **tradurre**, non copiare. Il `mcp.json` di qui **non
ha** `command` né `args` nel formato di destinazione: dichiara il `tipo`, e il
programma **deriva** il formato della registrazione. Diventa così:

```json
{
  "nome": "Filesystem",
  "versao": "1",
  "descricao": "Legge e scrive file in una cartella a tua scelta.",
  "tipo": "comando",
  "comando": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"],
  "env": {},
  "pasta_do_programa": ""
}
```

---

## Le due cose che cambiano tutto, e che non valgono per le altre categorie

> ### 1 · Attivare **copia**, disattivare **cancella**
>
> Anche qui, dove la cartella è quasi vuota. Attivare copia manifesto e
> descrizione nel progetto; disattivare toglie il riferimento **e cancella la
> cartella copiata**. È l'unica categoria così — la copia di una **regola** o di
> un'**istruzione base** resta nel progetto per sempre, perché la modifichi.
>
> Il freno: se la copia è **diversa** dal modello, il programma chiede prima di
> cancellare.

> ### 2 · La schermata di configurazione è **facoltativa**
>
> Un `mcp.json` con i campi obbligatori e nient'altro è un MCP completo. Il
> blocco `configuracao` esiste per chi ne ha bisogno — e un MCP da internet non
> ne ha quasi mai, per il motivo della [parte 6](#6--spuntare-strumenti-quasi-mai-si-può-ed-è-giusto).

---

## Indice

| Parte | Cosa contiene |
|---|---|
| [1 · Cos'è il tipo `comando`](#1--cosè-il-tipo-comando) | e quando il tipo giusto è un altro |
| [2 · Il manifesto](#2--il-manifesto-mcpjson) | campo per campo |
| [3 · La verifica del PATH](#3--la-verifica-del-path) | l'errore che dice cosa installare |
| [4 · `${PASTA}`](#4--pasta-quando-il-codice-non-è-tuo) | quando il codice non è tuo |
| [5 · Password](#5--le-password-non-vanno-mai-nel-modello) | mai nel modello |
| [6 · Spuntare strumenti](#6--spuntare-strumenti-quasi-mai-si-può-ed-è-giusto) | quasi mai si può |
| [7 · La chiave](#7--la-chiave-il-nome-in-minuscolo-con-trattini) | il nome in minuscolo, con trattini |
| [8 · Sintomi e cause](#8--quando-non-funziona-sintomo--causa) | quando non funziona |
| [9 · Prima di dirlo pronto](#9--prima-di-dirlo-pronto) | la lista di controllo |

---

## 1 · Cos'è il tipo `comando`

Un MCP la cui cartella nella libreria è **solo l'involucro**:

```
User data/MCPs/{Nome del tuo MCP}/
├── mcp.json          ← obbligatorio, nella radice
└── Descrição.md      ← ciò che la libreria mostra, e dove annoti
                         da dove viene e cosa fa con i tuoi dati
```

Il server vero viene scaricato sul momento dall'eseguibile che dichiari.

### Quando il tipo giusto è un altro

| Se… | Il tipo è |
|---|---|
| la cartella ha solo manifesto e descrizione; il server arriva da `npx`/`uvx`/`docker` | **`comando`** — questo file |
| il codice del server è nella tua cartella | `local` |
| non c'è processo locale: parli con un indirizzo HTTP | `remoto` |

⚠️ **La differenza tra `comando` e `local` è chi ha il codice, ed esiste solo per
VERIFICARE.** Nella registrazione entrambi diventano esattamente la stessa cosa
(`{command, args, env}`). Dichiarare `comando` fa verificare al programma che
l'eseguibile sia nel **PATH**; dichiarare `local` gli fa verificare che il file
indicato esista **nella cartella**. Scambiare l'uno con l'altro scambia solo
quale errore ricevi quando manca qualcosa.

### ⚠️ Un MCP da internet è codice altrui che gira con i tuoi privilegi

Non c'è sandbox. Prima di attivare un pacchetto che non hai scritto tu, sappi di
chi è e cosa legge. Annotalo nella `Descrição.md` — fra tre mesi non te lo
ricorderai.

---

## 2 · Il manifesto `mcp.json`

I nomi dei campi e i valori di `tipo` sono nomi fissi del programma e restano
esattamente come sotto, in portoghese.

### I campi comuni ai tre tipi

| Campo | Obbligatorio | Cos'è |
|---|---|---|
| `nome` | sì | deve **coincidere con il nome della cartella**, lettera per lettera |
| `versao` | sì | testo libero — usa la versione del pacchetto che hai fissato |
| `descricao` | sì | una frase, mostrata nella libreria |
| `tipo` | sì | `local`, `comando` o `remoto` — e solo questi tre |

### I campi del tipo `comando`

| Campo | Obbligatorio | Cos'è |
|---|---|---|
| `comando` | sì | l'eseguibile: `npx`, `uvx`, `bunx`, `docker`, `node`… |
| `args` | no | gli argomenti, in ordine |
| `env` | no | variabili d'ambiente del processo |
| `pasta_do_programa` | no | lascialo `""`; lo compila il programma |

⚠️ **Non scrivere mai `command`, `url` o `type` nel manifesto.** Sono i nomi del
formato di **destinazione**, e il programma li scrive a partire da `tipo`.

### ⚠️ Fissa la versione del pacchetto

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem@2025.8.21", "${PASTA}"]
```

Senza la versione, `npx -y` scarica l'ultima a ogni sessione. L'MCP cambia
comportamento da solo, in un giorno in cui non hai toccato niente — e
`tools/list` può perfino cambiare dimensione.

---

## 3 · La verifica del PATH

All'attivazione, il programma verifica che il `comando` **esista nel PATH di
questa macchina**. Se non c'è, rifiuta **prima di qualsiasi copia** e dice cosa
installare:

| Comando | Cosa fa installare l'errore |
|---|---|
| `npx`, `npm`, `node` | Node.js |
| `bunx` | Bun |
| `uvx`, `uv` | uv (`pip install uv`) |
| `docker` | Docker Desktop |
| `python`, `py` | Python, nel PATH |
| `deno` | Deno |
| qualsiasi altro | "installa il programma che fornisce questo comando, o scrivi il suo percorso completo nel manifesto" |

⚠️ **Installato e l'errore resta? Chiudi e riapri Mapa do código.** Un processo
già in esecuzione non vede una modifica del PATH fatta dopo di lui.

⚠️ **Un percorso completo funziona, ma lega il manifesto alla macchina.**
Scrivere `"comando": "C:\\Program Files\\nodejs\\npx.cmd"` fa sì che l'elemento
non funzioni più su nessun'altra macchina — e il modello va in Git con il
progetto. Meglio sistemare il PATH.

---

## 4 · `${PASTA}`, quando il codice non è tuo

`${PASTA}` diventa il **percorso assoluto della copia nel progetto**. Qui di
rado punta a un file (non ce ne sono), e serve ad altro: dire al server esterno
**in quale cartella può lavorare**.

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"]
```

⚠️ **Non scrivere un percorso della macchina al suo posto.** La destinazione
della copia è configurabile (Impostazioni → Server MCP), e **oggi ci sono due
cartelle di questo programma**, una con "- backup" nel nome. Un percorso scritto
a mano funziona sulla tua macchina, oggi, e si rompe in silenzio quando una delle
due cambia.

Se il server esterno deve puntare a una cartella **fuori** dall'MCP — la radice
del tuo progetto, per esempio —, non viene da `${PASTA}`: dichiara un campo di
configurazione di tipo `texto` (parte 7 del file del tipo `local`) e lascia che
l'utente lo compili per progetto.

---

## 5 · Le password non vanno mai nel modello

⛔ **Il modello non conserva mai password o token.** Scrivi `${NOME_VARIABILE}`,
e il programma lo risolve dalla variabile d'ambiente con lo stesso nome quando
scrive la registrazione.

```json
"env": { "GITHUB_TOKEN": "${MIO_GITHUB_TOKEN}" }
```

In questo tipo la regola morde di più: un MCP da internet vuole quasi sempre una
chiave API, e la sua documentazione di solito mostra la chiave scritta per
esteso nell'esempio. **Non copiarla così.** Il modello viene copiato in ogni
progetto in cui lo attivi, e i progetti vanno in Git — un token scritto nel
manifesto trapela in tutti in una volta.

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
nome di tutte quelle che mancano. Non scrive il `${...}` grezzo: darebbe un
server che fallisce nella sessione successiva con un messaggio che non menziona
nessuna variabile.

---

## 6 · Spuntare strumenti: quasi mai si può, ed è giusto

Puoi dichiarare gli strumenti di un MCP esterno nel blocco `configuracao`, e lo
schermo li **elenca**. Ma le **caselle** per spuntare le disegna solo se dichiari
anche come il server riceve la lista di quelli attivi:

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **In un MCP da internet non lo dichiari quasi mai.** Il `--enabled` è
un'invenzione di **questo programma**, non del protocollo MCP. Un server esterno
che lo riceve muore per l'argomento sconosciuto — e il sintomo è un MCP che si
connette e **sparisce dalla sessione**, senza errori da nessuna parte, proprio
dopo che hai tolto la spunta al primo strumento.

Dichiarare solo `ferramentas`, senza `lista_de_ligadas`, è la strada giusta: lo
schermo mostra cosa offre quel server, senza promettere un controllo che non
esiste.

Se il pacchetto ha un argomento **proprio** per questo (alcuni ce l'hanno, con un
altro nome), allora sì: metti il suo nome in `"nome"`.

---

## 7 · La chiave: il nome in minuscolo, con trattini

La chiave scritta nel file di registrazione è il nome dell'elemento **in
minuscolo, con gli spazi che diventano trattini e gli accenti tolti**:

| Nome della cartella | Chiave |
|---|---|
| `Filesystem` | `filesystem` |
| `Ricerca web` | `ricerca-web` |

**Questa chiave compare nell'indirizzo dello strumento** per l'assistente esterno
(`mcp__filesystem__read_file`), e **non deve** coincidere con il nome che usa la
documentazione del pacchetto — l'indirizzo è tuo.

⚠️ Rinominare la cartella dopo cambia l'indirizzo di tutti gli strumenti, e ogni
prompt che citava quello vecchio smette di funzionare.

---

## 8 · Quando non funziona: sintomo → causa

I messaggi del programma possono comparire in portoghese; qui sono citati come
compaiono.

| Sintomo | Causa probabile |
|---|---|
| "não está no PATH desta máquina" (non è nel PATH di questa macchina) | installa ciò che dice l'errore e **riapri il programma** |
| Installato, riaperto, e resta | l'installatore non ha toccato il PATH dell'utente; verifica in un terminale nuovo |
| L'elemento compare nella lista ma rifiuta di attivarsi | manca `mcp.json` nella radice, o non è un JSON valido |
| "está sem o campo obrigatório X" (manca il campo obbligatorio X) | è letterale: manca il campo X |
| "o campo nome diz A, mas a pasta se chama B" (il campo nome dice A, ma la cartella si chiama B) | rinomina uno dei due |
| Attivato, ma gli strumenti non compaiono | bisogna aprire una **nuova** sessione dell'assistente |
| Funzionava, e un giorno è cambiato da solo | `npx -y` senza versione fissata ha scaricato una versione nuova |
| Gli strumenti spariscono quando ne togli la spunta a uno | hai dichiarato `lista_de_ligadas` in un server che non capisce l'argomento |
| "pede variáveis de ambiente que esta máquina não tem" (chiede variabili d'ambiente che questa macchina non ha) | crea la variabile e **riapri il programma** |
| La prima chiamata ci mette molto | è il download del pacchetto; dopo resta in cache |

---

## 9 · Prima di dirlo pronto

- [ ] `mcp.json` nella radice, con `nome` uguale al nome della cartella
- [ ] `Descrição.md` dice **di chi è il pacchetto** e a cosa accede
- [ ] La versione del pacchetto è **fissata** negli `args`
- [ ] Nessun percorso della macchina nel manifesto — nemmeno nel `comando`
- [ ] Nessuna password nel manifesto — solo `${NOME_VARIABILE}`
- [ ] `pasta_do_programa` lasciato come `""`
- [ ] `lista_de_ligadas` **non** dichiarato (a meno che il pacchetto abbia quell'argomento)
- [ ] Attivare in un progetto di prova scrive la voce e **mantiene** quelle degli altri MCP
- [ ] Disattivare toglie la voce e cancella la copia
- [ ] Gli strumenti compaiono in una **nuova** sessione dell'assistente
