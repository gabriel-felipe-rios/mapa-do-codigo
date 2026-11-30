# Cómo crear un MCP local (ejecuta un comando)

> **Este archivo es el contrato del tipo `comando`** — el MCP cuya carpeta **no
> tiene ningún servidor**: solo el manifiesto y la descripción. El servidor es
> un paquete de internet, descargado y ejecutado en el momento por `npx`, `uvx`,
> `bunx` o `docker`.
>
> Es el tipo de la inmensa mayoría de los MCPs ya hechos que encuentra por ahí.
>
> Los otros dos tienen archivo propio, al lado de este:
> **Como criar MCP local (código na pasta).md** — el servidor es suyo y vive en la carpeta;
> **Como criar MCP remoto (só endereço).md** — no hay ningún proceso local.

## Empiece por aquí

Un MCP de internet suele venir documentado así:

```json
{ "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/ruta"]
    } } }
```

Traer eso aquí es **traducir**, no copiar. El `mcp.json` de aquí **no tiene**
`command` ni `args` en el formato de destino: declara el `tipo`, y el programa
**deriva** el formato del registro. Queda así:

```json
{
  "nome": "Filesystem",
  "versao": "1",
  "descricao": "Lee y escribe archivos en una carpeta que usted elige.",
  "tipo": "comando",
  "comando": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"],
  "env": {},
  "pasta_do_programa": ""
}
```

---

## Las dos cosas que lo cambian todo, y que no valen para las otras categorías

> ### 1 · Activar **copia**, desactivar **borra**
>
> Incluso aquí, donde la carpeta está casi vacía. Activar copia el manifiesto y
> la descripción dentro del proyecto; desactivar quita el puntero **y borra la
> carpeta copiada**. Es la única categoría así — la copia de una **regla** o de
> una **instrucción base** queda en el proyecto para siempre, porque usted la
> edita.
>
> El freno: si la copia es **diferente** del molde, el programa pregunta antes
> de borrar.

