# How to create a local MCP (runs a command)

> **This file is the contract of the `comando` type** — the MCP whose folder
> **has no server at all**: only the manifest and the description. The server is
> a package from the internet, downloaded and run on the spot by `npx`, `uvx`,
> `bunx` or `docker`.
>
> It is the type of the vast majority of ready-made MCPs you find out there.
>
> The other two have their own file, next to this one:
> **Como criar MCP local (código na pasta).md** — the server is yours and lives in the folder;
> **Como criar MCP remoto (só endereço).md** — there is no local process at all.

## Start here

An MCP from the internet usually comes documented like this:

```json
{ "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path"]
    } } }
```

Bringing that here is **translating**, not copying. The `mcp.json` here **has
no** `command` or `args` in the destination format: it declares the `tipo`, and
the program **derives** the registry format. It looks like this:

```json
{
  "nome": "Filesystem",
  "versao": "1",
  "descricao": "Reads and writes files in a folder you choose.",
  "tipo": "comando",
  "comando": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"],
  "env": {},
  "pasta_do_programa": ""
}
```

---

## The two things that change everything, and that do not apply to the other categories

> ### 1 · Turning on **copies**, turning off **deletes**
>
> Even here, where the folder is almost empty. Turning on copies the manifest
> and the description into the project; turning off removes the pointer **and
> deletes the copied folder**. It is the only category like this — the copy of a
> **rule** or of a **base instruction** stays in the project forever, because
> you edit it.
>
> The brake: if the copy is **different** from the template, the program asks
> before deleting.

