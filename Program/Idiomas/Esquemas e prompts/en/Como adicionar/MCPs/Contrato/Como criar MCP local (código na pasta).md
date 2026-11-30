# How to create a local MCP (code in the folder)

> **This file is the contract of the `local` type** — the MCP whose server lives
> inside the item's own folder and goes along when you turn it on in a project.
>
> The other two types have their own file, next to this one:
> **Como criar MCP local (roda um comando).md** — the folder only has the
> manifest and the server is downloaded on the spot by `npx`/`docker`;
> **Como criar MCP remoto (só endereço).md** — there is no local code at all.
>
> There is no sandbox: an MCP that is turned on runs with your privileges and
> can do whatever you can. The safeguard is this page.

## The two things that change everything, and that do not apply to the other categories

> ### 1 · Turning on **copies**, turning off **deletes**
>
> Skills, commands and agents are copied too; but the copy of a **rule** or of a
> **base instruction** stays in the project forever, because you edit it.
> An MCP's copy **does not stay**: turning off removes the pointer **and deletes
> the copied folder**. It is the only category like this.
>
> The brake: if the copy is **different** from the library template, the program
> asks before deleting. If you want to edit an MCP, edit the **template**, in
> `User data/MCPs/`, and turn it on again.

> ### 2 · The configuration screen is **optional**
>
> An `mcp.json` with the four required fields and nothing else is a complete
> MCP. It turns on, turns off and works. The `configuracao` block exists for
> whoever needs it — most MCPs from the internet do not.

---

## Contents

