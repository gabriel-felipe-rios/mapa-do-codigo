# Comment créer un MCP distant (adresse seulement)

> **Ce fichier est le contrat du type `remoto`** — le MCP qui **ne fait tourner
> aucun processus sur votre machine**. L'assistant externe parle directement à
> une adresse HTTP, et le serveur est sur l'ordinateur de quelqu'un d'autre.
>
> Les deux autres ont leur propre fichier, à côté de celui-ci :
> **Como criar MCP local (código na pasta).md** — le serveur est à vous et vit dans le dossier ;
> **Como criar MCP local (roda um comando).md** — le serveur est téléchargé sur le moment.

## ⚠️ Lisez ceci avant le reste

Un MCP distant est le seul des trois où **les données quittent votre machine**.
Tout ce que l'assistant envoie dans un appel — extrait de code, nom de fichier,
question — part vers un serveur qui n'est pas le vôtre.

Deux conséquences pratiques :

- **notez dans `Descrição.md` à qui appartient cette adresse** et ce qu'elle
  reçoit. Dans trois mois vous ne vous en souviendrez plus, et une adresse
  isolée dans un manifeste ne raconte pas cette histoire ;
- **utilisez `https`.** Une adresse `http` envoie l'en-tête d'authentification
  en clair sur le réseau.

Rien ici ne bloque une adresse : le garde-fou, c'est cette page.

---

## Les deux choses qui changent tout, et qui ne valent pas pour les autres catégories

> ### 1 · Activer **copie**, désactiver **supprime**
>
> Même ici, où le dossier ne contient que le manifeste et la description.
> Activer copie le dossier dans le projet et écrit le pointeur ; désactiver
> retire le pointeur **et supprime le dossier copié**. C'est la seule catégorie
> ainsi — la copie d'une **règle** ou d'une **instruction de base** reste dans le
> projet pour toujours, parce que vous la modifiez.
>
> Le frein : si la copie est **différente** du modèle, le programme demande avant
> de supprimer.

