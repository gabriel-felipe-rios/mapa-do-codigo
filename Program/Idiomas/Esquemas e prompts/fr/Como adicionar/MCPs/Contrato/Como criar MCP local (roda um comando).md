# Comment créer un MCP local (exécute une commande)

> **Ce fichier est le contrat du type `comando`** — le MCP dont le dossier
> **n'a aucun serveur** : seulement le manifeste et la description. Le serveur
> est un paquet d'internet, téléchargé et exécuté sur le moment par `npx`,
> `uvx`, `bunx` ou `docker`.
>
> C'est le type de l'immense majorité des MCPs tout faits que vous trouvez.
>
> Les deux autres ont leur propre fichier, à côté de celui-ci :
> **Como criar MCP local (código na pasta).md** — le serveur est à vous et vit dans le dossier ;
> **Como criar MCP remoto (só endereço).md** — il n'y a aucun processus local.

## Commencez ici

Un MCP d'internet est en général documenté ainsi :

```json
{ "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/chemin"]
    } } }
```

L'amener ici, c'est **traduire**, pas copier. Le `mcp.json` d'ici **n'a pas** de
`command` ni d'`args` au format de destination : il déclare le `tipo`, et le
programme **dérive** le format du registre. Cela donne :

```json
{
  "nome": "Filesystem",
  "versao": "1",
  "descricao": "Lit et écrit des fichiers dans un dossier que vous choisissez.",
  "tipo": "comando",
  "comando": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"],
  "env": {},
  "pasta_do_programa": ""
}
```

---

## Les deux choses qui changent tout, et qui ne valent pas pour les autres catégories

> ### 1 · Activer **copie**, désactiver **supprime**
>
> Même ici, où le dossier est presque vide. Activer copie le manifeste et la
> description dans le projet ; désactiver retire le pointeur **et supprime le
> dossier copié**. C'est la seule catégorie ainsi — la copie d'une **règle** ou
> d'une **instruction de base** reste dans le projet pour toujours, parce que
> vous la modifiez.
>
> Le frein : si la copie est **différente** du modèle, le programme demande avant
> de supprimer.