> ### 2 · La pantalla de configuración es **opcional**
>
> Un `mcp.json` con los campos obligatorios y nada más es un MCP completo. El
> bloque `configuracao` existe para quien lo necesite — y un MCP de internet
> casi nunca lo necesita, por el motivo de la [parte 6](#6--marcar-herramientas-casi-nunca-se-puede-y-está-bien).

---

## Sumario

| Parte | Qué tiene |
|---|---|
| [1 · Qué es el tipo `comando`](#1--qué-es-el-tipo-comando) | y cuándo el tipo correcto es otro |
| [2 · El manifiesto](#2--el-manifiesto-mcpjson) | campo por campo |
| [3 · La prueba del PATH](#3--la-prueba-del-path) | el error que dice qué instalar |
| [4 · `${PASTA}`](#4--pasta-cuando-el-código-no-es-suyo) | cuando el código no es suyo |
| [5 · Contraseñas](#5--las-contraseñas-nunca-van-en-el-molde) | nunca van en el molde |
| [6 · Marcar herramientas](#6--marcar-herramientas-casi-nunca-se-puede-y-está-bien) | casi nunca se puede |
| [7 · La clave](#7--la-clave-el-nombre-en-minúsculas-con-guion) | el nombre en minúsculas, con guion |
| [8 · Síntomas y causas](#8--cuando-no-funciona-síntoma--causa) | cuando no funciona |
| [9 · Antes de darlo por terminado](#9--antes-de-darlo-por-terminado) | la lista de comprobación |

---

## 1 · Qué es el tipo `comando`

Un MCP cuya carpeta en la biblioteca es **solo el envoltorio**:

```
User data/MCPs/{Nombre de su MCP}/
├── mcp.json          ← obligatorio, en la raíz
└── Descrição.md      ← lo que muestra la biblioteca, y donde usted anota
                         de dónde vino y qué hace con sus datos
```

El servidor de verdad se descarga en el momento con el ejecutable que declare.

### Cuándo el tipo correcto es otro

| Si… | El tipo es |
|---|---|
| la carpeta solo tiene manifiesto y descripción; el servidor viene de `npx`/`uvx`/`docker` | **`comando`** — este archivo |
| el código del servidor está en su carpeta | `local` |
| no hay proceso local: usted habla con una dirección HTTP | `remoto` |

⚠️ **La diferencia entre `comando` y `local` es quién tiene el código, y solo
existe para VALIDAR.** En el registro los dos se convierten exactamente en lo
mismo (`{command, args, env}`). Declarar `comando` hace que el programa
compruebe que el ejecutable está en el **PATH**; declarar `local` hace que
compruebe que el archivo apuntado existe **dentro de la carpeta**. Cambiar uno
por el otro solo cambia qué error recibe usted cuando algo falta.

### ⚠️ Un MCP de internet es código de terceros que se ejecuta con sus privilegios

No hay sandbox. Antes de activar un paquete que usted no escribió, sepa de quién
es y qué lee. Anótelo en el `Descrição.md` — dentro de tres meses no se
acordará.

---

## 2 · El manifiesto `mcp.json`

Los nombres de los campos y los valores de `tipo` son nombres fijos del
programa y se mantienen exactamente como abajo, en portugués.

### Los campos comunes a los tres tipos

| Campo | Obligatorio | Qué es |
|---|---|---|
| `nome` | sí | debe **coincidir con el nombre de la carpeta**, letra por letra |
| `versao` | sí | texto libre — use la versión del paquete que fijó |
| `descricao` | sí | una frase, mostrada en la biblioteca |
| `tipo` | sí | `local`, `comando` o `remoto` — y solo esos tres |

### Los campos del tipo `comando`

| Campo | Obligatorio | Qué es |
|---|---|---|
| `comando` | sí | el ejecutable: `npx`, `uvx`, `bunx`, `docker`, `node`… |
| `args` | no | los argumentos, en orden |
| `env` | no | variables de entorno del proceso |
| `pasta_do_programa` | no | déjelo en `""`; lo rellena el programa |

⚠️ **Nunca escriba `command`, `url` ni `type` en el manifiesto.** Esos son los
nombres del formato **de destino**, y quien los escribe es el programa, a
partir del `tipo`.

### ⚠️ Fije la versión del paquete

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem@2025.8.21", "${PASTA}"]
```

Sin la versión, `npx -y` descarga la más nueva en cada sesión. El MCP cambia de
comportamiento solo, un día en que usted no tocó nada — y el `tools/list` puede
incluso cambiar de tamaño.

---

## 3 · La prueba del PATH

Al activarlo, el programa comprueba que el `comando` **existe en el PATH de esta
máquina**. Si no existe, se niega **antes de copiar nada** y dice qué instalar:

| Comando | Qué manda instalar el error |
|---|---|
| `npx`, `npm`, `node` | Node.js |
| `bunx` | Bun |
| `uvx`, `uv` | uv (`pip install uv`) |
| `docker` | Docker Desktop |
| `python`, `py` | Python, en el PATH |
| `deno` | Deno |
| cualquier otro | "instale el programa que proporciona ese comando, o escriba su ruta completa en el manifiesto" |

⚠️ **¿Lo instaló y sigue dando error? Cierre y vuelva a abrir Mapa do código.**
Un proceso que ya está en ejecución no ve un cambio de PATH hecho después de él.

⚠️ **La ruta completa funciona, pero ata el manifiesto a la máquina.** Si
escribe `"comando": "C:\\Program Files\\nodejs\\npx.cmd"`, el elemento deja de
funcionar en cualquier otra máquina — y el molde va a Git junto con el
proyecto. Prefiera arreglar el PATH.

---

## 4 · `${PASTA}` cuando el código no es suyo

`${PASTA}` se convierte en la **ruta absoluta de la copia dentro del proyecto**.
Aquí rara vez apunta a un archivo (no hay ninguno), y sirve para otra cosa:
decirle al servidor de terceros **en qué carpeta puede trabajar**.

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"]
```

⚠️ **No escriba una ruta de máquina en su lugar.** El destino de la copia es
configurable (Configuración → Servidores MCP), y **hoy hay dos carpetas de este
programa**, una con "- backup" en el nombre. Una ruta fija funciona en su
máquina, hoy, y se rompe en silencio cuando cambie cualquiera de las dos cosas.

Si el servidor de terceros necesita apuntar a una carpeta **fuera** del MCP —
la raíz de su proyecto, por ejemplo —, eso no sale de `${PASTA}`: declare un
campo de configuración del tipo `texto` (parte 7 del archivo del tipo `local`) y
deje que el usuario lo rellene por proyecto.

---

## 5 · Las contraseñas nunca van en el molde

⛔ **El molde nunca guarda contraseñas ni tokens.** Escriba
`${NOMBRE_DE_LA_VARIABLE}`, y el programa lo resuelve con la variable de entorno
del mismo nombre al grabar el registro.

```json
"env": { "GITHUB_TOKEN": "${MI_TOKEN_DE_GITHUB}" }
```

Este es el tipo en que la regla más muerde: un MCP de internet casi siempre pide
una clave de API, y su documentación normalmente muestra la clave escrita por
extenso en el ejemplo. **No la copie así.** El molde se copia dentro de todo
proyecto donde lo active, y los proyectos van a Git — un token escrito en el
manifiesto se filtra a todos ellos de una vez.

### Cómo crear la variable en Windows

1. Menú Inicio → escriba `variables de entorno` → **Editar las variables de
   entorno de esta cuenta**;
2. en **Variables de usuario**, haga clic en **Nueva…**;
3. **Nombre de la variable**: exactamente lo que está entre `${` y `}` en el
   manifiesto;
4. **Valor de la variable**: el token;
5. **Aceptar** en las dos ventanas.

⚠️ **Cierre y vuelva a abrir Mapa do código después.** Un proceso que ya está
en ejecución no ve una variable creada después de él.

Si la variable no existe al activarlo, el programa **se niega** y dice el
nombre de todas las que faltan. No graba el `${...}` crudo: eso daría un
servidor que falla en la sesión siguiente con un mensaje que no menciona
ninguna variable.

---

## 6 · Marcar herramientas: casi nunca se puede, y está bien

Puede declarar las herramientas de un MCP de terceros en el bloque
`configuracao`, y la pantalla las **lista**. Pero solo dibuja las **casillas**
para marcar si también declara cómo recibe el servidor la lista de las
activadas:

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **En un MCP de internet, casi nunca declare esto.** El `--enabled` es un
invento **de este programa**, no del protocolo MCP. Un servidor de terceros que
lo reciba muere en el argumento desconocido — y el síntoma es un MCP que se
conecta y **desaparece de la sesión**, sin ningún error, justo después de que
usted desmarque la primera herramienta.

Declarar solo `ferramentas`, sin `lista_de_ligadas`, es el camino correcto: la
pantalla muestra lo que expone ese servidor, sin prometer un control que no
existe.

Si el paquete tiene un argumento **propio** para eso (algunos lo tienen, con
otro nombre), entonces sí: ponga su nombre en `"nome"`.

---

## 7 · La clave: el nombre en minúsculas, con guion

La clave grabada en el archivo de registro es el nombre del elemento **en
minúsculas, con el espacio convertido en guion y sin tildes**:

| Nombre de la carpeta | Clave |
|---|---|
| `Filesystem` | `filesystem` |
| `Búsqueda en la Web` | `busqueda-en-la-web` |

**Es esa clave la que aparece en la dirección de la herramienta** para el
asistente externo (`mcp__filesystem__read_file`), y **no necesita** ser igual
al nombre que usa la documentación del paquete — la dirección es suya.

⚠️ Renombrar la carpeta después cambia la dirección de todas las herramientas,
y todo prompt que citaba la antigua deja de funcionar.

---

## 8 · Cuando no funciona: síntoma → causa

Los mensajes del programa pueden aparecer en portugués; se citan aquí tal como
aparecen.

| Síntoma | Causa probable |
|---|---|
| "não está no PATH desta máquina" (no está en el PATH de esta máquina) | instale lo que mandó el error, y **vuelva a abrir el programa** |
| Lo instaló, volvió a abrir, y sigue igual | el instalador no tocó el PATH del usuario; compruébelo en una terminal nueva |
| El elemento aparece en la lista pero se niega a activarse | falta el `mcp.json` en la raíz, o no es un JSON válido |
| "está sem o campo obrigatório X" (le falta el campo obligatorio X) | es literal: falta el campo X |
| "o campo nome diz A, mas a pasta se chama B" (el campo nome dice A, pero la carpeta se llama B) | renombre uno de los dos |
| Lo activó, pero las herramientas no aparecen | hay que abrir una sesión **nueva** del asistente |
| Funcionaba, y un día cambió solo | `npx -y` sin versión fijada descargó una versión nueva |
| Las herramientas desaparecen cuando desmarca una | declaró `lista_de_ligadas` en un servidor que no entiende el argumento |
| "pede variáveis de ambiente que esta máquina não tem" (pide variables de entorno que esta máquina no tiene) | cree la variable y **vuelva a abrir el programa** |
| La primera llamada tarda mucho | es la descarga del paquete; después queda en caché |

---

## 9 · Antes de darlo por terminado

- [ ] `mcp.json` en la raíz, con `nome` igual al nombre de la carpeta
- [ ] `Descrição.md` diciendo **de quién es el paquete** y a qué accede
- [ ] La versión del paquete está **fijada** en `args`
- [ ] Ninguna ruta de máquina en el manifiesto — ni en el `comando`
- [ ] Ninguna contraseña en el manifiesto — solo `${NOMBRE_DE_LA_VARIABLE}`
- [ ] `pasta_do_programa` dejado como `""`
- [ ] `lista_de_ligadas` **no** declarado (a menos que el paquete tenga ese argumento)
- [ ] Activarlo en un proyecto de prueba escribe la entrada y **conserva** las de los otros MCPs
- [ ] Desactivarlo quita la entrada y borra la copia
- [ ] Las herramientas aparecen en una sesión **nueva** del asistente
