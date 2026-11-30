# How to create a remote MCP (address only)

> **This file is the contract of the `remoto` type** — the MCP that **runs no
> process at all on your machine**. The external assistant talks directly to an
> HTTP address, and the server is on someone else's computer.
>
> The other two have their own file, next to this one:
> **Como criar MCP local (código na pasta).md** — the server is yours and lives in the folder;
> **Como criar MCP local (roda um comando).md** — the server is downloaded on the spot.

## ⚠️ Read this before the rest

A remote MCP is the only one of the three in which **the data leaves your
machine**. Everything the assistant sends in a call — a code snippet, a file
name, a question — travels to a server that is not yours.

Two practical consequences:

- **write down in `Descrição.md` who that address belongs to** and what it
  receives. Three months from now you will not remember, and an address loose in
  a manifest does not tell that story;
- **use `https`.** An `http` address sends the authentication header in plain
  text over the network.

Nothing here blocks an address: the safeguard is this page.

---

## The two things that change everything, and that do not apply to the other categories

> ### 1 · Turning on **copies**, turning off **deletes**
>
> Even here, where the folder is only a manifest and a description. Turning on
> copies the folder into the project and writes the pointer; turning off removes
> the pointer **and deletes the copied folder**. It is the only category like
> this — the copy of a **rule** or of a **base instruction** stays in the
> project forever, because you edit it.
>
> The brake: if the copy is **different** from the template, the program asks
> before deleting.