> ### 2 · L'écran de configuration est **facultatif**
>
> Un `mcp.json` avec les champs obligatoires et rien d'autre est un MCP complet.
> Le bloc `configuracao` existe pour qui en a besoin — et un MCP d'internet n'en
> a presque jamais besoin, pour la raison de la [partie 6](#6--cocher-des-outils-presque-jamais-possible-et-cest-normal).

---

## Sommaire

| Partie | Ce qu'elle contient |
|---|---|
| [1 · Ce qu'est le type `comando`](#1--ce-quest-le-type-comando) | et quand le bon type est un autre |
| [2 · Le manifeste](#2--le-manifeste-mcpjson) | champ par champ |
| [3 · Le test du PATH](#3--le-test-du-path) | l'erreur qui dit quoi installer |
| [4 · `${PASTA}`](#4--pasta-quand-le-code-nest-pas-à-vous) | quand le code n'est pas à vous |
| [5 · Mots de passe](#5--les-mots-de-passe-ne-vont-jamais-dans-le-modèle) | jamais dans le modèle |
| [6 · Cocher des outils](#6--cocher-des-outils-presque-jamais-possible-et-cest-normal) | presque jamais possible |
| [7 · La clé](#7--la-clé-le-nom-en-minuscules-avec-traits-dunion) | le nom en minuscules, avec traits d'union |
| [8 · Symptômes et causes](#8--quand-ça-ne-marche-pas-symptôme--cause) | quand ça ne marche pas |
| [9 · Avant de considérer que c'est fini](#9--avant-de-considérer-que-cest-fini) | la liste de vérification |

---

## 1 · Ce qu'est le type `comando`

Un MCP dont le dossier dans la bibliothèque n'est **que l'emballage** :

```
User data/MCPs/{Nom de votre MCP}/
├── mcp.json          ← obligatoire, à la racine
└── Descrição.md      ← ce que montre la bibliothèque, et où vous notez
                         d'où il vient et ce qu'il fait de vos données
```

Le vrai serveur est téléchargé sur le moment par l'exécutable que vous déclarez.

### Quand le bon type est un autre

| Si… | Le type est |
|---|---|
| le dossier n'a que le manifeste et la description ; le serveur vient de `npx`/`uvx`/`docker` | **`comando`** — ce fichier |
| le code du serveur est dans votre dossier | `local` |
| il n'y a pas de processus local : vous parlez à une adresse HTTP | `remoto` |

⚠️ **La différence entre `comando` et `local`, c'est qui a le code, et elle
n'existe que pour VALIDER.** Dans le registre, les deux deviennent exactement la
même chose (`{command, args, env}`). Déclarer `comando` fait vérifier au
programme que l'exécutable est dans le **PATH** ; déclarer `local` lui fait
vérifier que le fichier pointé existe **dans le dossier**. Échanger l'un pour
l'autre ne change que l'erreur que vous recevez quand quelque chose manque.

### ⚠️ Un MCP d'internet est du code tiers qui tourne avec vos privilèges

Il n'y a pas de bac à sable. Avant d'activer un paquet que vous n'avez pas écrit,
sachez à qui il appartient et ce qu'il lit. Notez-le dans `Descrição.md` — dans
trois mois vous ne vous en souviendrez plus.

---

## 2 · Le manifeste `mcp.json`

Les noms des champs et les valeurs de `tipo` sont des noms fixes du programme et
restent exactement comme ci-dessous, en portugais.

### Les champs communs aux trois types

| Champ | Obligatoire | Ce que c'est |
|---|---|---|
| `nome` | oui | doit **correspondre au nom du dossier**, lettre par lettre |
| `versao` | oui | texte libre — utilisez la version du paquet que vous avez fixée |
| `descricao` | oui | une phrase, affichée dans la bibliothèque |
| `tipo` | oui | `local`, `comando` ou `remoto` — et seulement ces trois-là |

### Les champs du type `comando`

| Champ | Obligatoire | Ce que c'est |
|---|---|---|
| `comando` | oui | l'exécutable : `npx`, `uvx`, `bunx`, `docker`, `node`… |
| `args` | non | les arguments, dans l'ordre |
| `env` | non | variables d'environnement du processus |
| `pasta_do_programa` | non | laissez `""` ; c'est le programme qui le remplit |

⚠️ **N'écrivez jamais `command`, `url` ni `type` dans le manifeste.** Ce sont les
noms du format **de destination**, et c'est le programme qui les écrit, à partir
du `tipo`.

### ⚠️ Fixez la version du paquet

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem@2025.8.21", "${PASTA}"]
```

Sans la version, `npx -y` télécharge la plus récente à chaque session. Le MCP
change de comportement tout seul, un jour où vous n'avez rien touché — et le
`tools/list` peut même changer de taille.

---

## 3 · Le test du PATH

À l'activation, le programme vérifie que la `comando` **existe dans le PATH de
cette machine**. Sinon, il refuse **avant de copier quoi que ce soit** et dit
quoi installer :

| Commande | Ce que l'erreur demande d'installer |
|---|---|
| `npx`, `npm`, `node` | Node.js |
| `bunx` | Bun |
| `uvx`, `uv` | uv (`pip install uv`) |
| `docker` | Docker Desktop |
| `python`, `py` | Python, dans le PATH |
| `deno` | Deno |
| toute autre | "installez le programme qui fournit cette commande, ou écrivez son chemin complet dans le manifeste" |

⚠️ **Installé et l'erreur continue ? Fermez et rouvrez Mapa do código.** Un
processus déjà en cours ne voit pas un changement de PATH fait après lui.

⚠️ **Le chemin complet fonctionne, mais lie le manifeste à la machine.** Si vous
écrivez `"comando": "C:\\Program Files\\nodejs\\npx.cmd"`, l'élément cesse de
fonctionner sur toute autre machine — et le modèle part dans Git avec le
projet. Préférez réparer le PATH.

---

## 4 · `${PASTA}` quand le code n'est pas à vous

`${PASTA}` devient le **chemin absolu de la copie dans le projet**. Ici, il
pointe rarement vers un fichier (il n'y en a pas), et sert à autre chose : dire
au serveur tiers **dans quel dossier il peut travailler**.

```json
"args": ["-y", "@modelcontextprotocol/server-filesystem", "${PASTA}"]
```

⚠️ **N'écrivez pas de chemin de machine à sa place.** La destination de la copie
est configurable (Paramètres → Serveurs MCP), et **il existe aujourd'hui deux
dossiers de ce programme**, l'un avec "- backup" dans le nom. Un chemin écrit en
dur fonctionne sur votre machine, aujourd'hui, et casse en silence quand l'une
des deux choses change.

Si le serveur tiers doit pointer vers un dossier **hors** du MCP — la racine de
votre projet, par exemple —, cela ne vient pas de `${PASTA}` : déclarez un champ
de configuration de type `texto` (partie 7 du fichier du type `local`) et
laissez l'utilisateur le remplir par projet.

---

## 5 · Les mots de passe ne vont jamais dans le modèle

⛔ **Le modèle ne garde jamais de mot de passe ni de token.** Écrivez
`${NOM_DE_LA_VARIABLE}`, et le programme le résout avec la variable
d'environnement du même nom au moment d'écrire le registre.

```json
"env": { "GITHUB_TOKEN": "${MON_TOKEN_GITHUB}" }
```

C'est le type où la règle mord le plus : un MCP d'internet demande presque
toujours une clé d'API, et sa documentation montre en général la clé écrite en
toutes lettres dans l'exemple. **Ne la copiez pas ainsi.** Le modèle est copié
dans chaque projet où vous l'activez, et les projets vont dans Git — un token
écrit dans le manifeste fuit vers tous à la fois.

### Comment créer la variable sous Windows

1. Menu Démarrer → tapez `variables d'environnement` → **Modifier les variables
   d'environnement pour votre compte** ;
2. dans **Variables utilisateur**, cliquez sur **Nouvelle…** ;
3. **Nom de la variable** : exactement ce qui se trouve entre `${` et `}` dans le
   manifeste ;
4. **Valeur de la variable** : le token ;
5. **OK** dans les deux fenêtres.

⚠️ **Fermez et rouvrez Mapa do código ensuite.** Un processus déjà en cours ne
voit pas une variable créée après lui.

Si la variable n'existe pas à l'activation, le programme **refuse** et donne le
nom de toutes celles qui manquent. Il n'écrit pas le `${...}` brut : cela
donnerait un serveur qui échoue à la session suivante avec un message qui ne
mentionne aucune variable.

---

## 6 · Cocher des outils : presque jamais possible, et c'est normal

Vous pouvez déclarer les outils d'un MCP tiers dans le bloc `configuracao`, et
l'écran les **liste**. Mais il ne dessine les **cases** à cocher que si vous
déclarez aussi comment le serveur reçoit la liste des outils activés :

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **Dans un MCP d'internet, ne déclarez presque jamais cela.** Le `--enabled`
est une invention **de ce programme**, pas du protocole MCP. Un serveur tiers
qui le reçoit meurt sur l'argument inconnu — et le symptôme est un MCP qui se
connecte et **disparaît de la session**, sans erreur nulle part, juste après que
vous avez décoché le premier outil.

Déclarer seulement `ferramentas`, sans `lista_de_ligadas`, est la bonne voie :
l'écran montre ce que ce serveur expose, sans promettre un contrôle qui n'existe
pas.

Si le paquet a son **propre** argument pour cela (certains en ont, sous un autre
nom), alors oui : mettez son nom dans `"nome"`.

---

## 7 · La clé : le nom en minuscules, avec traits d'union

La clé écrite dans le fichier de registre est le nom de l'élément **en
minuscules, les espaces devenant des traits d'union et les accents
disparaissant** :

| Nom du dossier | Clé |
|---|---|
| `Filesystem` | `filesystem` |
| `Recherche Web` | `recherche-web` |

**C'est cette clé qui apparaît dans l'adresse de l'outil** pour l'assistant
externe (`mcp__filesystem__read_file`), et elle **n'a pas besoin** d'être
identique au nom qu'utilise la documentation du paquet — l'adresse est à vous.

⚠️ Renommer le dossier ensuite change l'adresse de tous les outils, et chaque
prompt qui citait l'ancienne cesse de fonctionner.

---

## 8 · Quand ça ne marche pas : symptôme → cause

Les messages du programme peuvent apparaître en portugais ; ils sont cités ici
tels qu'ils apparaissent.

| Symptôme | Cause probable |
|---|---|
| "não está no PATH desta máquina" (n'est pas dans le PATH de cette machine) | installez ce que l'erreur indique, et **rouvrez le programme** |
| Installé, rouvert, et ça continue | l'installateur n'a pas touché au PATH de l'utilisateur ; vérifiez dans un nouveau terminal |
| L'élément apparaît dans la liste mais refuse de s'activer | il manque le `mcp.json` à la racine, ou ce n'est pas du JSON valide |
| "está sem o campo obrigatório X" (n'a pas le champ obligatoire X) | c'est littéral : le champ X manque |
| "o campo nome diz A, mas a pasta se chama B" (le champ nome dit A, mais le dossier s'appelle B) | renommez l'un des deux |
| Activé, mais les outils n'apparaissent pas | il faut ouvrir une **nouvelle** session de l'assistant |
| Ça marchait, et un jour ça a changé tout seul | `npx -y` sans version fixée a téléchargé une nouvelle version |
| Les outils disparaissent quand vous en décochez un | vous avez déclaré `lista_de_ligadas` sur un serveur qui ne comprend pas l'argument |
| "pede variáveis de ambiente que esta máquina não tem" (demande des variables d'environnement que cette machine n'a pas) | créez la variable et **rouvrez le programme** |
| Le premier appel est très long | c'est le téléchargement du paquet ; il reste en cache ensuite |

---

## 9 · Avant de considérer que c'est fini

- [ ] `mcp.json` à la racine, avec `nome` identique au nom du dossier
- [ ] `Descrição.md` disant **à qui appartient le paquet** et à quoi il accède
- [ ] La version du paquet est **fixée** dans `args`
- [ ] Aucun chemin de machine dans le manifeste — pas même dans `comando`
- [ ] Aucun mot de passe dans le manifeste — seulement `${NOM_DE_LA_VARIABLE}`
- [ ] `pasta_do_programa` laissé à `""`
- [ ] `lista_de_ligadas` **non** déclaré (sauf si le paquet a cet argument)
- [ ] L'activer dans un projet de test écrit l'entrée et **garde** celles des autres MCPs
- [ ] Le désactiver retire l'entrée et supprime la copie
- [ ] Les outils apparaissent dans une **nouvelle** session de l'assistant
