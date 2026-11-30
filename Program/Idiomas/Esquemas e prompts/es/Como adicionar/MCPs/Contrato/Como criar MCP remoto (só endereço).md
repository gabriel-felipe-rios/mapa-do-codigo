# Cómo crear un MCP remoto (solo dirección)

> **Este archivo es el contrato del tipo `remoto`** — el MCP que **no ejecuta
> ningún proceso en su máquina**. El asistente externo habla directamente con
> una dirección HTTP, y el servidor está en el ordenador de otra persona.
>
> Los otros dos tienen archivo propio, al lado de este:
> **Como criar MCP local (código na pasta).md** — el servidor es suyo y vive en la carpeta;
> **Como criar MCP local (roda um comando).md** — el servidor se descarga en el momento.

## ⚠️ Lea esto antes que el resto

Un MCP remoto es el único de los tres en que **los datos salen de su máquina**.
Todo lo que el asistente mande en una llamada — fragmento de código, nombre de
archivo, pregunta — viaja a un servidor que no es suyo.

Dos consecuencias prácticas:

- **anote en `Descrição.md` de quién es esa dirección** y qué recibe. Dentro de
  tres meses no se acordará, y una dirección suelta en un manifiesto no cuenta
  esa historia;
- **use `https`.** Una dirección `http` manda el encabezado de autenticación en
  texto abierto por la red.

Nada aquí bloquea una dirección: la contención es esta página.

---

## Las dos cosas que lo cambian todo, y que no valen para las otras categorías

> ### 1 · Activar **copia**, desactivar **borra**
>
> Incluso aquí, donde la carpeta es solo manifiesto y descripción. Activar copia
> la carpeta dentro del proyecto y escribe el puntero; desactivar quita el
> puntero **y borra la carpeta copiada**. Es la única categoría así — la copia
> de una **regla** o de una **instrucción base** queda en el proyecto para
> siempre, porque usted la edita.
>
> El freno: si la copia es **diferente** del molde, el programa pregunta antes
> de borrar.

