# Mapa do código

O Mapa do código lê o código do seu projeto, guarda um mapa dele — onde está cada coisa, quem usa quem, o que cada arquivo faz — e o seu assistente de código (Claude Code, Cursor, Codex, Gemini…) consulta esse mapa pelo MCP, em vez de reler o projeto inteiro a cada tarefa.

Programa para Windows 10/11.

## Como instalar

1. Clone o repositório (ou baixe o `.zip` e abra-o numa pasta).
2. Abra o `instalar.bat` com dois cliques e escolha **1 · Instalar o programa**.
   Ao abrir, ele só mostra o menu; nada começa sozinho.
3. Abra o programa com dois cliques no **Mapa do código.exe**, na pasta do programa.

O menu do instalador:

| Opção | O que faz |
|---|---|
| 1 · Instalar o programa | confere o espaço livre (~2,2 GB), baixa o que está na tabela abaixo e confere cada arquivo pelo SHA-256 |
| 2 · Atualizar | pergunta se quer uma cópia de segurança da configuração; confere cada item contra a versão fixada e reinstala só o que difere. Não baixa código: atualizar o código é com você (`git pull`, ou um `.zip` novo) |
| 3 · Verificar a instalação | uma linha por item, sem mudar nada |
| 4 · Remover | mostra o que vai sair e pede que você digite `sim`; as suas configurações só saem com uma segunda confirmação |
| 5 · Sair | fecha sem fazer nada |

Se um download falhar, escolha a mesma opção de novo: o que já veio fica guardado e o que já está certo é pulado.

## Nada vai para o Python do computador

Você não precisa ter Python instalado. O instalador põe um Python próprio dentro da pasta do programa (`Program/External/Runtime/`), e o programa sempre abre com ele — mesmo que o Windows tenha outro Python instalado. Nada é instalado no Python do computador, e nada dele é usado.

## O que o instalador baixa, e de onde

Só de fonte oficial.

| O que | Fonte oficial | Onde fica |
|---|---|---|
| Python portátil 3.11.9 (o «Windows embeddable package») | python.org | `Program/External/Runtime/` |
| pip, para o Python portátil | bootstrap.pypa.io (PyPA) | dentro do Runtime |
| pywebview, pywin32, numpy, openai, tiktoken | PyPI, pelo pip do Python portátil | `Program/External/Runtime/Lib/site-packages/` |
| Tree-sitter (a leitura da sintaxe) e o leitor do modelo de embedding (`llama-cpp-python` e o que ele exige) | PyPI, pelo pip do Python portátil; o `llama-cpp-python` vem do índice de rodas do próprio projeto (abetlen.github.io/llama-cpp-python) | `Program/Dependencies/` |
| D3 7.9.0 | cdn.jsdelivr.net | `Program/External/libraries/d3.min.js` |
| Marked 15.0.12 | cdn.jsdelivr.net | `Program/External/libraries/marked.min.js` |
| Prism 1.30.0 (JS e CSS) | cdn.jsdelivr.net, o CDN que o prismjs.com indica | `Program/External/libraries/prism.js`, `prism.css` |
| Modelo de embedding nomic-embed-text-v2-moe (GGUF, 913 MB) | huggingface.co/nomic-ai, o repositório oficial da Nomic | `Program/External/ai-models/embeddings/` |

As versões das bibliotecas Python estão fixadas dentro do próprio `instalar.bat` (rotina `:escrever_requirements`): as do Python portátil e as de `Program/Dependencies/`. O instalador funciona sozinho, sem outro arquivo ao lado.

## O que é seu e não deve ser publicado com conteúdo

A pasta `Program/Internal/config/` guarda a configuração do programa. Três arquivos dela guardam dados do seu uso — nomes e descrições dos seus projetos, os itens que você abriu por último:

- `projetos-descricoes.json`
- `projetos-grupos.json`
- `acesso-rapido-recentes.json`

Se você publicar o programa, publique a versão de fábrica deles (sem os seus dados). Faltando qualquer arquivo de configuração, o programa usa o padrão de fábrica dele (e grava o arquivo quando você salvar alguma mudança).

Também ficam no seu computador, e não vão ao repositório: `Program/External/`, `Program/Dependencies/`, `Program/Internal/cache/`, `Program/Internal/logs/` (o instalador e o uso geram), `Files/` (os dados dos seus projetos) e `Arquivos/` (a sua biblioteca da aba Arquivos: agentes, comandos, hooks, instruções base, MCPs e skills). As duas últimas o programa cria na primeira vez que abre.

