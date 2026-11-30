"""O que cada arquivo importa — lido pela árvore do Tree-sitter, nas nove
linguagens com símbolo — e o que cada página HTML carrega por `<script src>` e
`<link rel="stylesheet">`.

`analise_grafo.py::analyze_imports` monta os arquivos e as arestas; aqui mora a
parte que depende da linguagem. A regra é a mesma em todas: **resolução por
existência** (D106). O especificador só vira aresta se o caminho que ele aponta
EXISTE entre os arquivos do projeto — nunca por palpite, e import de biblioteca
de fora (`import os`, `"fmt"`, `<stdio.h>`) não acha arquivo e some sozinho.

Python e JavaScript/TypeScript, quando o binding da gramática não está na
máquina, caem no regex de antes (`ligar_por_regex`); as outras linguagens ficam
sem aresta nesse caso, como ficavam.

Os nomes de nó foram conferidos com um trecho de cada linguagem.
"""

import os
import re

from modulos.treesitter import make_parser

_PY_IMPORT = re.compile(
    r'^(?:from\s+([\w.]+)\s+import|import\s+([\w.,\s]+))',
    re.MULTILINE
)
_JS_IMPORT = re.compile(
    r"""(?:import\s+(?:.*?\s+from\s+)?|require\s*\(\s*)['"](\.\.?/[^'"]+)['"]"""
)
_EXTS_JS = ('', '.js', '.jsx', '.ts', '.tsx', '.mts', '.cts')


def _txt(no):
    return no.text.decode('utf-8', errors='replace')


def _chave(caminho):
    return os.path.normcase(os.path.normpath(caminho))


def _conteudo_da_string(no):
    """O texto de um literal de string, sem as aspas."""
    for filho in no.children:
        if filho.type in ('string_fragment', 'string_content',
                          'interpreted_string_literal_content'):
            return _txt(filho)
    texto = _txt(no)
    return texto[1:-1] if len(texto) >= 2 and texto[0] in '"\'`' else ''


class Indices:
    """O que as resoluções consultam: os arquivos do projeto, e três atalhos."""

    def __init__(self, all_files, pastas):
        self.pastas = list(pastas)
        self.por_chave = {_chave(p): p for p in all_files}
        self.java = {}          # 'C.java' → [caminhos]
        self.go_pastas = {}     # pasta normalizada → [arquivos .go]
        self.namespaces = {}    # nome do namespace C# → [caminhos]
        for caminho in all_files:
            nome = os.path.basename(caminho)
            if nome.endswith('.java'):
                self.java.setdefault(nome, []).append(caminho)
            elif nome.endswith('.go'):
                pasta = _chave(os.path.dirname(caminho)).replace('\\', '/')
                self.go_pastas.setdefault(pasta, []).append(caminho)

    def achar(self, caminho):
        """O caminho do projeto que corresponde a `caminho`, ou `None`."""
        return self.por_chave.get(_chave(caminho))

    def achar_qualquer(self, caminho):
        """Como `achar`, mas de QUALQUER extensão: o arquivo existe e está dentro
        de uma pasta de trabalho (o `.css` de uma página não é nó do grafo)."""
        caminho = os.path.normpath(caminho)
        if not os.path.isfile(caminho):
            return None
        dentro = any(_chave(caminho).startswith(_chave(p)) for p in self.pastas)
        return caminho if dentro else None


# ── Ler o que o arquivo importa ──────────────────────────────────────────

def _nome_do_namespace(no):
    for filho in no.children:
        if filho.type in ('qualified_name', 'identifier'):
            return _txt(filho)
    return None


def _importacoes_python(raiz):
    saida = []
    pilha = [raiz]
    while pilha:
        no = pilha.pop()
        if no.type == 'import_statement':
            for filho in no.named_children:
                alvo = filho.child_by_field_name('name') if filho.type == 'aliased_import' else filho
                if alvo is not None and alvo.type == 'dotted_name':
                    saida.append({'modulo': _txt(alvo), 'pontos': 0, 'nomes': []})
        elif no.type == 'import_from_statement':
            modulo = no.child_by_field_name('module_name')
            if modulo is None:
                continue
            pontos, nome = 0, ''
            if modulo.type == 'relative_import':
                prefixo = next((c for c in modulo.children if c.type == 'import_prefix'), None)
                pontos = len(_txt(prefixo)) if prefixo is not None else 0
                dotted = next((c for c in modulo.children if c.type == 'dotted_name'), None)
                nome = _txt(dotted) if dotted is not None else ''
            else:
                nome = _txt(modulo)
            nomes = []
            for i, filho in enumerate(no.children):
                if no.field_name_for_child(i) != 'name':
                    continue
                alvo = filho.child_by_field_name('name') if filho.type == 'aliased_import' else filho
                if alvo is not None and alvo.type == 'dotted_name':
                    nomes.append(_txt(alvo))
            saida.append({'modulo': nome, 'pontos': pontos, 'nomes': nomes})
            continue
        else:
            pilha.extend(no.children)
    return saida