> ### 2 · La pantalla de configuración es **opcional**
>
> Un `mcp.json` con los campos obligatorios y nada más es un MCP completo. Y
> aquí el bloque `configuracao` sirve todavía menos que en los otros dos: un
> servidor remoto **no recibe línea de comandos**. Vea la
> [parte 6](#6--configuración-y-marcar-herramientas-aquí-casi-no-existe).

---

## Sumario

| Parte | Qué tiene |
|---|---|
| [1 · Qué es el tipo `remoto`](#1--qué-es-el-tipo-remoto) | y cuándo el tipo correcto es otro |
| [2 · El manifiesto](#2--el-manifiesto-mcpjson) | campo por campo |
| [3 · Contraseñas](#3--contraseñas-la-regla-más-dura-de-los-tres-tipos) | la regla más dura de los tres tipos |
| [4 · `${PASTA}`](#4--pasta-aquí-casi-no-sirve) | aquí casi no sirve |
| [5 · La clave](#5--la-clave-el-nombre-en-minúsculas-con-guion) | el nombre en minúsculas, con guion |
| [6 · Configuración](#6--configuración-y-marcar-herramientas-aquí-casi-no-existe) | y marcar herramientas |
| [7 · Síntomas y causas](#7--cuando-no-funciona-síntoma--causa) | cuando no funciona |
| [8 · Antes de darlo por terminado](#8--antes-de-darlo-por-terminado) | la lista de comprobación |

---

## 1 · Qué es el tipo `remoto`

Un MCP cuya carpeta en la biblioteca guarda **solo el envoltorio**:

```
User data/MCPs/{Nombre de su MCP}/
├── mcp.json          ← obligatorio, en la raíz
└── Descrição.md      ← de quién es la dirección, qué recibe, qué devuelve
```

No hay proceso, no hay `comando`, no hay `args`. Lo que el programa graba en el
registro es una dirección y, si los hay, encabezados.

### Cuándo el tipo correcto es otro

| Si… | El tipo es |
|---|---|
| no hay proceso local: solo una dirección HTTP | **`remoto`** — este archivo |
| el código del servidor está en su carpeta | `local` |
| el servidor se descarga en el momento con `npx`/`uvx`/`docker` | `comando` |

⚠️ Muchos MCPs de internet ofrecen **las dos formas** — un paquete `npx` y una
dirección alojada. Aquí son elementos distintos: uno `comando` y uno `remoto`.
No mezcle los dos conjuntos de campos en un solo manifiesto; el `tipo` decide
el formato entero.

---

## 2 · El manifiesto `mcp.json`

Los nombres de los campos y los valores de `tipo` son nombres fijos del
programa y se mantienen exactamente como abajo, en portugués.

### Los campos comunes a los tres tipos

| Campo | Obligatorio | Qué es |
|---|---|---|
| `nome` | sí | debe **coincidir con el nombre de la carpeta**, letra por letra |
| `versao` | sí | texto libre |
| `descricao` | sí | una frase, mostrada en la biblioteca |
| `tipo` | sí | `local`, `comando` o `remoto` — y solo esos tres |

### Los campos del tipo `remoto`

| Campo | Obligatorio | Qué es |
|---|---|---|
| `transporte` | sí | `http` o `sse` — y solo esos dos |
| `url` | sí | la dirección. Use `https` |
| `headers` | no | encabezados enviados en cada llamada |

### Ejemplo completo

```json
{
  "nome": "Servicio remoto",
  "versao": "1",
  "descricao": "Consulta el catálogo de la empresa. Los datos salen de esta máquina.",
  "tipo": "remoto",
  "transporte": "http",
  "url": "https://mcp.ejemplo.com/v1",
  "headers": { "Authorization": "Bearer ${MI_TOKEN_DEL_SERVICIO}" }
}
```

⚠️ **Nunca escriba `command`, `args`, `type` ni `env` en el manifiesto.** El
formato del registro se **deriva del `tipo`**: el programa monta `{type, url,
headers}` solo. Escribir `type` a mano crearía un segundo formato que tendría
que entender — y un manifiesto que dice `remoto` y escribe `command` no podría
rechazarse con sentido.

⚠️ **`transporte` no es `type`.** El nombre del campo aquí es `transporte`;
`type` es el nombre que recibe **en el registro**, y quien lo escribe es el
programa.

---

## 3 · Contraseñas: la regla más dura de los tres tipos

⛔ **El programa RECHAZA un manifiesto remoto con una contraseña escrita por
extenso.** No es un aviso: no lo activa.

La comprobación es por el **nombre del encabezado** — `Authorization`,
`X-Api-Key`, `Proxy-Token`, cualquiera que contenga `authorization`, `api-key`,
`apikey`, `token`, `secret`, `password`, `senha` o `bearer`. Si el valor tiene
cualquier cosa que no venga de un `${...}` (fuera del prefijo
`Bearer`/`Basic`/`Token`), se rechaza.

| Valor | ¿Aceptado? |
|---|---|
| `"Bearer ${MI_TOKEN}"` | ✅ |
| `"${MI_TOKEN}"` | ✅ |
| `"Bearer sk-abc123"` | ❌ rechazado |
| `"sk-abc123"` | ❌ rechazado |

⚠️ **La comprobación es por el NOMBRE del encabezado, no porque el valor parezca
una contraseña.** Un token es una secuencia de caracteres como cualquier otra, y
ninguna heurística sobre el valor distingue un secreto de un id público.
Consecuencia: un encabezado con un nombre poco común **pasa** con un valor
literal — y la responsabilidad de no poner contraseñas en él es suya.

El motivo de la dureza es concreto: **el molde se copia dentro de todo proyecto
donde lo active, y los proyectos van a Git.** Un token escrito en el manifiesto
se filtra a todos ellos de una vez, y una dirección remota es justamente el
caso en que el token vale algo para quien lo encuentre.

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
daría un servidor que responde 401 en la sesión siguiente, con un mensaje que
no menciona ninguna variable.

### ⚠️ El valor resuelto QUEDA en el archivo de registro

El `${...}` protege el **molde**, que es lo que usted versiona. El archivo de
registro del proyecto (`.mcp.json` o equivalente) recibe el token **ya
resuelto** — lo necesita para que el asistente pueda autenticarse. Ponga ese
archivo en el `.gitignore` del proyecto.

---

## 4 · `${PASTA}` aquí casi no sirve

`${PASTA}` se convierte en la ruta absoluta de la copia dentro del proyecto, y
también se resuelve en la `url` y en los `headers`. Pero **un servidor remoto
no tiene cómo usar una ruta de su máquina** — está en otro ordenador.

Si se sorprende queriendo `${PASTA}` en un manifiesto remoto, probablemente el
tipo correcto es otro.

⚠️ **Y no escriba una ruta de máquina en su lugar**, por el mismo motivo que en
los otros dos tipos: **hoy hay dos carpetas de este programa**, una con
"- backup" en el nombre, y el molde tiene que sobrevivir a las dos.

---

## 5 · La clave: el nombre en minúsculas, con guion

La clave grabada en el archivo de registro es el nombre del elemento **en
minúsculas, con el espacio convertido en guion y sin tildes**:

| Nombre de la carpeta | Clave |
|---|---|
| `Servicio remoto` | `servicio-remoto` |
| `Catálogo de la Empresa` | `catalogo-de-la-empresa` |

**Es esa clave la que aparece en la dirección de la herramienta** para el
asistente externo (`mcp__servicio-remoto__buscar`).

⚠️ Renombrar la carpeta después cambia la dirección de todas las herramientas,
y todo prompt que citaba la antigua deja de funcionar.

---

## 6 · Configuración y marcar herramientas: aquí casi no existe

El bloque `configuracao` es opcional en cualquier tipo, y en este sirve todavía
menos:

⚠️ **Un servidor remoto NO RECIBE ARGUMENTOS DE LÍNEA DE COMANDOS.** No hay un
proceso local que los reciba. Por eso el programa **no añade** los
`--argumento` de los campos ni el `--enabled` de las herramientas a un elemento
remoto — se grabarían en un lugar que nadie lee.

Lo que todavía tiene sentido declarar:

- **`ferramentas`**, solo para que la pantalla **liste** lo que expone esa
  dirección. Es documentación para usted, para recordar lo que activó;
- **nada más**. `campos` y `lista_de_ligadas` en un elemento remoto graban la
  elección y no llegan a ningún lugar.

Si el servicio remoto tiene opciones, van en la `url` (como parámetros) o en los
`headers` — y entonces son fijas en el manifiesto, no elegidas por proyecto.

---

## 7 · Cuando no funciona: síntoma → causa

Los mensajes del programa pueden aparecer en portugués; se citan aquí tal como
aparecen.

| Síntoma | Causa probable |
|---|---|
| "tem o valor escrito por extenso" (tiene el valor escrito por extenso) | contraseña literal en un encabezado: cámbiela por `${NOMBRE_DE_LA_VARIABLE}` |
| "está sem o campo url" (le falta el campo url) | es literal: el campo falta, o está vacío |
| "o campo transporte diz X" (el campo transporte dice X) | solo se aceptan `http` y `sse` |
| "está sem o campo obrigatório tipo" (le falta el campo obligatorio tipo) | falta `"tipo": "remoto"` |
| "o campo nome diz A, mas a pasta se chama B" (el campo nome dice A, pero la carpeta se llama B) | renombre uno de los dos |
| "pede variáveis de ambiente que esta máquina não tem" (pide variables de entorno que esta máquina no tiene) | cree la variable y **vuelva a abrir el programa** |
| Lo activó, pero las herramientas no aparecen | hay que abrir una sesión **nueva** del asistente |
| El asistente se queja de autenticación (401/403) | la variable existe pero el valor es incorrecto, o el token expiró |
| Marcó/desmarcó una herramienta y nada cambió | es lo esperado: un elemento remoto no recibe la lista (parte 6) |
| Funciona un día y al otro no | es un servicio de terceros — puede estar caído |

---

## 8 · Antes de darlo por terminado

- [ ] `mcp.json` en la raíz, con `nome` igual al nombre de la carpeta
- [ ] `Descrição.md` diciendo **de quién es la dirección** y qué sale de esta máquina
- [ ] La `url` es `https`
- [ ] Ninguna contraseña en el manifiesto — solo `${NOMBRE_DE_LA_VARIABLE}`
- [ ] El archivo de registro del proyecto está en su `.gitignore`
- [ ] Ningún `command`, `args`, `env` ni `type` escrito en el manifiesto
- [ ] Ni `campos` ni `lista_de_ligadas` declarados (no llegan al servidor)
- [ ] Activarlo en un proyecto de prueba escribe la entrada y **conserva** las de los otros MCPs
- [ ] Desactivarlo quita la entrada y borra la copia
- [ ] Las herramientas aparecen en una sesión **nueva** del asistente