## Créditos

O Mapa do código é feito em cima do trabalho de outros projetos de código aberto. Obrigado a todos eles.

### O que o instalador baixa

Estes não vêm no repositório: o `instalar.bat` baixa cada um da fonte oficial, e cada um chega com a licença dele. A tabela diz quem é o autor e qual é a licença.

| Projeto | Para que serve aqui | Autor | Licença |
|---|---|---|---|
| [Python](https://www.python.org/) 3.11.9 | roda o programa | Python Software Foundation | PSF License |
| [pip](https://pip.pypa.io/) | instala as bibliotecas no Python próprio | Python Packaging Authority | MIT |
| [pywebview](https://github.com/r0x0r/pywebview) | a janela do programa | Roman Sirokov e colaboradores | BSD-3-Clause |
| [pywin32](https://github.com/mhammond/pywin32) | acesso ao Windows | Mark Hammond e colaboradores | PSF License |
| [NumPy](https://numpy.org/) | as contas da busca semântica | NumPy Developers | BSD-3-Clause |
| [OpenAI Python](https://github.com/openai/openai-python) | conversa com modelos por API compatível | OpenAI | Apache-2.0 |
| [tiktoken](https://github.com/openai/tiktoken) | conta os tokens | OpenAI e Shantanu Jain | MIT |
| [py-tree-sitter](https://github.com/tree-sitter/py-tree-sitter) | lê a sintaxe do código | Max Brunsfeld e colaboradores | MIT |
| [tree-sitter-language-pack](https://github.com/Goldziher/tree-sitter-language-pack) | as gramáticas das linguagens | Na'aman Hirschfeld e colaboradores (cada gramática com a licença do seu autor) | MIT e Apache-2.0 |
| [tree-sitter-c-sharp](https://github.com/tree-sitter/tree-sitter-c-sharp), [tree-sitter-embedded-template](https://github.com/tree-sitter/tree-sitter-embedded-template), [tree-sitter-yaml](https://github.com/tree-sitter-grammars/tree-sitter-yaml) | gramáticas de C#, templates embutidos e YAML | Max Brunsfeld, Damien Guard, Amaan Qureshi, Ika e colaboradores do Tree-sitter | MIT |
| [llama-cpp-python](https://github.com/abetlen/llama-cpp-python) (com o [llama.cpp](https://github.com/ggml-org/llama.cpp)) | roda o modelo de embedding no computador | Andrei Betlen; The ggml authors | MIT |
| [Jinja2](https://github.com/pallets/jinja) e [MarkupSafe](https://github.com/pallets/markupsafe) | exigidos pelo llama-cpp-python | Pallets | BSD-3-Clause |
| [DiskCache](https://github.com/grantjenks/python-diskcache) | exigido pelo llama-cpp-python | Grant Jenks | Apache-2.0 |
| [typing-extensions](https://github.com/python/typing_extensions) | exigido pelo llama-cpp-python | Python Software Foundation | PSF-2.0 |
| [D3](https://d3js.org/) 7.9.0 | os gráficos e o mapa | Mike Bostock | ISC |
| [Marked](https://marked.js.org/) 15.0.12 | mostra Markdown na tela | Christopher Jeffrey e colaboradores | MIT |
| [Prism](https://prismjs.com/) 1.30.0 | as cores do código na tela | Lea Verou e colaboradores | MIT |
| [nomic-embed-text-v2-moe](https://huggingface.co/nomic-ai/nomic-embed-text-v2-moe-GGUF) | o modelo de embedding da busca semântica | Nomic AI | Apache-2.0 |

### O que vem no repositório

Os ícones de tipo de arquivo e de pasta vêm do tema **Material Icon Theme**:

| | |
|---|---|
| Projeto | Material Icon Theme — <https://github.com/material-extensions/vscode-material-icon-theme> |
| Autor | Material Extensions (Copyright © 2025 Material Extensions) |
| Licença | MIT (texto abaixo) |
| O que veio de lá | os 626 `.svg` de `Program/Assets/icons/arquivos/` e os 303 `.svg` de `Program/Assets/icons/pastas/` |

O `Program/Assets/icons/mapa.json` (qual extensão ou nome de pasta usa qual ícone) foi gerado a partir da tabela do mesmo tema e é do Mapa do código.

### Licença dos ícones

```
The MIT License (MIT)
Copyright (c) 2025 Material Extensions

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