| Part | What it has |
|---|---|
| [1 · What a local MCP is](#1--what-a-local-mcp-is) | and when the right type is another |
| [2 · The folder](#2--the-folder) | what must be inside it |
| [3 · The manifest](#3--the-mcpjson-manifest) | field by field |
| [4 · `${PASTA}`](#4--pasta-and-why-a-machine-path-breaks) | and why a machine path breaks |
| [5 · Passwords](#5--passwords-never-go-in-the-template) | never go in the template |
| [6 · The key](#6--the-key-the-name-in-lowercase-with-hyphens) | the name in lowercase, with hyphens |
| [7 · The configuration block](#7--the-configuration-block-optional) | optional |
| [8 · Checking tools](#8--checking-tools-the-no-1-trap-of-this-category) | the no. 1 trap |
| [9 · The server](#9--the-server-itself) | what it needs to do |
| [10 · Symptoms and causes](#10--when-it-does-not-work-symptom--cause) | when it does not work |
| [11 · Before calling it done](#11--before-calling-it-done) | the checklist |

---

## 1 · What a local MCP is

An MCP server whose **code is in the item's folder**. When you turn it on, the
whole folder is copied into the project and the registered pointer points to
that copy.

The ready-made example is **Outros projetos**, in `User data/MCPs/Outros projetos/`:
pure Python, no SDK, no dependency beyond the standard library.

### When the right type is another

| If… | The type is |
|---|---|
| the server code is in your folder | **`local`** — this file |
| the folder only has the manifest and the server comes from `npx`/`uvx`/`docker` | `comando` |
| there is no local code: you talk to an HTTP address | `remoto` |

⚠️ **The difference between `local` and `comando` is who has the code, and it
only exists to VALIDATE.** In the registry both become exactly the same thing.
Declaring `local` makes the program check that the file pointed to exists in the
folder; declaring `comando` makes it check that the executable exists on the
PATH. Swapping one for the other breaks nothing today — it only swaps which
error you get when something is missing.

---

## 2 · The folder

A folder in `User data/MCPs/` **is an MCP if it has `mcp.json` at the root**.
Without that file it appears in the list but refuses to turn on, saying so.

It is the same rule as the extensions' `extensao.json` and the plugins'
`plugin.json` — not a third invention.

```
User data/MCPs/{Your MCP name}/
├── mcp.json          ← required, at the root
├── Descrição.md      ← what the library shows on the card
└── servidor.py       ← and whatever else your server needs
```

The folder name is the item's name, and it goes **in full** to the destination:
`Outros projetos` stays `Outros projetos` inside the project, with spaces and
capitals. (Skills and commands become slugs because the assistant discovers them
by folder name; an MCP is not discovered — the pointer stores the path.)

⚠️ **`__pycache__`, `.git`, `node_modules` and `.venv` do not go along in the
copy.** Do not count on them on the other side.

---

## 3 · The `mcp.json` manifest

The field names and the `tipo` values are fixed program names and stay exactly
as below, in Portuguese.

### The fields common to the three types

| Field | Required | What it is |
|---|---|---|
| `nome` | yes | must **match the folder name**, letter by letter |
| `versao` | yes | free text |
| `descricao` | yes | one sentence, shown in the library |
| `tipo` | yes | `local`, `comando` or `remoto` — and only those three |

### The fields of the `local` type

| Field | Required | What it is |
|---|---|---|
| `comando` | yes | the executable that launches the server (`python`, `node`…) |
| `args` | yes | the command line. **At least one item must have `${PASTA}`** |
| `env` | no | environment variables of the process |
| `pasta_do_programa` | no | leave it `""`; the program fills it in (see below) |

⚠️ **Never write `command`, `url` or `type` in the manifest.** The registry
format is **derived from `tipo`** — the program builds `{command, args, env}` by
itself. A manifest that says `remoto` and writes `command` could not be refused
in a meaningful way, and that is why these names simply do not exist here.

### Full, minimal example

```json
{
  "nome": "My MCP",
  "versao": "1",
  "descricao": "One sentence saying what it answers.",
  "tipo": "local",
  "comando": "python",
  "args": ["${PASTA}/servidor.py"],
  "env": {},
  "pasta_do_programa": ""
}
```

### `pasta_do_programa` — the field the PROGRAM fills in

It starts as `""` in the template and receives, **in the copy**, the path of the
Code Assistant installation. It is through it that a self-contained server finds
the data the program generated.

⚠️ **Do not fill it in by hand.** The template goes to Git, and a machine path
written in it breaks the first time the program folder moves — and there are
**two folders of this program today**, one with "- backup" in its name.

⚠️ If you move the program folder after turning it on, the server has to say so
in the answer ("the program is no longer in X; turn this MCP off and on again").
Without that sentence the symptom is "the tools answered empty", and the
investigation takes half an hour.

---

## 4 · `${PASTA}`, and why a machine path breaks

`${PASTA}` becomes the **absolute path of the copy inside the project** — never
that of the template.

```json
"args": ["${PASTA}/servidor.py", "--config", "${PASTA}/config.json"]
```

It exists because **the manifest cannot have a machine path written inside it**.
Two reasons, and the second is the one that bites:

1. the copy's destination is configurable (Settings → MCP servers), so not even
   the program knows the path before copying;
2. **there are two folders of this program today**, and the template must
   survive both.

A hard-coded path works on your machine, today, and breaks silently on the day
either of those two things changes — the server simply does not start, and the
MCP disappears from the session without any error.

---

## 5 · Passwords never go in the template

⛔ **The template never stores a password or token.** Write
`${VARIABLE_NAME}`, and the program resolves it from the environment variable
with the same name when writing the registry.

```json
"env": { "MY_KEY": "${MY_API_KEY}" }
```

The reason is concrete: **the template is copied into every project where you
turn it on, and projects go to Git**. A token written in the manifest leaks to
all of them at once.

### How to create the variable on Windows

1. Start menu → type `environment variables` → **Edit environment variables for
   your account**;
2. under **User variables**, click **New…**;
3. **Variable name**: exactly what is between `${` and `}` in the manifest;
4. **Variable value**: the token;
5. **OK** in both windows.

⚠️ **Close and reopen Mapa do código afterwards.** A process already running
does not see a variable created after it.

If the variable does not exist when turning it on, the program **refuses** and
says the name of all the ones missing. It does not write the raw `${...}` to the
registry: that would give a server that fails in the next session with a message
that mentions no variable at all.

---

## 6 · The key: the name in lowercase, with hyphens

The key written to the registry file is the item's name **in lowercase, with
spaces turning into hyphens and accents dropped**:

| Folder name | Key |
|---|---|
| `Outros projetos` | `outros-projetos` |
| `Consulta à API` | `consulta-a-api` |

**This key is what appears in the tool's address** for the external assistant:

```
mcp__outros-projetos__ler_arquivo
```

⚠️ Consequence: **renaming the folder later changes the address of every
tool**, and every prompt that mentioned the old address stops working. Choose
the name before writing a prompt that depends on it.

---

## 7 · The configuration block (optional)

**Absence is the norm.** Without this block, the item turns on and off, and the
Files tab shows its card and the folder's files. That is not an incomplete item
— it is the case for most MCPs.

With it, you get a **Configuration** tab inside the card, **per project**. The
key names and the `tipo` values of the fields are fixed and stay exactly as
below, in Portuguese.

```json
"configuracao": {
  "lista_de_ligadas": { "como": "argumento", "nome": "--enabled" },
  "ferramentas": [
    { "nome": "search", "descricao": "what it does, in one line" }
  ],
  "campos": [
    {
      "chave": "depth",
      "tipo": "numero",
      "argumento": "--depth",
      "rotulo": "How many levels to go down",
      "ajuda": "Small text below the field.",
      "padrao": 3
    }
  ]
}
```

### The five field types

| `tipo` | The screen draws | The server receives |
|---|---|---|
| `texto` | a text box | `--key value` |
| `numero` | a number box | `--key 3` |
| `marcar` | a checkbox | `--key true` or `--key false` |
| `escolher` | a single-choice list | `--key option` |
| `varios` | several checkboxes | `--key a,b,c` |

`opcoes` is the list written by hand. `opcoes_de` asks the **program** to fill
it in: today there is one value, `"projetos"`, which brings the projects
registered in the app.

⚠️ **Without `argumento`, the value becomes `--{chave}`.** And a field whose
value your server does not know how to receive is a field that saves and goes
nowhere.

⚠️ **The choice is per project.** In project B you check some things, in C
others. Changing a field **rewrites the pointer immediately**, if the MCP is
already turned on there.

---

## 8 · Checking tools: the no. 1 trap of this category

Declaring `ferramentas` makes the screen **list** the tools.
Declaring `lista_de_ligadas` makes the screen **check and uncheck** each one.

**They are two things, and the second is not automatic.**

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **A server that declares `ferramentas` and does not declare
`lista_de_ligadas` shows the list WITHOUT the checkboxes — and that is right,
not a limitation to work around.** `--enabled` is an invention of **this
program**, not of the MCP protocol: an outside server that receives it dies on
the unknown argument, and the symptom is an MCP that connects and disappears
from the session, without an error.

Only declare `lista_de_ligadas` if **your** server knows how to read that
argument.

⚠️ **All checked sends an EMPTY list.** The program only passes the argument
when some tool was unchecked, and absence means "all". That is what makes a new
tool appear by itself, instead of disappearing for not being on an old list.

---

## 9 · The server itself

An MCP stdio server: it reads JSON-RPC from `stdin`, one message per line, and
answers on `stdout`. It must handle `initialize`, `notifications/initialized`,
`ping`, `tools/list` and `tools/call`.

The full example, in pure Python and without an SDK, is
`User data/MCPs/Outros projetos/servidor.py`.

Three things are required and easy to forget:

### ⚠️ 1 · `reconfigure(encoding='utf-8')` — the hardest defect to diagnose

```python
for stream in (sys.stdout, sys.stdin):
    try:
        stream.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass
```

Claude Code launches the process with stdout in the **console code page**
(cp1252 on Windows), which has no `≤`, `→` or `⚠️`. Without these lines, **the
handshake works and `tools/list` kills the process** — the server connects and
disappears, with no message anywhere.

### ⚠️ 2 · A tool error comes back as TEXT

```python
try:
    text = handler(args)
except Exception as e:
    text = 'Error in tool %s: %s' % (name, e)
```

An exception that escapes the loop brings down the whole server because of a
mistyped file name.

### ⚠️ 3 · `protocolVersion` in `initialize`

```python
{'protocolVersion': '2024-11-05',
 'capabilities': {'tools': {}},
 'serverInfo': {'name': 'my-mcp', 'version': '1.0.0'}}
```

### And one that is not required, but saves half an hour of investigation

**Each tool's description is what the model reads to decide whether to call
it.** If your MCP has a tool with the same name as another one already turned
on, it is the **description that breaks the tie** — not the name. Start the
description by saying *what* it answers about.

---

## 10 · When it does not work: symptom → cause

The program's messages may appear in Portuguese; they are quoted here as they
appear.

| Symptom | Likely cause |
|---|---|
| The item appears in the list but refuses to turn on | `mcp.json` is missing at the root, or it is not valid JSON |
| "está sem o campo obrigatório X" (is missing the required field X) | it is literal: field X is missing |
| "o campo nome diz A, mas a pasta se chama B" (the nome field says A, but the folder is called B) | rename one of the two |
| "aponta para X, que não existe dentro da pasta" (points to X, which does not exist inside the folder) | `args` points to a file that is not in the item's folder |
| Turned on, but the tools do not appear | a **new** assistant session must be opened; reopening the same one does not reconnect |
| Connects and disappears on `tools/list` | the `reconfigure(encoding='utf-8')` is missing |
| The tools disappear when you uncheck one | you declared `lista_de_ligadas` and the server does not understand the argument |
| Works on one machine and not on another | a machine path written in the manifest, instead of `${PASTA}` |
| "pede variáveis de ambiente que esta máquina não tem" (asks for environment variables this machine does not have) | create the variable and **reopen the program** |
| Everything answers empty | `pasta_do_programa` points to a folder that no longer exists: turn it off and on again |

---

## 11 · Before calling it done

- [ ] `mcp.json` at the root, with `nome` matching the folder name
- [ ] `Descrição.md` at the root, saying what it does and what it does **not** do
- [ ] No machine path in the manifest — only `${PASTA}`
- [ ] No password in the manifest — only `${VARIABLE_NAME}`
- [ ] `pasta_do_programa` left as `""`
- [ ] The `reconfigure(encoding='utf-8')` is in the server
- [ ] `tools/list` answers with the process alive, and the descriptions keep their accents
- [ ] No exception escapes the main loop
- [ ] `lista_de_ligadas` only declared if the server understands the argument
- [ ] Turning on in a test project copies the folder and writes the entry
- [ ] Turning on **keeps** the entries of the other MCPs in the same file
- [ ] Turning off removes the entry and deletes the copy
- [ ] The tools appear in a **new** assistant session
