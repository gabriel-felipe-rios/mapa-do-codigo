# Come creare un MCP remoto (solo indirizzo)

> **Questo file è il contratto del tipo `remoto`** — l'MCP che **non esegue
> nessun processo sulla tua macchina**. L'assistente esterno parla direttamente
> con un indirizzo HTTP, e il server sta sul computer di qualcun altro.
>
> Gli altri due hanno un file proprio, accanto a questo:
> **Como criar MCP local (código na pasta).md** — il server è tuo e sta nella cartella;
> **Como criar MCP local (roda um comando).md** — il server viene scaricato sul momento.

## ⚠️ Leggi questo prima del resto

Un MCP remoto è l'unico dei tre in cui **i dati escono dalla tua macchina**.
Tutto ciò che l'assistente invia in una chiamata — pezzo di codice, nome di
file, domanda — viaggia verso un server che non è tuo.

Due conseguenze pratiche:

- **annota nella `Descrição.md` di chi è questo indirizzo** e cosa riceve. Fra
  tre mesi non te lo ricorderai, e un indirizzo sciolto in un manifesto non
  racconta questa storia;
- **usa `https`.** Un indirizzo `http` invia l'intestazione di autenticazione in
  chiaro sulla rete.

Niente qui blocca un indirizzo: la protezione è questa pagina.

---

## Le due cose che cambiano tutto, e che non valgono per le altre categorie

> ### 1 · Attivare **copia**, disattivare **cancella**
>
> Anche qui, dove la cartella è solo manifesto e descrizione. Attivare copia la
> cartella nel progetto e scrive il riferimento; disattivare toglie il
> riferimento **e cancella la cartella copiata**. È l'unica categoria così — la
> copia di una **regola** o di un'**istruzione base** resta nel progetto per
> sempre, perché la modifichi.
>
> Il freno: se la copia è **diversa** dal modello, il programma chiede prima di
> cancellare.

