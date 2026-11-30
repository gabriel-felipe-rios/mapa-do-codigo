# Cómo crear un MCP local (código en la carpeta)

> **Este archivo es el contrato del tipo `local`** — el MCP cuyo servidor vive
> dentro de la propia carpeta del elemento y va con él cuando lo activa en un
> proyecto.
>
> Los otros dos tipos tienen archivo propio, al lado de este:
> **Como criar MCP local (roda um comando).md** — la carpeta solo tiene el
> manifiesto y el servidor se descarga en el momento con `npx`/`docker`;
> **Como criar MCP remoto (só endereço).md** — no hay ningún código local.
>
> No hay sandbox: un MCP activado se ejecuta con sus privilegios y puede hacer lo
> que usted puede. La contención es esta página.

## Las dos cosas que lo cambian todo, y que no valen para las otras categorías

> ### 1 · Activar **copia**, desactivar **borra**
>
> Skills, comandos y agentes también se copian; pero la copia de una **regla** o
> de una **instrucción base** queda en el proyecto para siempre, porque usted la
> edita. La de un MCP **no queda**: desactivar quita el puntero **y borra la
> carpeta copiada**. Es la única categoría así.
>
> El freno: si la copia es **diferente** del molde de la biblioteca, el programa
> pregunta antes de borrar. Si quiere editar un MCP, edite el **molde**, en
> `User data/MCPs/`, y vuelva a activarlo.

> ### 2 · La pantalla de configuración es **opcional**
>
> Un `mcp.json` con los cuatro campos obligatorios y nada más es un MCP
> completo. Se activa, se desactiva y funciona. El bloque `configuracao` existe
> para quien lo necesite — la mayoría de los MCPs de internet no lo necesita.

---

## Sumario