> ### 2 · L'écran de configuration est **facultatif**
>
> Un `mcp.json` avec les champs obligatoires et rien d'autre est un MCP complet.
> Et ici le bloc `configuracao` sert encore moins que dans les deux autres : un
> serveur distant **ne reçoit pas de ligne de commande**. Voir la
> [partie 6](#6--configuration-et-cocher-des-outils-presque-inexistant-ici).

---

## Sommaire

| Partie | Ce qu'elle contient |
|---|---|
| [1 · Ce qu'est le type `remoto`](#1--ce-quest-le-type-remoto) | et quand le bon type est un autre |
| [2 · Le manifeste](#2--le-manifeste-mcpjson) | champ par champ |
| [3 · Mots de passe](#3--mots-de-passe-la-règle-la-plus-stricte-des-trois-types) | la règle la plus stricte des trois types |
| [4 · `${PASTA}`](#4--pasta-ne-sert-presque-à-rien-ici) | ne sert presque à rien ici |
| [5 · La clé](#5--la-clé-le-nom-en-minuscules-avec-traits-dunion) | le nom en minuscules, avec traits d'union |
| [6 · Configuration](#6--configuration-et-cocher-des-outils-presque-inexistant-ici) | et cocher des outils |
| [7 · Symptômes et causes](#7--quand-ça-ne-marche-pas-symptôme--cause) | quand ça ne marche pas |
| [8 · Avant de considérer que c'est fini](#8--avant-de-considérer-que-cest-fini) | la liste de vérification |

---

## 1 · Ce qu'est le type `remoto`

Un MCP dont le dossier dans la bibliothèque ne garde **que l'emballage** :

```
User data/MCPs/{Nom de votre MCP}/
├── mcp.json          ← obligatoire, à la racine
└── Descrição.md      ← à qui appartient l'adresse, ce qu'elle reçoit, ce qu'elle renvoie
```

Il n'y a pas de processus, pas de `comando`, pas d'`args`. Ce que le programme
écrit dans le registre est une adresse et, s'il y en a, des en-têtes.

### Quand le bon type est un autre

| Si… | Le type est |
|---|---|
| il n'y a pas de processus local : seulement une adresse HTTP | **`remoto`** — ce fichier |
| le code du serveur est dans votre dossier | `local` |
| le serveur est téléchargé sur le moment par `npx`/`uvx`/`docker` | `comando` |

⚠️ Beaucoup de MCPs d'internet proposent **les deux formes** — un paquet `npx`
et une adresse hébergée. Ce sont des éléments différents ici : un `comando` et
un `remoto`. Ne mélangez pas les deux jeux de champs dans un seul manifeste ; le
`tipo` décide du format entier.

---

## 2 · Le manifeste `mcp.json`

Les noms des champs et les valeurs de `tipo` sont des noms fixes du programme et
restent exactement comme ci-dessous, en portugais.

### Les champs communs aux trois types

| Champ | Obligatoire | Ce que c'est |
|---|---|---|
| `nome` | oui | doit **correspondre au nom du dossier**, lettre par lettre |
| `versao` | oui | texte libre |
| `descricao` | oui | une phrase, affichée dans la bibliothèque |
| `tipo` | oui | `local`, `comando` ou `remoto` — et seulement ces trois-là |

### Les champs du type `remoto`

| Champ | Obligatoire | Ce que c'est |
|---|---|---|
| `transporte` | oui | `http` ou `sse` — et seulement ces deux-là |
| `url` | oui | l'adresse. Utilisez `https` |
| `headers` | non | en-têtes envoyés à chaque appel |

### Exemple complet

```json
{
  "nome": "Service distant",
  "versao": "1",
  "descricao": "Consulte le catalogue de l'entreprise. Les données quittent cette machine.",
  "tipo": "remoto",
  "transporte": "http",
  "url": "https://mcp.exemple.com/v1",
  "headers": { "Authorization": "Bearer ${MON_TOKEN_DU_SERVICE}" }
}
```

⚠️ **N'écrivez jamais `command`, `args`, `type` ni `env` dans le manifeste.** Le
format du registre est **dérivé du `tipo`** : le programme construit `{type,
url, headers}` tout seul. Écrire `type` à la main créerait un second format
qu'il devrait comprendre — et un manifeste qui dit `remoto` et écrit `command`
ne pourrait pas être refusé de façon sensée.

⚠️ **`transporte` n'est pas `type`.** Le nom du champ ici est `transporte` ;
`type` est le nom qu'il prend **dans le registre**, et c'est le programme qui
l'écrit.

---

## 3 · Mots de passe : la règle la plus stricte des trois types

⛔ **Le programme REFUSE un manifeste distant avec un mot de passe écrit en
clair.** Ce n'est pas un avertissement : il ne l'active pas.

La vérification se fait sur le **nom de l'en-tête** — `Authorization`,
`X-Api-Key`, `Proxy-Token`, tout nom contenant `authorization`, `api-key`,
`apikey`, `token`, `secret`, `password`, `senha` ou `bearer`. Si la valeur
contient quoi que ce soit qui ne vient pas d'un `${...}` (hors du préfixe
`Bearer`/`Basic`/`Token`), elle est refusée.

| Valeur | Acceptée ? |
|---|---|
| `"Bearer ${MON_TOKEN}"` | ✅ |
| `"${MON_TOKEN}"` | ✅ |
| `"Bearer sk-abc123"` | ❌ refusée |
| `"sk-abc123"` | ❌ refusée |

⚠️ **La vérification porte sur le NOM de l'en-tête, pas sur le fait que la valeur
ressemble à un mot de passe.** Un token est une suite de caractères comme une
autre, et aucune heuristique sur la valeur ne distingue un secret d'un
identifiant public. Conséquence : un en-tête au nom inhabituel **passe** avec une
valeur littérale — et c'est à vous de ne pas y mettre de mot de passe.

La raison de cette sévérité est concrète : **le modèle est copié dans chaque
projet où vous l'activez, et les projets vont dans Git.** Un token écrit dans le
manifeste fuit vers tous à la fois, et une adresse distante est justement le cas
où le token a de la valeur pour qui le trouve.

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
registre : cela donnerait un serveur qui répond 401 à la session suivante, avec
un message qui ne mentionne aucune variable.

### ⚠️ La valeur résolue RESTE dans le fichier de registre

Le `${...}` protège le **modèle**, qui est ce que vous versionnez. Le fichier de
registre du projet (`.mcp.json` ou équivalent) reçoit le token **déjà résolu** —
il en a besoin pour que l'assistant puisse s'authentifier. Mettez ce fichier
dans le `.gitignore` du projet.

---

## 4 · `${PASTA}` ne sert presque à rien ici

`${PASTA}` devient le chemin absolu de la copie dans le projet, et il est aussi
résolu dans l'`url` et les `headers`. Mais **un serveur distant n'a aucun moyen
d'utiliser un chemin de votre machine** — il est sur un autre ordinateur.

Si vous vous surprenez à vouloir `${PASTA}` dans un manifeste distant, le bon
type est probablement un autre.

⚠️ **Et n'écrivez pas de chemin de machine à sa place**, pour la même raison que
dans les deux autres types : **il existe aujourd'hui deux dossiers de ce
programme**, l'un avec "- backup" dans le nom, et le modèle doit survivre aux
deux.

---

## 5 · La clé : le nom en minuscules, avec traits d'union

La clé écrite dans le fichier de registre est le nom de l'élément **en
minuscules, les espaces devenant des traits d'union et les accents disparaissant**
:

| Nom du dossier | Clé |
|---|---|
| `Service distant` | `service-distant` |
| `Catalogue de l'Entreprise` | `catalogue-de-l-entreprise` |

**C'est cette clé qui apparaît dans l'adresse de l'outil** pour l'assistant
externe (`mcp__service-distant__rechercher`).

⚠️ Renommer le dossier ensuite change l'adresse de tous les outils, et chaque
prompt qui citait l'ancienne cesse de fonctionner.

---

## 6 · Configuration et cocher des outils : presque inexistant ici

Le bloc `configuracao` est facultatif dans tous les types, et dans celui-ci il
sert encore moins :

⚠️ **Un serveur distant NE REÇOIT PAS D'ARGUMENT DE LIGNE DE COMMANDE.** Il n'y a
pas de processus local pour le recevoir. C'est pourquoi le programme **n'ajoute
pas** les `--argument` des champs ni le `--enabled` des outils à un élément
distant — ils seraient écrits à un endroit que personne ne lit.

Ce qu'il est encore sensé de déclarer :

- **`ferramentas`**, seulement pour que l'écran **liste** ce que cette adresse
  expose. C'est de la documentation pour vous, pour vous rappeler ce que vous
  avez activé ;
- **rien d'autre**. `campos` et `lista_de_ligadas` dans un élément distant
  enregistrent le choix et ne vont nulle part.

Si le service distant a des options, elles vont dans l'`url` (comme paramètres)
ou dans les `headers` — et elles sont alors fixes dans le manifeste, pas
choisies par projet.

---

## 7 · Quand ça ne marche pas : symptôme → cause

Les messages du programme peuvent apparaître en portugais ; ils sont cités ici
tels qu'ils apparaissent.

| Symptôme | Cause probable |
|---|---|
| "tem o valor escrito por extenso" (a la valeur écrite en clair) | mot de passe littéral dans un en-tête : remplacez-le par `${NOM_DE_LA_VARIABLE}` |
| "está sem o campo url" (n'a pas le champ url) | c'est littéral : le champ manque, ou il est vide |
| "o campo transporte diz X" (le champ transporte dit X) | seuls `http` et `sse` sont acceptés |
| "está sem o campo obrigatório tipo" (n'a pas le champ obligatoire tipo) | il manque `"tipo": "remoto"` |
| "o campo nome diz A, mas a pasta se chama B" (le champ nome dit A, mais le dossier s'appelle B) | renommez l'un des deux |
| "pede variáveis de ambiente que esta máquina não tem" (demande des variables d'environnement que cette machine n'a pas) | créez la variable et **rouvrez le programme** |
| Activé, mais les outils n'apparaissent pas | il faut ouvrir une **nouvelle** session de l'assistant |
| L'assistant se plaint de l'authentification (401/403) | la variable existe mais la valeur est fausse, ou le token a expiré |
| Coché/décoché un outil et rien n'a changé | c'est normal : un élément distant ne reçoit pas la liste (partie 6) |
| Ça marche un jour et pas le lendemain | c'est un service tiers — il peut être hors service |

---

## 8 · Avant de considérer que c'est fini

- [ ] `mcp.json` à la racine, avec `nome` identique au nom du dossier
- [ ] `Descrição.md` disant **à qui appartient l'adresse** et ce qui quitte cette machine
- [ ] L'`url` est en `https`
- [ ] Aucun mot de passe dans le manifeste — seulement `${NOM_DE_LA_VARIABLE}`
- [ ] Le fichier de registre du projet est dans son `.gitignore`
- [ ] Aucun `command`, `args`, `env` ni `type` écrit dans le manifeste
- [ ] Ni `campos` ni `lista_de_ligadas` déclarés (ils n'atteignent pas le serveur)
- [ ] L'activer dans un projet de test écrit l'entrée et **garde** celles des autres MCPs
- [ ] Le désactiver retire l'entrée et supprime la copie
- [ ] Les outils apparaissent dans une **nouvelle** session de l'assistant
