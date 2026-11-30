# Comment créer un MCP local (code dans le dossier)

> **Ce fichier est le contrat du type `local`** — le MCP dont le serveur vit dans
> le dossier même de l'élément et part avec lui quand vous l'activez dans un
> projet.
>
> Les deux autres types ont leur propre fichier, à côté de celui-ci :
> **Como criar MCP local (roda um comando).md** — le dossier ne contient que le
> manifeste et le serveur est téléchargé sur le moment par `npx`/`docker` ;
> **Como criar MCP remoto (só endereço).md** — il n'y a aucun code local.
>
> Il n'y a pas de bac à sable : un MCP activé tourne avec vos privilèges et peut
> faire tout ce que vous pouvez faire. Le garde-fou, c'est cette page.

## Les deux choses qui changent tout, et qui ne valent pas pour les autres catégories

> ### 1 · Activer **copie**, désactiver **supprime**
>
> Les skills, commandes et agents sont aussi copiés ; mais la copie d'une
> **règle** ou d'une **instruction de base** reste dans le projet pour toujours,
> parce que vous la modifiez. Celle d'un MCP **ne reste pas** : désactiver retire
> le pointeur **et supprime le dossier copié**. C'est la seule catégorie ainsi.
>
> Le frein : si la copie est **différente** du modèle de la bibliothèque, le
> programme demande avant de supprimer. Si vous voulez modifier un MCP, modifiez
> le **modèle**, dans `User data/MCPs/`, et réactivez-le.

> ### 2 · L'écran de configuration est **facultatif**
>
> Un `mcp.json` avec les quatre champs obligatoires et rien d'autre est un MCP
> complet. Il s'active, se désactive et fonctionne. Le bloc `configuracao`
> existe pour qui en a besoin — la plupart des MCPs d'internet n'en ont pas
> besoin.

---

## Sommaire