> ### 2 · The configuration screen is **optional**
>
> An `mcp.json` with the required fields and nothing else is a complete MCP. The
> `configuracao` block exists for whoever needs it — and an MCP from the
> internet almost never does, for the reason in [part 6](#6--checking-tools-almost-never-possible-and-that-is-right).

---

## Contents

| Part | What it has |
|---|---|
| [1 · What the `comando` type is](#1--what-the-comando-type-is) | and when the right type is another |
| [2 · The manifest](#2--the-mcpjson-manifest) | field by field |
| [3 · The PATH test](#3--the-path-test) | the error that says what to install |
| [4 · `${PASTA}`](#4--pasta-when-the-code-is-not-yours) | when the code is not yours |
| [5 · Passwords](#5--passwords-never-go-in-the-template) | never go in the template |
| [6 · Checking tools](#6--checking-tools-almost-never-possible-and-that-is-right) | almost never possible |
| [7 · The key](#7--the-key-the-name-in-lowercase-with-hyphens) | the name in lowercase, with hyphens |
| [8 · Symptoms and causes](#8--when-it-does-not-work-symptom--cause) | when it does not work |
| [9 · Before calling it done](#9--before-calling-it-done) | the checklist |

---

## 1 · What the `comando` type is

An MCP whose folder in the library is **only the packaging**:

```
User data/MCPs/{Your MCP name}/
├── mcp.json          ← required, at the root
└── Descrição.md      ← what the library shows, and where you write down
                         where it came from and what it does with your data
```

The real server is downloaded on the spot by the executable you declare.

### When the right type is another

| If… | The type is |
|---|---|
| the folder only has the manifest and description; the server comes from `npx`/`uvx`/`docker` | **`comando`** — this file |
| the server code is in your folder | `local` |
| there is no local process: you talk to an HTTP address | `remoto` |

⚠️ **The difference between `comando` and `local` is who has the code, and it
only exists to VALIDATE.** In the registry both become exactly the same thing
(`{command, args, env}`). Declaring `comando` makes the program check that the
executable is on the **PATH**; declaring `local` makes it check that the file
pointed to exists **inside the folder**. Swapping one for the other only swaps
which error you get when something is missing.

### ⚠️ An MCP from the internet is third-party code running with your privileges

There is no sandbox. Before turning on a package you did not write, know who it
belongs to and what it reads. Write that down in `Descrição.md` — three months
from now you will not remember.

---

## 2 · The `mcp.json` manifest

The field names and the `tipo` values are fixed program names and stay exactly
as below, in Portuguese.

### The fields common to the three types

| Field | Required | What it is |
|---|---|---|
| `nome` | yes | must **match the folder name**, letter by letter |
| `versao` | yes | free text — use the package version you pinned |
| `descricao` | yes | one sentence, shown in the library |
| `tipo` | yes | `local`, `comando` or `remoto` — and only those three |

### The fields of the `comando` type

| Field | Required | What it is |
|---|---|---|
| `comando` | yes | the executable: `npx`, `uvx`, `bunx`, `docker`, `node`… |
| `args` | no | the arguments, in order |
| `env` | no | environment variables of the process |
| `pasta_do_programa` | no | leave it `""`; the program fills it in |

⚠️ **Never write `command`, `url` or `type` in the manifest.** Those are the
names of the **destination** format, and the program writes them, from `tipo`.

### ⚠️ Pin the package version

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem@2025.8.21", "${PASTA}"]
```

Without the version, `npx -y` downloads the newest one every session. The MCP
changes behavior by itself, on a day you touched nothing — and `tools/list` may
even change size.

---

## 3 · The PATH test

When turning it on, the program checks that the `comando` **exists on this
machine's PATH**. If it does not, it refuses **before copying anything** and
says what to install:

| Command | What the error says to install |
|---|---|
| `npx`, `npm`, `node` | Node.js |
| `bunx` | Bun |
| `uvx`, `uv` | uv (`pip install uv`) |
| `docker` | Docker Desktop |
| `python`, `py` | Python, on the PATH |
| `deno` | Deno |
| any other | "install the program that provides that command, or write its full path in the manifest" |

⚠️ **Installed it and still getting the error? Close and reopen Mapa do
código.** A process already running does not see a PATH change made after it.

⚠️ **A full path works, but ties the manifest to the machine.** If you write
`"comando": "C:\\Program Files\\nodejs\\npx.cmd"`, the item stops working on
any other machine — and the template goes to Git along with the project. Prefer
fixing the PATH.

---

## 4 · `${PASTA}` when the code is not yours

`${PASTA}` becomes the **absolute path of the copy inside the project**. Here it
rarely points to a file (there is none), and it serves another purpose: telling
the third-party server **which folder it can work in**.

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"]
```

⚠️ **Do not write a machine path in its place.** The copy's destination is
configurable (Settings → MCP servers), and **there are two folders of this
program today**, one with "- backup" in its name. A hard-coded path works on
your machine, today, and breaks silently when either of those two things
changes.

If the third-party server needs to point to a folder **outside** the MCP — your
project root, for example —, that does not come from `${PASTA}`: declare a
configuration field of type `texto` (part 7 of the `local` type file) and let
the user fill it in per project.

---

## 5 · Passwords never go in the template

⛔ **The template never stores a password or token.** Write
`${VARIABLE_NAME}`, and the program resolves it from the environment variable
with the same name when writing the registry.

```json
"env": { "GITHUB_TOKEN": "${MY_GITHUB_TOKEN}" }
```

This is the type where the rule bites hardest: an MCP from the internet almost
always asks for an API key, and its documentation usually shows the key written
out in the example. **Do not copy it like that.** The template is copied into
every project where you turn it on, and projects go to Git — a token written in
the manifest leaks to all of them at once.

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
says the name of all the ones missing. It does not write the raw `${...}`: that
would give a server that fails in the next session with a message that mentions
no variable at all.

---

## 6 · Checking tools: almost never possible, and that is right

You can declare a third-party MCP's tools in the `configuracao` block, and the
screen **lists** them. But it only draws the **checkboxes** if you also declare
how the server receives the list of turned-on ones:

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **In an MCP from the internet, almost never declare this.** `--enabled` is an
invention of **this program**, not of the MCP protocol. A third-party server
that receives it dies on the unknown argument — and the symptom is an MCP that
connects and **disappears from the session**, with no error anywhere, right
after you uncheck the first tool.

Declaring only `ferramentas`, without `lista_de_ligadas`, is the right way: the
screen shows what that server exposes, without promising a control that does
not exist.

If the package has its **own** argument for that (some do, with another name),
then yes: put its name in `"nome"`.

---

## 7 · The key: the name in lowercase, with hyphens

The key written to the registry file is the item's name **in lowercase, with
spaces turning into hyphens and accents dropped**:

| Folder name | Key |
|---|---|
| `Filesystem` | `filesystem` |
| `Web Search` | `web-search` |

**This key is what appears in the tool's address** for the external assistant
(`mcp__filesystem__read_file`), and it **does not need** to match the name the
package's documentation uses — the address is yours.

⚠️ Renaming the folder later changes the address of every tool, and every prompt
that mentioned the old one stops working.

---

## 8 · When it does not work: symptom → cause

The program's messages may appear in Portuguese; they are quoted here as they
appear.

| Symptom | Likely cause |
|---|---|
| "não está no PATH desta máquina" (is not on this machine's PATH) | install what the error said, and **reopen the program** |
| Installed, reopened, and it continues | the installer did not touch the user's PATH; check in a new terminal |
| The item appears in the list but refuses to turn on | `mcp.json` is missing at the root, or it is not valid JSON |
| "está sem o campo obrigatório X" (is missing the required field X) | it is literal: field X is missing |
| "o campo nome diz A, mas a pasta se chama B" (the nome field says A, but the folder is called B) | rename one of the two |
| Turned on, but the tools do not appear | a **new** assistant session must be opened |
| It worked, and one day changed by itself | `npx -y` without a pinned version downloaded a new version |
| The tools disappear when you uncheck one | you declared `lista_de_ligadas` on a server that does not understand the argument |
| "pede variáveis de ambiente que esta máquina não tem" (asks for environment variables this machine does not have) | create the variable and **reopen the program** |
| The first call takes very long | it is the package download; it stays cached afterwards |

---

## 9 · Before calling it done

- [ ] `mcp.json` at the root, with `nome` matching the folder name
- [ ] `Descrição.md` saying **who the package belongs to** and what it accesses
- [ ] The package version is **pinned** in `args`
- [ ] No machine path in the manifest — not even in `comando`
- [ ] No password in the manifest — only `${VARIABLE_NAME}`
- [ ] `pasta_do_programa` left as `""`
- [ ] `lista_de_ligadas` **not** declared (unless the package has that argument)
- [ ] Turning on in a test project writes the entry and **keeps** those of the other MCPs
- [ ] Turning off removes the entry and deletes the copy
- [ ] The tools appear in a **new** assistant session