| Parte | Qué tiene |
|---|---|
| [1 · Qué es un MCP local](#1--qué-es-un-mcp-local) | y cuándo el tipo correcto es otro |
| [2 · La carpeta](#2--la-carpeta) | lo que debe estar dentro |
| [3 · El manifiesto](#3--el-manifiesto-mcpjson) | campo por campo |
| [4 · `${PASTA}`](#4--pasta-y-por-qué-una-ruta-de-máquina-se-rompe) | y por qué una ruta de máquina se rompe |
| [5 · Contraseñas](#5--las-contraseñas-nunca-van-en-el-molde) | nunca van en el molde |
| [6 · La clave](#6--la-clave-el-nombre-en-minúsculas-con-guion) | el nombre en minúsculas, con guion |
| [7 · El bloque de configuración](#7--el-bloque-de-configuración-opcional) | opcional |
| [8 · Marcar herramientas](#8--marcar-herramientas-la-trampa-n-1-de-esta-categoría) | la trampa n.º 1 |
| [9 · El servidor](#9--el-servidor-en-sí) | lo que necesita hacer |
| [10 · Síntomas y causas](#10--cuando-no-funciona-síntoma--causa) | cuando no funciona |
| [11 · Antes de darlo por terminado](#11--antes-de-darlo-por-terminado) | la lista de comprobación |

---

## 1 · Qué es un MCP local

Un servidor MCP cuyo **código está en la carpeta del elemento**. Cuando lo
activa, la carpeta entera se copia dentro del proyecto y el puntero registrado
apunta a esa copia.

El ejemplo ya hecho es **Outros projetos**, en `User data/MCPs/Outros projetos/`:
Python puro, sin SDK, sin ninguna dependencia aparte de la biblioteca estándar.

### Cuándo el tipo correcto es otro

| Si… | El tipo es |
|---|---|
| el código del servidor está en su carpeta | **`local`** — este archivo |
| la carpeta solo tiene el manifiesto y el servidor viene de `npx`/`uvx`/`docker` | `comando` |
| no hay código local: usted habla con una dirección HTTP | `remoto` |

⚠️ **La diferencia entre `local` y `comando` es quién tiene el código, y solo
existe para VALIDAR.** En el registro los dos se convierten exactamente en lo
mismo. Declarar `local` hace que el programa compruebe que el archivo apuntado
existe en la carpeta; declarar `comando` hace que compruebe que el ejecutable
existe en el PATH. Cambiar uno por el otro no rompe nada hoy — solo cambia qué
error recibe usted cuando algo falta.

---

## 2 · La carpeta

Una carpeta en `User data/MCPs/` **es un MCP si tiene `mcp.json` en la raíz**.
Sin ese archivo aparece en la lista pero se niega a activarse, y lo dice.

Es la misma regla del `extensao.json` de las extensiones y del `plugin.json` de
los plugins — no un tercer invento.

```
User data/MCPs/{Nombre de su MCP}/
├── mcp.json          ← obligatorio, en la raíz
├── Descrição.md      ← lo que muestra la biblioteca en la tarjeta
└── servidor.py       ← y lo que más necesite su servidor
```

El nombre de la carpeta es el nombre del elemento, y va **por extenso** al
destino: `Outros projetos` sigue siendo `Outros projetos` dentro del proyecto,
con espacio y mayúscula. (Skills y comandos se convierten en slug porque el
asistente los descubre por nombre de carpeta; un MCP no se descubre — el
puntero guarda la ruta.)

⚠️ **`__pycache__`, `.git`, `node_modules` y `.venv` no van junto en la
copia.** No cuente con ellos del otro lado.

---

## 3 · El manifiesto `mcp.json`

Los nombres de los campos y los valores de `tipo` son nombres fijos del
programa y se mantienen exactamente como abajo, en portugués.

### Los campos comunes a los tres tipos

| Campo | Obligatorio | Qué es |
|---|---|---|
| `nome` | sí | debe **coincidir con el nombre de la carpeta**, letra por letra |
| `versao` | sí | texto libre |
| `descricao` | sí | una frase, mostrada en la biblioteca |
| `tipo` | sí | `local`, `comando` o `remoto` — y solo esos tres |

### Los campos del tipo `local`

| Campo | Obligatorio | Qué es |
|---|---|---|
| `comando` | sí | el ejecutable que lanza el servidor (`python`, `node`…) |
| `args` | sí | la línea de comandos. **Al menos un elemento debe tener `${PASTA}`** |
| `env` | no | variables de entorno del proceso |
| `pasta_do_programa` | no | déjelo en `""`; lo rellena el programa (vea más abajo) |

⚠️ **Nunca escriba `command`, `url` ni `type` en el manifiesto.** El formato del
registro se **deriva del `tipo`** — el programa monta `{command, args, env}`
solo. Un manifiesto que dice `remoto` y escribe `command` no podría rechazarse
con sentido, y por eso esos nombres simplemente no existen aquí.

### Ejemplo completo, mínimo

```json
{
  "nome": "Mi MCP",
  "versao": "1",
  "descricao": "Una frase que diga qué responde.",
  "tipo": "local",
  "comando": "python",
  "args": ["${PASTA}/servidor.py"],
  "env": {},
  "pasta_do_programa": ""
}
```

### `pasta_do_programa` — el campo que rellena el PROGRAMA

Nace `""` en el molde y recibe, **en la copia**, la ruta de la instalación del
Asistente de Código. Es por él que un servidor autocontenido encuentra los
datos que generó el programa.

⚠️ **No lo rellene a mano.** El molde va a Git, y una ruta de máquina escrita en
él se rompe la primera vez que la carpeta del programa cambia de lugar — y **hoy
hay dos carpetas de este programa**, una con "- backup" en el nombre.

⚠️ Si mueve la carpeta del programa después de activarlo, el servidor tiene que
decirlo en la respuesta ("el programa ya no está en X; desactive y vuelva a
activar este MCP"). Sin esa frase el síntoma es "las herramientas respondieron
vacío", y la investigación lleva media hora.

---

## 4 · `${PASTA}`, y por qué una ruta de máquina se rompe

`${PASTA}` se convierte en la **ruta absoluta de la copia dentro del proyecto**
— nunca la del molde.

```json
"args": ["${PASTA}/servidor.py", "--config", "${PASTA}/config.json"]
```

Existe porque **el manifiesto no puede tener una ruta de máquina escrita
dentro**. Dos razones, y la segunda es la que muerde:

1. el destino de la copia es configurable (Configuración → Servidores MCP), así
   que ni el programa sabe la ruta antes de copiar;
2. **hoy hay dos carpetas de este programa**, y el molde tiene que sobrevivir a
   las dos.

Una ruta fija funciona en su máquina, hoy, y se rompe en silencio el día en que
cambie cualquiera de las dos cosas — el servidor simplemente no arranca, y el
MCP desaparece de la sesión sin ningún error.

---

## 5 · Las contraseñas nunca van en el molde

⛔ **El molde nunca guarda contraseñas ni tokens.** Escriba
`${NOMBRE_DE_LA_VARIABLE}`, y el programa lo resuelve con la variable de entorno
del mismo nombre al grabar el registro.

```json
"env": { "MI_CLAVE": "${MI_CLAVE_DE_LA_API}" }
```

El motivo es concreto: **el molde se copia dentro de todo proyecto donde lo
active, y los proyectos van a Git**. Un token escrito en el manifiesto se
filtra a todos ellos de una vez.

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
nombre de todas las que faltan. No graba el `${...}` crudo en el registro: eso
daría un servidor que falla en la sesión siguiente con un mensaje que no
menciona ninguna variable.

---

## 6 · La clave: el nombre en minúsculas, con guion

La clave grabada en el archivo de registro es el nombre del elemento **en
minúsculas, con el espacio convertido en guion y sin tildes**:

| Nombre de la carpeta | Clave |
|---|---|
| `Outros projetos` | `outros-projetos` |
| `Consulta à API` | `consulta-a-api` |

**Es esa clave la que aparece en la dirección de la herramienta** para el
asistente externo:

```
mcp__outros-projetos__ler_arquivo
```

⚠️ Consecuencia: **renombrar la carpeta después cambia la dirección de todas
las herramientas**, y todo prompt que citaba la dirección antigua deja de
funcionar. Elija el nombre antes de escribir un prompt que dependa de él.

---

## 7 · El bloque de configuración (opcional)

**La ausencia es lo normal.** Sin este bloque, el elemento se activa y se
desactiva, y la pestaña Archivos muestra su ficha y los archivos de la carpeta.
Eso no es un elemento incompleto — es el caso de la mayoría de los MCPs.

Con él, usted obtiene una pestaña **Configuración** dentro de la tarjeta, **por
proyecto**. Los nombres de las claves y los valores de `tipo` de los campos son
fijos y se mantienen exactamente como abajo, en portugués.

```json
"configuracao": {
  "lista_de_ligadas": { "como": "argumento", "nome": "--enabled" },
  "ferramentas": [
    { "nome": "buscar", "descricao": "qué hace, en una línea" }
  ],
  "campos": [
    {
      "chave": "profundidad",
      "tipo": "numero",
      "argumento": "--profundidad",
      "rotulo": "Cuántos niveles bajar",
      "ajuda": "Texto pequeño debajo del campo.",
      "padrao": 3
    }
  ]
}
```

### Los cinco tipos de campo

| `tipo` | La pantalla dibuja | El servidor recibe |
|---|---|---|
| `texto` | una caja de texto | `--clave valor` |
| `numero` | una caja numérica | `--clave 3` |
| `marcar` | una casilla | `--clave true` o `--clave false` |
| `escolher` | una lista de elección única | `--clave opcion` |
| `varios` | varias casillas | `--clave a,b,c` |

`opcoes` es la lista escrita a mano. `opcoes_de` pide al **programa** que la
rellene: hoy hay un valor, `"projetos"`, que trae los proyectos registrados en
la app.

⚠️ **Sin `argumento`, el valor se convierte en `--{chave}`.** Y un campo cuyo
valor su servidor no sabe recibir es un campo que se graba y no llega a ningún
lugar.

⚠️ **La elección es por proyecto.** En el proyecto B usted marca unas cosas, en
el C otras. Cambiar un campo **reescribe el puntero al instante**, si el MCP ya
está activado allí.

---

## 8 · Marcar herramientas: la trampa n.º 1 de esta categoría

Declarar `ferramentas` hace que la pantalla **liste** las herramientas.
Declarar `lista_de_ligadas` hace que la pantalla **marque y desmarque** cada una.

**Son dos cosas, y la segunda no es automática.**

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **Un servidor que declara `ferramentas` y no declara `lista_de_ligadas`
muestra la lista SIN las casillas — y eso es lo correcto, no una limitación que
haya que esquivar.** El `--enabled` es un invento **de este programa**, no del
protocolo MCP: un servidor de fuera que lo reciba muere en el argumento
desconocido, y el síntoma es un MCP que se conecta y desaparece de la sesión,
sin error.

Declare `lista_de_ligadas` solo si **su** servidor sabe leer ese argumento.

⚠️ **Todas marcadas manda la lista VACÍA.** El programa solo pasa el argumento
cuando alguna fue desmarcada, y la ausencia quiere decir "todas". Eso es lo que
hace que una herramienta nueva aparezca sola, en vez de desaparecer por no estar
en una lista vieja.

---

## 9 · El servidor en sí

Un servidor MCP stdio: lee JSON-RPC de `stdin`, un mensaje por línea, y responde
por `stdout`. Debe tratar `initialize`, `notifications/initialized`, `ping`,
`tools/list` y `tools/call`.

El ejemplo completo, en Python puro y sin SDK, es
`User data/MCPs/Outros projetos/servidor.py`.

Tres cosas son obligatorias y fáciles de olvidar:

### ⚠️ 1 · `reconfigure(encoding='utf-8')` — el defecto más difícil de diagnosticar

```python
for flujo in (sys.stdout, sys.stdin):
    try:
        flujo.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass
```

Claude Code lanza el proceso con el stdout en el **code page de la consola**
(cp1252 en Windows), que no tiene `≤`, `→` ni `⚠️`. Sin estas líneas, **el
handshake funciona y el `tools/list` mata el proceso** — el servidor se conecta y
desaparece, sin ningún mensaje.

### ⚠️ 2 · Un error de herramienta vuelve como TEXTO

```python
try:
    texto = handler(args)
except Exception as e:
    texto = 'Error en la herramienta %s: %s' % (nombre, e)
```

Una excepción que escapa del bucle tira abajo el servidor entero por culpa de un
nombre de archivo mal escrito.

### ⚠️ 3 · `protocolVersion` en el `initialize`

```python
{'protocolVersion': '2024-11-05',
 'capabilities': {'tools': {}},
 'serverInfo': {'name': 'mi-mcp', 'version': '1.0.0'}}
```

### Y una que no es obligatoria, pero ahorra media hora de investigación

**La descripción de cada herramienta es lo que lee el modelo para decidir si la
llama.** Si su MCP tiene una herramienta con el mismo nombre que otra ya
activada, es la **descripción la que desempata** — no el nombre. Empiece la
descripción diciendo *sobre qué* responde.

---

## 10 · Cuando no funciona: síntoma → causa

Los mensajes del programa pueden aparecer en portugués; se citan aquí tal como
aparecen.

| Síntoma | Causa probable |
|---|---|
| El elemento aparece en la lista pero se niega a activarse | falta el `mcp.json` en la raíz, o no es un JSON válido |
| "está sem o campo obrigatório X" (le falta el campo obligatorio X) | es literal: falta el campo X |
| "o campo nome diz A, mas a pasta se chama B" (el campo nome dice A, pero la carpeta se llama B) | renombre uno de los dos |
| "aponta para X, que não existe dentro da pasta" (apunta a X, que no existe dentro de la carpeta) | el `args` apunta a un archivo que no está en la carpeta del elemento |
| Lo activó, pero las herramientas no aparecen | hay que abrir una sesión **nueva** del asistente; reabrir la misma no reconecta |
| Se conecta y desaparece en el `tools/list` | falta el `reconfigure(encoding='utf-8')` |
| Las herramientas desaparecen cuando desmarca una | declaró `lista_de_ligadas` y el servidor no entiende el argumento |
| Funciona en una máquina y no en otra | ruta de máquina escrita en el manifiesto, en lugar de `${PASTA}` |
| "pede variáveis de ambiente que esta máquina não tem" (pide variables de entorno que esta máquina no tiene) | cree la variable y **vuelva a abrir el programa** |
| Todo responde vacío | el `pasta_do_programa` apunta a una carpeta que ya no existe: desactívelo y vuelva a activarlo |

---

## 11 · Antes de darlo por terminado

- [ ] `mcp.json` en la raíz, con `nome` igual al nombre de la carpeta
- [ ] `Descrição.md` en la raíz, diciendo qué hace y qué **no** hace
- [ ] Ninguna ruta de máquina en el manifiesto — solo `${PASTA}`
- [ ] Ninguna contraseña en el manifiesto — solo `${NOMBRE_DE_LA_VARIABLE}`
- [ ] `pasta_do_programa` dejado como `""`
- [ ] El `reconfigure(encoding='utf-8')` está en el servidor
- [ ] `tools/list` responde con el proceso vivo, y las descripciones conservan las tildes
- [ ] Ninguna excepción escapa del bucle principal
- [ ] `lista_de_ligadas` solo declarado si el servidor entiende el argumento
- [ ] Activarlo en un proyecto de prueba copia la carpeta y escribe la entrada
- [ ] Activarlo **conserva** las entradas de los otros MCPs en el mismo archivo
- [ ] Desactivarlo quita la entrada y borra la copia
- [ ] Las herramientas aparecen en una sesión **nueva** del asistente