def _importacoes_js(raiz):
    saida = []
    pilha = [raiz]
    while pilha:
        no = pilha.pop()
        pilha.extend(no.children)
        texto = None
        if no.type in ('import_statement', 'export_statement'):
            origem = no.child_by_field_name('source')
            if origem is not None and origem.type == 'string':
                texto = _conteudo_da_string(origem)
        elif no.type == 'call_expression':
            funcao = no.child_by_field_name('function')
            args = no.child_by_field_name('arguments')
            if (funcao is not None and (funcao.type == 'import' or _txt(funcao) == 'require')
                    and args is not None and args.named_children
                    and args.named_children[0].type == 'string'):
                texto = _conteudo_da_string(args.named_children[0])
        if texto and texto.startswith(('./', '../')):
            saida.append({'caminho': texto})
    return saida


def _importacoes_rust(raiz):
    saida = []
    for no in raiz.children:
        if no.type == 'mod_item' and no.child_by_field_name('body') is None:
            nome = no.child_by_field_name('name')
            if nome is not None:
                saida.append({'mod': _txt(nome)})
        elif no.type == 'use_declaration':
            arg = no.child_by_field_name('argument')
            if arg is None:
                continue
            nomes = []
            if arg.type == 'scoped_use_list':
                caminho = arg.child_by_field_name('path')
                lista = arg.child_by_field_name('list')
                nomes = [_txt(c) for c in (lista.named_children if lista is not None else [])
                         if c.type == 'identifier']
                arg = caminho
            if arg is not None and _txt(arg).split('::')[0] in ('crate', 'self', 'super'):
                saida.append({'use': _txt(arg).split('::'), 'nomes': nomes})
    return saida


def ler_do_arquivo(lang, parser, fonte):
    """`(importações, namespaces)` de um arquivo, pela árvore; `None` se não leu."""
    try:
        raiz = parser.parse(fonte).root_node
    except Exception:
        return None
    namespaces = []
    saida = []
    if lang == 'Python':
        saida = _importacoes_python(raiz)
    elif lang in ('JavaScript', 'TypeScript'):
        saida = _importacoes_js(raiz)
    elif lang == 'Rust':
        saida = _importacoes_rust(raiz)
    else:
        pilha = [raiz]
        while pilha:
            no = pilha.pop()
            pilha.extend(no.children)
            if lang == 'C#' and no.type == 'using_directive':
                nome = next((_txt(c) for c in reversed(no.named_children)
                             if c.type in ('qualified_name', 'identifier')), None)
                if nome:
                    saida.append({'namespace': nome})
            elif lang == 'C#' and no.type in ('namespace_declaration',
                                              'file_scoped_namespace_declaration'):
                nome = _nome_do_namespace(no)
                if nome:
                    namespaces.append(nome)
            elif lang == 'Java' and no.type == 'import_declaration':
                alvo = next((c for c in no.children if c.type == 'scoped_identifier'), None)
                if alvo is not None and not any(c.type == 'asterisk' for c in no.children):
                    saida.append({'java': _txt(alvo)})
            elif lang == 'Go' and no.type == 'import_spec':
                texto = next((c for c in no.children if c.type == 'interpreted_string_literal'), None)
                if texto is not None:
                    saida.append({'go': _conteudo_da_string(texto)})
            elif lang in ('C', 'C++') and no.type == 'preproc_include':
                texto = next((c for c in no.children if c.type == 'string_literal'), None)
                if texto is not None:
                    saida.append({'incluir': _conteudo_da_string(texto)})
    return saida, namespaces


# ── Resolver para um arquivo do projeto (só o que existe) ────────────────