| Partie | Ce qu'elle contient |
|---|---|
| [1 · Ce qu'est un MCP local](#1--ce-quest-un-mcp-local) | et quand le bon type est un autre |
| [2 · Le dossier](#2--le-dossier) | ce qui doit s'y trouver |
| [3 · Le manifeste](#3--le-manifeste-mcpjson) | champ par champ |
| [4 · `${PASTA}`](#4--pasta-et-pourquoi-un-chemin-de-machine-casse) | et pourquoi un chemin de machine casse |
| [5 · Mots de passe](#5--les-mots-de-passe-ne-vont-jamais-dans-le-modèle) | jamais dans le modèle |
| [6 · La clé](#6--la-clé-le-nom-en-minuscules-avec-traits-dunion) | le nom en minuscules, avec traits d'union |
| [7 · Le bloc de configuration](#7--le-bloc-de-configuration-facultatif) | facultatif |
| [8 · Cocher des outils](#8--cocher-des-outils-le-piège-n-1-de-cette-catégorie) | le piège n° 1 |
| [9 · Le serveur](#9--le-serveur-lui-même) | ce qu'il doit faire |
| [10 · Symptômes et causes](#10--quand-ça-ne-marche-pas-symptôme--cause) | quand ça ne marche pas |
| [11 · Avant de considérer que c'est fini](#11--avant-de-considérer-que-cest-fini) | la liste de vérification |

---

## 1 · Ce qu'est un MCP local

Un serveur MCP dont le **code est dans le dossier de l'élément**. Quand vous
l'activez, le dossier entier est copié dans le projet et le pointeur enregistré
pointe vers cette copie.

L'exemple tout fait est **Outros projetos**, dans `User data/MCPs/Outros projetos/` :
Python pur, sans SDK, sans aucune dépendance en dehors de la bibliothèque
standard.

### Quand le bon type est un autre

| Si… | Le type est |
|---|---|
| le code du serveur est dans votre dossier | **`local`** — ce fichier |
| le dossier n'a que le manifeste et le serveur vient de `npx`/`uvx`/`docker` | `comando` |
| il n'y a pas de code local : vous parlez à une adresse HTTP | `remoto` |

⚠️ **La différence entre `local` et `comando`, c'est qui a le code, et elle
n'existe que pour VALIDER.** Dans le registre, les deux deviennent exactement la
même chose. Déclarer `local` fait vérifier au programme que le fichier pointé
existe dans le dossier ; déclarer `comando` lui fait vérifier que l'exécutable
existe dans le PATH. Échanger l'un pour l'autre ne casse rien aujourd'hui — cela
change seulement l'erreur que vous recevez quand quelque chose manque.

---

## 2 · Le dossier

Un dossier dans `User data/MCPs/` **est un MCP s'il a un `mcp.json` à la
racine**. Sans ce fichier, il apparaît dans la liste mais refuse de s'activer, en
le disant.

C'est la même règle que l'`extensao.json` des extensions et le `plugin.json` des
plugins — pas une troisième invention.

```
User data/MCPs/{Nom de votre MCP}/
├── mcp.json          ← obligatoire, à la racine
├── Descrição.md      ← ce que la bibliothèque montre sur la carte
└── servidor.py       ← et tout ce dont votre serveur a besoin
```

Le nom du dossier est le nom de l'élément, et il part **en entier** vers la
destination : `Outros projetos` reste `Outros projetos` dans le projet, avec
espace et majuscule. (Les skills et commandes deviennent des slugs parce que
l'assistant les découvre par le nom de dossier ; un MCP n'est pas découvert — le
pointeur garde le chemin.)

⚠️ **`__pycache__`, `.git`, `node_modules` et `.venv` ne suivent pas dans la
copie.** Ne comptez pas sur eux de l'autre côté.

---

## 3 · Le manifeste `mcp.json`

Les noms des champs et les valeurs de `tipo` sont des noms fixes du programme et
restent exactement comme ci-dessous, en portugais.

### Les champs communs aux trois types

| Champ | Obligatoire | Ce que c'est |
|---|---|---|
| `nome` | oui | doit **correspondre au nom du dossier**, lettre par lettre |
| `versao` | oui | texte libre |
| `descricao` | oui | une phrase, affichée dans la bibliothèque |
| `tipo` | oui | `local`, `comando` ou `remoto` — et seulement ces trois-là |

### Les champs du type `local`

| Champ | Obligatoire | Ce que c'est |
|---|---|---|
| `comando` | oui | l'exécutable qui lance le serveur (`python`, `node`…) |
| `args` | oui | la ligne de commande. **Au moins un élément doit contenir `${PASTA}`** |
| `env` | non | variables d'environnement du processus |
| `pasta_do_programa` | non | laissez `""` ; c'est le programme qui le remplit (voir plus loin) |

⚠️ **N'écrivez jamais `command`, `url` ni `type` dans le manifeste.** Le format du
registre est **dérivé du `tipo`** — le programme construit `{command, args,
env}` tout seul. Un manifeste qui dit `remoto` et écrit `command` ne pourrait
pas être refusé de façon sensée, et c'est pourquoi ces noms n'existent tout
simplement pas ici.

### Exemple complet, minimal

```json
{
  "nome": "Mon MCP",
  "versao": "1",
  "descricao": "Une phrase qui dit ce qu'il répond.",
  "tipo": "local",
  "comando": "python",
  "args": ["${PASTA}/servidor.py"],
  "env": {},
  "pasta_do_programa": ""
}
```

### `pasta_do_programa` — le champ que le PROGRAMME remplit

Il naît `""` dans le modèle et reçoit, **dans la copie**, le chemin de
l'installation de l'Assistant de code. C'est grâce à lui qu'un serveur autonome
trouve les données que le programme a générées.

⚠️ **Ne le remplissez pas à la main.** Le modèle part dans Git, et un chemin de
machine écrit dedans casse la première fois que le dossier du programme change
de place — et **il existe aujourd'hui deux dossiers de ce programme**, l'un avec
"- backup" dans le nom.

⚠️ Si vous déplacez le dossier du programme après l'activation, le serveur doit
le dire dans sa réponse (« le programme n'est plus dans X ; désactivez et
réactivez ce MCP »). Sans cette phrase, le symptôme est « les outils ont répondu
vide », et l'enquête prend une demi-heure.

---

## 4 · `${PASTA}`, et pourquoi un chemin de machine casse

`${PASTA}` devient le **chemin absolu de la copie dans le projet** — jamais celui
du modèle.

```json
"args": ["${PASTA}/servidor.py", "--config", "${PASTA}/config.json"]
```

Il existe parce que **le manifeste ne peut pas contenir de chemin de machine**.
Deux raisons, et la seconde est celle qui mord :

1. la destination de la copie est configurable (Paramètres → Serveurs MCP),
   donc même le programme ne connaît pas le chemin avant de copier ;
2. **il existe aujourd'hui deux dossiers de ce programme**, et le modèle doit
   survivre aux deux.

Un chemin écrit en dur fonctionne sur votre machine, aujourd'hui, et casse en
silence le jour où l'une des deux choses change — le serveur ne démarre tout
simplement pas, et le MCP disparaît de la session sans aucune erreur.

---

## 5 · Les mots de passe ne vont jamais dans le modèle

⛔ **Le modèle ne garde jamais de mot de passe ni de token.** Écrivez
`${NOM_DE_LA_VARIABLE}`, et le programme le résout avec la variable
d'environnement du même nom au moment d'écrire le registre.

```json
"env": { "MA_CLE": "${MA_CLE_D_API}" }
```

La raison est concrète : **le modèle est copié dans chaque projet où vous
l'activez, et les projets vont dans Git**. Un token écrit dans le manifeste fuit
vers tous à la fois.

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
nom de toutes celles qui manquent. Il n'écrit pas le `${...}` brut dans le
registre : cela donnerait un serveur qui échoue à la session suivante avec un
message qui ne mentionne aucune variable.

---

## 6 · La clé : le nom en minuscules, avec traits d'union

La clé écrite dans le fichier de registre est le nom de l'élément **en
minuscules, les espaces devenant des traits d'union et les accents
disparaissant** :

| Nom du dossier | Clé |
|---|---|
| `Outros projetos` | `outros-projetos` |
| `Consulta à API` | `consulta-a-api` |

**C'est cette clé qui apparaît dans l'adresse de l'outil** pour l'assistant
externe :

```
mcp__outros-projetos__ler_arquivo
```

⚠️ Conséquence : **renommer le dossier ensuite change l'adresse de tous les
outils**, et chaque prompt qui citait l'ancienne adresse cesse de fonctionner.
Choisissez le nom avant d'écrire un prompt qui en dépend.

---

## 7 · Le bloc de configuration (facultatif)

**L'absence est la norme.** Sans ce bloc, l'élément s'active et se désactive, et
l'onglet Fichiers montre sa fiche et les fichiers du dossier. Ce n'est pas un
élément incomplet — c'est le cas de la plupart des MCPs.

Avec lui, vous obtenez un onglet **Configuration** dans la carte, **par
projet**. Les noms des clés et les valeurs de `tipo` des champs sont fixes et
restent exactement comme ci-dessous, en portugais.

```json
"configuracao": {
  "lista_de_ligadas": { "como": "argumento", "nome": "--enabled" },
  "ferramentas": [
    { "nome": "rechercher", "descricao": "ce qu'il fait, en une ligne" }
  ],
  "campos": [
    {
      "chave": "profondeur",
      "tipo": "numero",
      "argumento": "--profondeur",
      "rotulo": "Combien de niveaux descendre",
      "ajuda": "Petit texte sous le champ.",
      "padrao": 3
    }
  ]
}
```

### Les cinq types de champ

| `tipo` | L'écran dessine | Le serveur reçoit |
|---|---|---|
| `texto` | une zone de texte | `--clé valeur` |
| `numero` | une zone numérique | `--clé 3` |
| `marcar` | une case à cocher | `--clé true` ou `--clé false` |
| `escolher` | une liste à choix unique | `--clé option` |
| `varios` | plusieurs cases à cocher | `--clé a,b,c` |

`opcoes` est la liste écrite à la main. `opcoes_de` demande au **programme** de
la remplir : aujourd'hui il y a une valeur, `"projetos"`, qui apporte les
projets enregistrés dans l'app.

⚠️ **Sans `argumento`, la valeur devient `--{chave}`.** Et un champ dont votre
serveur ne sait pas recevoir la valeur est un champ qui s'enregistre et ne va
nulle part.

⚠️ **Le choix est par projet.** Dans le projet B vous cochez certaines choses,
dans le C d'autres. Changer un champ **réécrit le pointeur aussitôt**, si le MCP
y est déjà activé.

---

## 8 · Cocher des outils : le piège n° 1 de cette catégorie

Déclarer `ferramentas` fait que l'écran **liste** les outils.
Déclarer `lista_de_ligadas` fait que l'écran **coche et décoche** chacun.

**Ce sont deux choses, et la seconde n'est pas automatique.**

```json
"lista_de_ligadas": { "como": "argumento", "nome": "--enabled" }
```

⚠️ **Un serveur qui déclare `ferramentas` sans déclarer `lista_de_ligadas`
affiche la liste SANS les cases — et c'est normal, pas une limitation à
contourner.** Le `--enabled` est une invention **de ce programme**, pas du
protocole MCP : un serveur extérieur qui le reçoit meurt sur l'argument inconnu,
et le symptôme est un MCP qui se connecte et disparaît de la session, sans
erreur.

Ne déclarez `lista_de_ligadas` que si **votre** serveur sait lire cet argument.

⚠️ **Tout coché envoie la liste VIDE.** Le programme ne passe l'argument que
quand un outil a été décoché, et l'absence veut dire « tous ». C'est ce qui fait
apparaître un nouvel outil tout seul, au lieu qu'il disparaisse faute d'être
dans une vieille liste.

---

## 9 · Le serveur lui-même

Un serveur MCP stdio : il lit du JSON-RPC sur `stdin`, un message par ligne, et
répond sur `stdout`. Il doit traiter `initialize`, `notifications/initialized`,
`ping`, `tools/list` et `tools/call`.

L'exemple complet, en Python pur et sans SDK, est
`User data/MCPs/Outros projetos/servidor.py`.

Trois choses sont obligatoires et faciles à oublier :

### ⚠️ 1 · `reconfigure(encoding='utf-8')` — le défaut le plus difficile à diagnostiquer

```python
for flux in (sys.stdout, sys.stdin):
    try:
        flux.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass
```

Claude Code lance le processus avec le stdout dans la **page de code de la
console** (cp1252 sous Windows), qui n'a ni `≤`, ni `→`, ni `⚠️`. Sans ces
lignes, **la poignée de main fonctionne et le `tools/list` tue le processus** —
le serveur se connecte et disparaît, sans aucun message.

### ⚠️ 2 · Une erreur d'outil revient comme TEXTE

```python
try:
    texte = handler(args)
except Exception as e:
    texte = 'Erreur dans l\'outil %s : %s' % (nom, e)
```

Une exception qui s'échappe de la boucle fait tomber tout le serveur à cause d'un
nom de fichier mal tapé.

### ⚠️ 3 · `protocolVersion` dans `initialize`

```python
{'protocolVersion': '2024-11-05',
 'capabilities': {'tools': {}},
 'serverInfo': {'name': 'mon-mcp', 'version': '1.0.0'}}
```

### Et une qui n'est pas obligatoire, mais évite une demi-heure d'enquête

**La description de chaque outil est ce que le modèle lit pour décider de
l'appeler.** Si votre MCP a un outil du même nom qu'un autre déjà activé, c'est
la **description qui départage** — pas le nom. Commencez la description en
disant *sur quoi* il répond.

---

## 10 · Quand ça ne marche pas : symptôme → cause

Les messages du programme peuvent apparaître en portugais ; ils sont cités ici
tels qu'ils apparaissent.

| Symptôme | Cause probable |
|---|---|
| L'élément apparaît dans la liste mais refuse de s'activer | il manque le `mcp.json` à la racine, ou ce n'est pas du JSON valide |
| "está sem o campo obrigatório X" (n'a pas le champ obligatoire X) | c'est littéral : le champ X manque |
| "o campo nome diz A, mas a pasta se chama B" (le champ nome dit A, mais le dossier s'appelle B) | renommez l'un des deux |
| "aponta para X, que não existe dentro da pasta" (pointe vers X, qui n'existe pas dans le dossier) | les `args` pointent vers un fichier absent du dossier de l'élément |
| Activé, mais les outils n'apparaissent pas | il faut ouvrir une **nouvelle** session de l'assistant ; rouvrir la même ne reconnecte pas |
| Se connecte et disparaît au `tools/list` | il manque le `reconfigure(encoding='utf-8')` |
| Les outils disparaissent quand vous en décochez un | vous avez déclaré `lista_de_ligadas` et le serveur ne comprend pas l'argument |
| Ça marche sur une machine et pas sur une autre | chemin de machine écrit dans le manifeste, au lieu de `${PASTA}` |
| "pede variáveis de ambiente que esta máquina não tem" (demande des variables d'environnement que cette machine n'a pas) | créez la variable et **rouvrez le programme** |
| Tout répond vide | `pasta_do_programa` pointe vers un dossier qui n'existe plus : désactivez et réactivez |

---

## 11 · Avant de considérer que c'est fini

- [ ] `mcp.json` à la racine, avec `nome` identique au nom du dossier
- [ ] `Descrição.md` à la racine, disant ce qu'il fait et ce qu'il **ne** fait **pas**
- [ ] Aucun chemin de machine dans le manifeste — seulement `${PASTA}`
- [ ] Aucun mot de passe dans le manifeste — seulement `${NOM_DE_LA_VARIABLE}`
- [ ] `pasta_do_programa` laissé à `""`
- [ ] Le `reconfigure(encoding='utf-8')` est dans le serveur
- [ ] `tools/list` répond avec le processus vivant, et les descriptions gardent leurs accents
- [ ] Aucune exception ne s'échappe de la boucle principale
- [ ] `lista_de_ligadas` déclaré seulement si le serveur comprend l'argument
- [ ] L'activer dans un projet de test copie le dossier et écrit l'entrée
- [ ] L'activer **garde** les entrées des autres MCPs dans le même fichier
- [ ] Le désactiver retire l'entrée et supprime la copie
- [ ] Les outils apparaissent dans une **nouvelle** session de l'assistant