> ### 2 · The configuration screen is **optional**
>
> An `mcp.json` with the required fields and nothing else is a complete MCP. And
> here the `configuracao` block is even less useful than in the other two: a
> remote server **receives no command line**. See
> [part 6](#6--configuration-and-checking-tools-almost-nonexistent-here).

---

## Contents

| Part | What it has |
|---|---|
| [1 · What the `remoto` type is](#1--what-the-remoto-type-is) | and when the right type is another |
| [2 · The manifest](#2--the-mcpjson-manifest) | field by field |
| [3 · Passwords](#3--passwords-the-strictest-rule-of-the-three-types) | the strictest rule of the three types |
| [4 · `${PASTA}`](#4--pasta-is-almost-useless-here) | almost useless here |
| [5 · The key](#5--the-key-the-name-in-lowercase-with-hyphens) | the name in lowercase, with hyphens |
| [6 · Configuration](#6--configuration-and-checking-tools-almost-nonexistent-here) | and checking tools |
| [7 · Symptoms and causes](#7--when-it-does-not-work-symptom--cause) | when it does not work |
| [8 · Before calling it done](#8--before-calling-it-done) | the checklist |

---

## 1 · What the `remoto` type is

An MCP whose folder in the library keeps **only the packaging**:

```
User data/MCPs/{Your MCP name}/
├── mcp.json          ← required, at the root
└── Descrição.md      ← who the address belongs to, what it receives, what it returns
```

There is no process, no `comando`, no `args`. What the program writes to the
registry is an address and, if there are any, headers.

### When the right type is another

| If… | The type is |
|---|---|
| there is no local process: only an HTTP address | **`remoto`** — this file |
| the server code is in your folder | `local` |
| the server is downloaded on the spot by `npx`/`uvx`/`docker` | `comando` |

⚠️ Many MCPs from the internet offer **both forms** — an `npx` package and a
hosted address. They are different items here: one `comando` and one `remoto`.
Do not mix the two sets of fields in a single manifest; `tipo` decides the whole
format.

---

## 2 · The `mcp.json` manifest

The field names and the `tipo` values are fixed program names and stay exactly
as below, in Portuguese.

### The fields common to the three types

| Field | Required | What it is |
|---|---|---|
| `nome` | yes | must **match the folder name**, letter by letter |
| `versao` | yes | free text |
| `descricao` | yes | one sentence, shown in the library |
| `tipo` | yes | `local`, `comando` or `remoto` — and only those three |

### The fields of the `remoto` type

| Field | Required | What it is |
|---|---|---|
| `transporte` | yes | `http` or `sse` — and only those two |
| `url` | yes | the address. Use `https` |
| `headers` | no | headers sent on each call |

### Full example

```json
{
  "nome": "Remote service",
  "versao": "1",
  "descricao": "Queries the company catalog. The data leaves this machine.",
  "tipo": "remoto",
  "transporte": "http",
  "url": "https://mcp.example.com/v1",
  "headers": { "Authorization": "Bearer ${MY_SERVICE_TOKEN}" }
}
```

⚠️ **Never write `command`, `args`, `type` or `env` in the manifest.** The
registry format is **derived from `tipo`**: the program builds `{type, url,
headers}` by itself. Writing `type` by hand would create a second format for it
to understand — and a manifest that says `remoto` and writes `command` could not
be refused in a meaningful way.

⚠️ **`transporte` is not `type`.** The field name here is `transporte`; `type` is
the name it gets **in the registry**, and the program is the one that writes it.

---

## 3 · Passwords: the strictest rule of the three types

⛔ **The program REFUSES a remote manifest with a password written out.** It is
not a warning: it does not turn it on.

The check is by **header name** — `Authorization`, `X-Api-Key`, `Proxy-Token`,
any one containing `authorization`, `api-key`, `apikey`, `token`, `secret`,
`password`, `senha` or `bearer`. If the value has anything that does not come
from a `${...}` (outside the `Bearer`/`Basic`/`Token` prefix), it is refused.

| Value | Accepted? |
|---|---|
| `"Bearer ${MY_TOKEN}"` | ✅ |
| `"${MY_TOKEN}"` | ✅ |
| `"Bearer sk-abc123"` | ❌ refused |
| `"sk-abc123"` | ❌ refused |

⚠️ **The check is by the header NAME, not by the value looking like a password.**
A token is a sequence of characters like any other, and no heuristic on the
value tells a secret from a public id. Consequence: a header with an unusual
name **passes** with a literal value — and keeping passwords out of it is your
responsibility.

The reason for the strictness is concrete: **the template is copied into every
project where you turn it on, and projects go to Git.** A token written in the
manifest leaks to all of them at once, and a remote address is exactly the case
where the token is worth something to whoever finds it.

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
registry: that would give a server that answers 401 in the next session, with a
message that mentions no variable at all.

### ⚠️ The resolved value STAYS in the registry file

The `${...}` protects the **template**, which is what you version. The project's
registry file (`.mcp.json` or equivalent) receives the token **already
resolved** — it needs it, so the assistant can authenticate. Put that file in
the project's `.gitignore`.

---

## 4 · `${PASTA}` is almost useless here

`${PASTA}` becomes the absolute path of the copy inside the project, and it is
also resolved in `url` and `headers`. But **a remote server has no way to use a
path on your machine** — it is on another computer.

If you catch yourself wanting `${PASTA}` in a remote manifest, the right type is
probably another one.

⚠️ **And do not write a machine path in its place**, for the same reason as in
the other two types: **there are two folders of this program today**, one with
"- backup" in its name, and the template must survive both.

---

## 5 · The key: the name in lowercase, with hyphens

The key written to the registry file is the item's name **in lowercase, with
spaces turning into hyphens and accents dropped**:

| Folder name | Key |
|---|---|
| `Remote service` | `remote-service` |
| `Catálogo da Empresa` | `catalogo-da-empresa` |

**This key is what appears in the tool's address** for the external assistant
(`mcp__remote-service__search`).

⚠️ Renaming the folder later changes the address of every tool, and every prompt
that mentioned the old one stops working.

---

## 6 · Configuration and checking tools: almost nonexistent here

The `configuracao` block is optional in any type, and in this one it is even
less useful:

⚠️ **A remote server RECEIVES NO COMMAND-LINE ARGUMENT.** There is no local
process to receive it. That is why the program **does not add** the fields'
`--argument`s or the tools' `--enabled` to a remote item — they would be written
in a place nobody reads.

What still makes sense to declare:

- **`ferramentas`**, only so the screen **lists** what that address exposes. It
  is documentation for you, to remember what you turned on;
- **nothing else**. `campos` and `lista_de_ligadas` in a remote item save the
  choice and go nowhere.

If the remote service has options, they go in the `url` (as parameters) or in
the `headers` — and then they are fixed in the manifest, not chosen per project.

---

## 7 · When it does not work: symptom → cause

The program's messages may appear in Portuguese; they are quoted here as they
appear.

| Symptom | Likely cause |
|---|---|
| "tem o valor escrito por extenso" (has the value written out) | a literal password in a header: replace it with `${VARIABLE_NAME}` |
| "está sem o campo url" (is missing the url field) | it is literal: the field is missing, or it is empty |
| "o campo transporte diz X" (the transporte field says X) | only `http` and `sse` are accepted |
| "está sem o campo obrigatório tipo" (is missing the required tipo field) | `"tipo": "remoto"` is missing |
| "o campo nome diz A, mas a pasta se chama B" (the nome field says A, but the folder is called B) | rename one of the two |
| "pede variáveis de ambiente que esta máquina não tem" (asks for environment variables this machine does not have) | create the variable and **reopen the program** |
| Turned on, but the tools do not appear | a **new** assistant session must be opened |
| The assistant complains about authentication (401/403) | the variable exists but the value is wrong, or the token expired |
| Checked/unchecked a tool and nothing changed | that is expected: a remote item does not receive the list (part 6) |
| Works one day and not the next | it is a third-party service — it may be down |

---

## 8 · Before calling it done

- [ ] `mcp.json` at the root, with `nome` matching the folder name
- [ ] `Descrição.md` saying **who the address belongs to** and what leaves this machine
- [ ] The `url` is `https`
- [ ] No password in the manifest — only `${VARIABLE_NAME}`
- [ ] The project's registry file is in its `.gitignore`
- [ ] No `command`, `args`, `env` or `type` written in the manifest
- [ ] Neither `campos` nor `lista_de_ligadas` declared (they do not reach the server)
- [ ] Turning on in a test project writes the entry and **keeps** those of the other MCPs
- [ ] Turning off removes the entry and deletes the copy
- [ ] The tools appear in a **new** assistant session