def _py(imp, fpath, idx):
    partes = imp['modulo'].split('.') if imp['modulo'] else []
    raizes = [os.path.dirname(fpath)]
    if imp['pontos']:
        for _ in range(imp['pontos'] - 1):
            raizes[0] = os.path.dirname(raizes[0])
    else:
        raizes += idx.pastas
    achados = []
    for raiz in raizes:
        base = os.path.join(raiz, *partes) if partes else raiz
        candidatos = ([base + '.py', os.path.join(base, '__init__.py')] if partes
                      else [os.path.join(base, '__init__.py')] if imp['pontos'] else [])
        for caminho in candidatos:
            achado = idx.achar(caminho)
            if achado:
                achados.append(achado)
                break
        # `from pacote import modulo`: o nome importado também pode ser arquivo.
        for nome in imp['nomes']:
            sub = os.path.join(base, *nome.split('.'))
            achado = idx.achar(sub + '.py') or idx.achar(os.path.join(sub, '__init__.py'))
            if achado:
                achados.append(achado)
    return achados


def _js(imp, fpath, idx):
    base = os.path.normpath(os.path.join(os.path.dirname(fpath), imp['caminho']))
    candidatos = [base + e for e in _EXTS_JS] + [os.path.join(base, 'index.js'),
                                                  os.path.join(base, 'index.ts')]
    for caminho in candidatos:
        achado = idx.achar(caminho)
        if achado:
            return [achado]
    return []


def _csharp(imp, fpath, idx):
    return list(idx.namespaces.get(imp['namespace'], []))


def _java(imp, fpath, idx):
    segmentos = imp['java'].split('.')
    # `import static a.b.C.m;` tem o membro no fim: tenta cada prefixo.
    for n in range(len(segmentos), 1, -1):
        sufixo = ('/' + '/'.join(segmentos[:n]) + '.java').lower()
        for caminho in idx.java.get(segmentos[n - 1] + '.java', []):
            if _chave(caminho).replace('\\', '/').endswith(sufixo):
                return [caminho]
    return []


def _go(imp, fpath, idx):
    sufixo = '/' + imp['go'].strip('/').lower()
    achados = []
    for pasta, arquivos in idx.go_pastas.items():
        if ('/' + pasta.lstrip('/')).lower().endswith(sufixo):
            achados.extend(arquivos)
    return achados


def _c(imp, fpath, idx):
    for raiz in [os.path.dirname(fpath)] + idx.pastas:
        achado = idx.achar(os.path.join(raiz, imp['incluir']))
        if achado:
            return [achado]
    return []


def _pasta_do_modulo(fpath):
    pasta, nome = os.path.dirname(fpath), os.path.splitext(os.path.basename(fpath))[0]
    return pasta if nome in ('mod', 'lib', 'main') else os.path.join(pasta, nome)


def _raizes_do_crate(fpath, idx):
    pasta = os.path.dirname(fpath)
    for _ in range(8):
        if os.path.isfile(os.path.join(pasta, 'Cargo.toml')):
            return [os.path.join(pasta, 'src'), pasta]
        acima = os.path.dirname(pasta)
        if acima == pasta:
            break
        pasta = acima
    return list(idx.pastas)


def _rust(imp, fpath, idx):
    achados = []
    if 'mod' in imp:
        modulo = _pasta_do_modulo(fpath)
        for base in (os.path.dirname(fpath), modulo):
            for caminho in (os.path.join(base, imp['mod'] + '.rs'),
                            os.path.join(base, imp['mod'], 'mod.rs')):
                achado = idx.achar(caminho)
                if achado:
                    return [achado]
        return []
    partes = imp['use']
    if partes[0] == 'crate':
        raizes = _raizes_do_crate(fpath, idx)
    elif partes[0] == 'self':
        raizes = [_pasta_do_modulo(fpath)]
    else:   # super
        raizes = [os.path.dirname(_pasta_do_modulo(fpath))]
    caminhos = [partes[1:]] + [partes[1:] + [n] for n in imp['nomes']]
    for segmentos in caminhos:
        for n in range(len(segmentos), 0, -1):
            achado = None
            for raiz in raizes:
                sub = os.path.join(raiz, *segmentos[:n])
                achado = (idx.achar(sub + '.rs') or idx.achar(os.path.join(sub, 'mod.rs')))
                if achado:
                    break
            if achado:
                achados.append(achado)
                break
    return achados


_RESOLVEDORES = {'Python': _py, 'JavaScript': _js, 'TypeScript': _js, 'C#': _csharp,
                 'Java': _java, 'Go': _go, 'Rust': _rust, 'C': _c, 'C++': _c}


def resolver(lang, importacao, fpath, idx):
    """Os arquivos do projeto que esta importação aponta (lista, pode ser vazia)."""
    return _RESOLVEDORES[lang](importacao, fpath, idx)


