"""Verificação › «Import sem uso»: que nomes um arquivo importa e nunca usa?

Pergunta deste arquivo, e só ela (discussão «Melhorias gerais do programa», D45b).
Quem chama é `analise.py::run_diagnostics`, com a árvore do Tree-sitter que ela já
montou para achar os erros de sintaxe — o arquivo não é lido duas vezes.

Por que a árvore, e não o que o Índice de Identificadores e o Grafo de imports
guardam: nenhuma rotina grava o NOME trazido por cada import com a linha dele (o
Grafo guarda arquivo → arquivo). A árvore dá os dois, e na mesma passada.

Só Python, JavaScript e TypeScript, onde o import nomeia o que traz. Um nome conta
como usado quando aparece de novo no arquivo como identificador, fora da própria
linha de import.

⚠️ O QUE NÃO SE MARCA (de propósito — seria aviso falso):
  - `from x import *` — não dá para saber que nomes vieram;
  - arquivo `__init__.py` — import ali é reexportação, quem usa é quem importa o pacote;
  - módulo Python que outro arquivo lê com `from x import *` (`constantes.py`, os
    `*_constantes.py`): é a «porta única», e o import ali também é reexportação.
    Quem casa os dois é `analise.py`, no fim da passada (`lidos_por_estrela`);
  - nome listado em `__all__` — também é reexportação;
  - import feito pelo efeito: a linha com `# noqa` (Python) ou o `import 'x'` sem
    nome (JavaScript), que não traz nome nenhum.
"""

import os
import re

_NOQA = re.compile(r'#\s*noqa\b', re.IGNORECASE)
_LINGUAGENS = ('Python', 'JavaScript', 'TypeScript')
_IDENTIFICADORES = ('identifier', 'type_identifier', 'shorthand_property_identifier',
                    'property_identifier')


def _txt(no):
    return no.text.decode('utf-8', errors='replace')


def _nomes_python(no):
    """`[(nome, nó)]` trazidos por um `import_statement`/`import_from_statement`."""
    saida = []
    if no.type == 'import_statement':
        for filho in no.named_children:
            if filho.type == 'aliased_import':
                alias = filho.child_by_field_name('alias')
                if alias is not None:
                    saida.append((_txt(alias), no))
            elif filho.type == 'dotted_name':
                saida.append((_txt(filho).split('.')[0], no))      # `import a.b` traz `a`
    elif no.type == 'import_from_statement':
        if any(f.type == 'wildcard_import' for f in no.children):
            return []
        modulo = no.child_by_field_name('module_name')
        for filho in no.named_children:
            if modulo is not None and filho.id == modulo.id:
                continue
            if filho.type == 'aliased_import':
                alias = filho.child_by_field_name('alias')
                if alias is not None:
                    saida.append((_txt(alias), no))
            elif filho.type == 'dotted_name':
                saida.append((_txt(filho).split('.')[-1], no))
    return saida


def _nomes_js(no):
    """`[(nome, nó)]` de um `import_statement` do JavaScript/TypeScript."""
    saida = []
    clausula = next((f for f in no.named_children if f.type == 'import_clause'), None)
    if clausula is None:
        return []          # `import 'x'`: pelo efeito, não traz nome
    pilha = list(clausula.named_children)
    while pilha:
        atual = pilha.pop()
        if atual.type == 'identifier':
            saida.append((_txt(atual), no))
        elif atual.type == 'import_specifier':
            alias = atual.child_by_field_name('alias') or atual.child_by_field_name('name')
            if alias is not None:
                saida.append((_txt(alias), no))
        elif atual.type in ('named_imports', 'namespace_import'):
            pilha.extend(atual.named_children)
    return saida


def lidos_por_estrela(arvore, lang):
    """Os módulos que este arquivo lê com `from x import *` — o último pedaço do
    nome (`from .constantes import *` → `constantes`). Só Python."""
    if lang != 'Python' or arvore is None:
        return set()
    nomes = set()
    for no in arvore.root_node.named_children:
        if no.type == 'import_from_statement' and any(f.type == 'wildcard_import' for f in no.children):
            modulo = no.child_by_field_name('module_name')
            if modulo is not None:
                nomes.add(_txt(modulo).strip('.').split('.')[-1])
    return nomes


def _nomes_em_all(raiz):
    """Os textos listados em `__all__ = [...]` (Python)."""
    nomes = set()
    for no in raiz.named_children:
        alvo = no.named_children[0] if no.type == 'expression_statement' and no.named_children else no
        if alvo.type != 'assignment':
            continue
        esquerda = alvo.child_by_field_name('left')
        if esquerda is None or _txt(esquerda) != '__all__':
            continue
        direita = alvo.child_by_field_name('right')
        if direita is not None:
            nomes.update(re.findall(r'''['"]([^'"]+)['"]''', _txt(direita)))
    return nomes


def imports_sem_uso(arvore, lang, fpath, linhas):
    """`[{'linha', 'coluna', 'nome'}]` dos nomes importados e nunca usados no arquivo."""
    if lang not in _LINGUAGENS or arvore is None:
        return []
    if lang == 'Python' and os.path.basename(fpath) == '__init__.py':
        return []
    raiz = arvore.root_node
    trazidos = []          # (nome, nó do import)
    usos = {}              # nome → quantas vezes aparece fora de um import
    pilha = [(raiz, False)]
    while pilha:
        no, dentro_de_import = pilha.pop()
        if no.type in ('import_statement', 'import_from_statement'):
            trazidos.extend(_nomes_python(no) if lang == 'Python' else _nomes_js(no))
            dentro_de_import = True
        elif not dentro_de_import and no.type in _IDENTIFICADORES:
            nome = _txt(no)
            usos[nome] = usos.get(nome, 0) + 1
        for filho in no.children:
            pilha.append((filho, dentro_de_import))
    if not trazidos:
        return []
    exportados = _nomes_em_all(raiz) if lang == 'Python' else set()
    saida, vistos = [], set()
    for nome, no in trazidos:
        if not nome or usos.get(nome) or nome in exportados or (nome, no.id) in vistos:
            continue
        vistos.add((nome, no.id))
        linha = no.start_point[0] + 1
        texto = linhas[linha - 1] if 1 <= linha <= len(linhas) else ''
        if lang == 'Python' and _NOQA.search(texto):
            continue
        saida.append({'linha': linha, 'coluna': no.start_point[1] + 1, 'nome': nome})
    saida.sort(key=lambda x: (x['linha'], x['nome']))
    return saida