> ### 2 · La schermata di configurazione è **facoltativa**
>
> Un `mcp.json` con i campi obbligatori e nient'altro è un MCP completo. E qui il
> blocco `configuracao` serve ancora meno che negli altri due: un server remoto
> **non riceve riga di comando**. Vedi la
> [parte 6](#6--configurazione-e-spuntare-strumenti-qui-quasi-non-esistono).

---

## Indice

| Parte | Cosa contiene |
|---|---|
| [1 · Cos'è il tipo `remoto`](#1--cosè-il-tipo-remoto) | e quando il tipo giusto è un altro |
| [2 · Il manifesto](#2--il-manifesto-mcpjson) | campo per campo |
| [3 · Password](#3--password-la-regola-più-severa-dei-tre-tipi) | la regola più severa dei tre tipi |
| [4 · `${PASTA}`](#4--pasta-qui-quasi-non-serve) | qui quasi non serve |
| [5 · La chiave](#5--la-chiave-il-nome-in-minuscolo-con-trattini) | il nome in minuscolo, con trattini |
| [6 · Configurazione](#6--configurazione-e-spuntare-strumenti-qui-quasi-non-esistono) | e spuntare strumenti |
| [7 · Sintomi e cause](#7--quando-non-funziona-sintomo--causa) | quando non funziona |
| [8 · Prima di dirlo pronto](#8--prima-di-dirlo-pronto) | la lista di controllo |

---

## 1 · Cos'è il tipo `remoto`

Un MCP la cui cartella nella libreria contiene **solo l'involucro**:

```
User data/MCPs/{Nome del tuo MCP}/
├── mcp.json          ← obbligatorio, nella radice
└── Descrição.md      ← di chi è l'indirizzo, cosa riceve, cosa restituisce
```

Non c'è processo, non c'è `comando`, non ci sono `args`. Ciò che il programma
scrive nella registrazione è un indirizzo e, se ci sono, delle intestazioni.

### Quando il tipo giusto è un altro

| Se… | Il tipo è |
|---|---|
| non c'è processo locale: solo un indirizzo HTTP | **`remoto`** — questo file |
| il codice del server è nella tua cartella | `local` |
| il server viene scaricato sul momento da `npx`/`uvx`/`docker` | `comando` |

⚠️ Molti MCP da internet offrono **entrambe le forme** — un pacchetto `npx` e un
indirizzo ospitato. Qui sono elementi diversi: un `comando` e un `remoto`. Non
mischiare i campi dei due in un manifesto; il `tipo` decide l'intero formato.

---

## 2 · Il manifesto `mcp.json`

I nomi dei campi e i valori di `tipo` sono nomi fissi del programma e restano
esattamente come sotto, in portoghese.

### I campi comuni ai tre tipi

| Campo | Obbligatorio | Cos'è |
|---|---|---|
| `nome` | sì | deve **coincidere con il nome della cartella**, lettera per lettera |
| `versao` | sì | testo libero |
| `descricao` | sì | una frase, mostrata nella libreria |
| `tipo` | sì | `local`, `comando` o `remoto` — e solo questi tre |

### I campi del tipo `remoto`

| Campo | Obbligatorio | Cos'è |
|---|---|---|
| `transporte` | sì | `http` o `sse` — e solo questi due |
| `url` | sì | l'indirizzo. Usa `https` |
| `headers` | no | intestazioni inviate a ogni chiamata |

### Esempio completo

```json
{
  "nome": "Servizio remoto",
  "versao": "1",
  "descricao": "Consulta il catalogo dell'azienda. I dati escono da questa macchina.",
  "tipo": "remoto",
  "transporte": "http",
  "url": "https://mcp.esempio.com/v1",
  "headers": { "Authorization": "Bearer ${MIO_SERVIZIO_TOKEN}" }
}
```

⚠️ **Non scrivere mai `command`, `args`, `type` o `env` nel manifesto.** Il
formato della registrazione **deriva da `tipo`**: il programma costruisce
`{type, url, headers}` da solo. Scrivere `type` a mano creerebbe un secondo
formato da capire — e un manifesto che dice `remoto` e scrive `command` non si
potrebbe rifiutare in modo sensato.

⚠️ **`transporte` non è `type`.** Il nome del campo qui è `transporte`; `type` è
il nome che riceve **nella registrazione**, e lo scrive il programma.

---

## 3 · Password: la regola più severa dei tre tipi

⛔ **Il programma RIFIUTA un manifesto remoto con una password scritta per
esteso.** Non è un avviso: non si attiva.

Si guarda il **nome dell'intestazione** — `Authorization`, `X-Api-Key`,
`Proxy-Token`, qualsiasi che contenga `authorization`, `api-key`, `apikey`,
`token`, `secret`, `password`, `senha` o `bearer`. Se il valore ha qualcosa che
non viene da un `${...}` (a parte il prefisso `Bearer`/`Basic`/`Token`), viene
rifiutato.

| Valore | Accettato? |
|---|---|
| `"Bearer ${MIO_TOKEN}"` | ✅ |
| `"${MIO_TOKEN}"` | ✅ |
| `"Bearer sk-abc123"` | ❌ rifiutato |
| `"sk-abc123"` | ❌ rifiutato |

⚠️ **Si guarda il NOME dell'intestazione, non se il valore sembra una
password.** Un token è una stringa come un'altra, e nessuna euristica sul valore
distingue un segreto da un ID pubblico. Conseguenza: un'intestazione con un nome
insolito **passa** con valore letterale — e che lì non ci sia una password è una
tua responsabilità.

Il motivo della severità è concreto: **il modello viene copiato in ogni progetto
in cui lo attivi, e i progetti vanno in Git.** Un token scritto nel manifesto
trapela in tutti in una volta, e un indirizzo remoto è proprio il caso in cui il
token vale qualcosa per chi lo trova.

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
registrazione: darebbe un server che risponde 401 nella sessione successiva, con
un messaggio che non menziona nessuna variabile.

### ⚠️ Il valore risolto RESTA nel file di registrazione

Il `${...}` protegge il **modello**, che tu versioni. Il file di registrazione
del progetto (`.mcp.json` o equivalente) riceve il token **già risolto** — ne ha
bisogno perché l'assistente si autentichi. Metti quel file nel `.gitignore` del
progetto.

---

## 4 · `${PASTA}` qui quasi non serve

`${PASTA}` diventa il percorso assoluto della copia nel progetto, e viene
risolto anche in `url` e `headers`. Ma **un server remoto non può usare un
percorso della tua macchina** — sta su un altro computer.

Se vuoi `${PASTA}` in un manifesto remoto, probabilmente il tipo giusto è un
altro.

⚠️ **E non scrivere un percorso della macchina al suo posto**, per lo stesso
motivo degli altri due tipi: **oggi ci sono due cartelle di questo programma**,
una con "- backup" nel nome, e il modello deve sopravvivere a entrambe.

---

## 5 · La chiave: il nome in minuscolo, con trattini

La chiave scritta nel file di registrazione è il nome dell'elemento **in
minuscolo, con gli spazi che diventano trattini e gli accenti tolti**:

| Nome della cartella | Chiave |
|---|---|
| `Servizio remoto` | `servizio-remoto` |
| `Catalogo dell'azienda` | `catalogo-dellazienda` |

**Questa chiave compare nell'indirizzo dello strumento** per l'assistente esterno
(`mcp__servizio-remoto__cercare`).

⚠️ Rinominare la cartella dopo cambia l'indirizzo di tutti gli strumenti, e ogni
prompt che citava quello vecchio smette di funzionare.

---

## 6 · Configurazione e spuntare strumenti: qui quasi non esistono

Il blocco `configuracao` è facoltativo in ogni tipo, e in questo serve ancora
meno:

⚠️ **Un server remoto NON RICEVE ARGOMENTI DA RIGA DI COMANDO.** Non c'è un
processo locale che li riceva. Per questo il programma **non aggiunge** gli
`--argomenti` dei campi né il `--enabled` degli strumenti a un elemento remoto —
verrebbero scritti in un posto che nessuno legge.

Ciò che ha ancora senso dichiarare:

- **`ferramentas`**, solo perché lo schermo **elenchi** cosa offre questo
  indirizzo. È documentazione per te, per ricordare cosa hai attivato;
- **nient'altro**. `campos` e `lista_de_ligadas` in un elemento remoto salvano
  la scelta e non arrivano da nessuna parte.

Se il servizio remoto ha opzioni, vanno nella `url` (come parametri) o nelle
`headers` — e allora sono fisse nel manifesto, non scelte per progetto.

---

## 7 · Quando non funziona: sintomo → causa

I messaggi del programma possono comparire in portoghese; qui sono citati come
compaiono.

| Sintomo | Causa probabile |
|---|---|
| "tem o valor escrito por extenso" (ha il valore scritto per esteso) | password letterale in un'intestazione: sostituiscila con `${NOME_VARIABILE}` |
| "está sem o campo url" (manca il campo url) | è letterale: il campo manca o è vuoto |
| "o campo transporte diz X" (il campo transporte dice X) | si accettano solo `http` e `sse` |
| "está sem o campo obrigatório tipo" (manca il campo obbligatorio tipo) | manca `"tipo": "remoto"` |
| "o campo nome diz A, mas a pasta se chama B" (il campo nome dice A, ma la cartella si chiama B) | rinomina uno dei due |
| "pede variáveis de ambiente que esta máquina não tem" (chiede variabili d'ambiente che questa macchina non ha) | crea la variabile e **riapri il programma** |
| Attivato, ma gli strumenti non compaiono | bisogna aprire una **nuova** sessione dell'assistente |
| L'assistente si lamenta dell'autenticazione (401/403) | la variabile esiste ma il valore è sbagliato, o il token è scaduto |
| Spuntato/tolto uno strumento e non è cambiato niente | è voluto: un elemento remoto non riceve la lista (parte 6) |
| Funziona un giorno e il giorno dopo no | è un servizio altrui — può essere caduto |

---

## 8 · Prima di dirlo pronto

- [ ] `mcp.json` nella radice, con `nome` uguale al nome della cartella
- [ ] `Descrição.md` dice **di chi è l'indirizzo** e cosa esce da questa macchina
- [ ] La `url` è `https`
- [ ] Nessuna password nel manifesto — solo `${NOME_VARIABILE}`
- [ ] Il file di registrazione del progetto è nel suo `.gitignore`
- [ ] Nessun `command`, `args`, `env` o `type` nel manifesto
- [ ] Né `campos` né `lista_de_ligadas` dichiarati (non arrivano al server)
- [ ] Attivare in un progetto di prova scrive la voce e **mantiene** quelle degli altri MCP
- [ ] Disattivare toglie la voce e cancella la copia
- [ ] Gli strumenti compaiono in una **nuova** sessione dell'assistente