def ligar_por_regex(lang, content, fpath, folder, all_files):
    """O motor de antes (Python e JavaScript/TypeScript), para quando o binding
    da gramática não está instalado. Devolve os caminhos de destino."""
    dir_of_file = os.path.dirname(fpath)
    achados = []
    if lang == 'Python':
        for m in _PY_IMPORT.finditer(content):
            mod = m.group(1) or m.group(2) or ''
            for part in mod.split(','):
                part = part.strip().lstrip('.')
                if not part:
                    continue
                mod_path = part.replace('.', os.sep)
                candidatos = [
                    os.path.normpath(os.path.join(dir_of_file, mod_path + '.py')),
                    os.path.normpath(os.path.join(dir_of_file, mod_path, '__init__.py')),
                    os.path.normpath(os.path.join(folder, mod_path + '.py')),
                    os.path.normpath(os.path.join(folder, mod_path, '__init__.py')),
                ]
                for cand in candidatos:
                    if cand in all_files and cand != fpath:
                        achados.append(cand)
                        break
    elif lang in ('JavaScript', 'TypeScript'):
        for m in _JS_IMPORT.finditer(content):
            base = os.path.normpath(os.path.join(dir_of_file, m.group(1)))
            candidatos = [base + e for e in _EXTS_JS if e != '.mjs'] + [
                os.path.join(base, 'index.js'), os.path.join(base, 'index.ts')]
            for cand in candidatos:
                if cand in all_files and cand != fpath:
                    achados.append(cand)
                    break
    return achados


# ── As páginas HTML ──────────────────────────────────────────────────────

def _valor_do_atributo(attr):
    for filho in attr.children:
        if filho.type == 'quoted_attribute_value':
            interno = next((c for c in filho.children if c.type == 'attribute_value'), None)
            return _txt(interno) if interno is not None else ''
        if filho.type == 'attribute_value':
            return _txt(filho)
    return None


def ligacoes_de_paginas(arquivos_html, raiz_do_arquivo_existe):
    """`<script src="x">` e `<link rel="stylesheet" href="x">` de cada página.

    `arquivos_html` é `[caminho]`; `raiz_do_arquivo_existe(caminho)` devolve o
    caminho do projeto se ele existe, senão `None` (qualquer extensão: o `.css`
    não é nó do grafo). Valor com `{` ou `$` (modelo de template), com
    `http(s)://` ou `//` não é arquivo do projeto e fica de fora. Devolve
    `[{pagina, alvo, linha, tipo: "script"|"estilo"}]` (caminhos absolutos).
    """
    parser = make_parser('HTML')
    if parser is None:
        return []
    saida = []
    for pagina in arquivos_html:
        try:
            with open(pagina, 'rb') as f:
                raiz = parser.parse(f.read(500 * 1024)).root_node
        except Exception:
            continue
        pilha = [raiz]
        while pilha:
            no = pilha.pop()
            pilha.extend(no.children)
            if no.type not in ('script_element', 'element'):
                continue
            aberta = next((c for c in no.children if c.type in ('start_tag', 'self_closing_tag')), None)
            if aberta is None:
                continue
            etiqueta = next((c for c in aberta.children if c.type == 'tag_name'), None)
            tag = _txt(etiqueta).lower() if etiqueta is not None else ''
            if tag not in ('script', 'link'):
                continue
            atributos = {}
            for attr in aberta.children:
                if attr.type != 'attribute':
                    continue
                nome = next((c for c in attr.children if c.type == 'attribute_name'), None)
                if nome is not None:
                    atributos[_txt(nome).lower()] = (_valor_do_atributo(attr), attr.start_point[0] + 1)
            if tag == 'script':
                valor, linha = atributos.get('src', (None, 0))
                tipo = 'script'
            elif 'stylesheet' in (atributos.get('rel', ('', 0))[0] or '').lower().split():
                valor, linha = atributos.get('href', (None, 0))
                tipo = 'estilo'
            else:
                continue
            if not valor or any(x in valor for x in '{$') or valor.startswith(('http://', 'https://', '//', '/', 'data:')):
                continue
            limpo = re.split(r'[?#]', valor)[0]
            alvo = raiz_do_arquivo_existe(os.path.join(os.path.dirname(pagina), limpo))
            if alvo:
                saida.append({'pagina': pagina, 'alvo': alvo, 'linha': linha, 'tipo': tipo})
    return saida
