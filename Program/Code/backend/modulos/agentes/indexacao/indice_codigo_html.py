"""A parte do HTML da lista à parte do Índice do código: achados no código,
eventos escritos na marcação (`onclick="salvar()"`) e o JavaScript embutido em
`<script>`.

Só entra o que está escrito inteiro na página: texto com `{{` ou `{%` (modelo de
template) é de outro motor e fica de fora, e o `<script src="x">` não é lido aqui
— ele vira ligação no Grafo de Imports. O JavaScript embutido é lido pela mesma
extração dos arquivos `.js`, com a linha-base do elemento somada.
"""

import re

from modulos.treesitter import make_parser

from .indice_codigo_achados import aplicar as aplicar_achados
from .indice_codigo_regras import (
    ATRIBUTO_DE_EVENTO, EVENTO_EM_PORTUGUES, LIMITE_DO_TRECHO, TIPOS_DE_SCRIPT_JS,
)

CHAVES_DE_LISTA = ('escopos', 'definicoes', 'escritas', 'leituras', 'retornos', 'classes',
                   'chamadas', 'campos', 'achados', 'eventos',
                   'operacoes_disco')

_FUNCAO_DO_VALOR = re.compile(r'^\s*([A-Za-z_$][\w$.]*)\s*\(')


def novo_bloco():
    return {chave: [] for chave in CHAVES_DE_LISTA}


def juntar(bloco, outro):
    for chave in CHAVES_DE_LISTA:
        bloco[chave].extend(outro.get(chave) or [])


def nome_do_evento(evento, rotulo):
    return '%s em %s' % (EVENTO_EM_PORTUGUES.get(evento, evento), rotulo)


def _txt(no):
    return no.text.decode('utf-8', errors='replace')


def _trecho(linhas, linha):
    if 1 <= linha <= len(linhas):
        return linhas[linha - 1].strip()[:LIMITE_DO_TRECHO]
    return ''


def _filho(no, tipo):
    for filho in no.children:
        if filho.type == tipo:
            return filho
    return None


def _atributos(tag_aberta):
    """`[(nome em minúsculas, valor ou None, nó)]` dos atributos de uma `start_tag`."""
    saida = []
    for attr in tag_aberta.children:
        if attr.type != 'attribute':
            continue
        nome = _filho(attr, 'attribute_name')
        if nome is None:
            continue
        valor = None
        entre_aspas = _filho(attr, 'quoted_attribute_value')
        cru = _filho(attr, 'attribute_value')
        if entre_aspas is not None:
            interno = _filho(entre_aspas, 'attribute_value')
            valor = _txt(interno) if interno is not None else ''
        elif cru is not None:
            valor = _txt(cru)
        saida.append((_txt(nome).strip().lower(), valor, attr))
    return saida


def _rotulo(elemento, tag, atributos):
    """Como a pessoa chama o elemento: o texto dele; senão o `id`; senão a etiqueta."""
    texto = ' '.join(' '.join(_txt(f) for f in elemento.children if f.type == 'text').split())
    if texto:
        return texto[:30]
    for nome, valor, _no in atributos:
        if nome == 'id' and valor:
            return '#' + valor
    return tag


def extrair_html(root, linhas, extrair_js):
    """O bloco de um arquivo HTML. `extrair_js(raiz, base)` devolve o bloco do
    JavaScript embutido (a extração dos `.js`) já com a linha-base somada."""
    bloco = novo_bloco()
    parser_js = None
    pilha = [root]
    while pilha:
        no = pilha.pop()
        if no.type in ('element', 'script_element', 'style_element'):
            aberta = _filho(no, 'start_tag') or _filho(no, 'self_closing_tag')
            if aberta is not None:
                etiqueta = _filho(aberta, 'tag_name')
                tag = _txt(etiqueta).strip().lower() if etiqueta is not None else ''
                atributos = _atributos(aberta)
                _atributos_da_tag(no, tag, atributos, linhas, bloco)
                if tag == 'script':
                    tipo = dict((n, v) for n, v, _x in atributos).get('type') or ''
                    tem_src = any(n == 'src' for n, _v, _x in atributos)
                    cru = _filho(no, 'raw_text')
                    if cru is not None and not tem_src and tipo.strip().lower() in TIPOS_DE_SCRIPT_JS:
                        if parser_js is None:
                            parser_js = make_parser('JavaScript')
                        if parser_js is not None:
                            try:
                                arvore = parser_js.parse(cru.text)
                                juntar(bloco, extrair_js(arvore.root_node, cru.start_point[0]))
                            except Exception:
                                pass
        for filho in reversed(no.children):
            pilha.append(filho)
    return bloco


def _atributos_da_tag(elemento, tag, atributos, linhas, bloco):
    rotulo = None
    for nome, valor, attr in atributos:
        if valor is None:
            continue
        linha = attr.start_point[0] + 1
        # O valor de um atributo é texto: valem as regras de `texto` (D10) — é
        # por aqui que entram os endereços de `src`, `href` e `action`.
        aplicar_achados(valor, 'aspas', linha, lambda n: _trecho(linhas, n), bloco)
        achou = ATRIBUTO_DE_EVENTO.match(nome)
        if achou:
            if rotulo is None:
                rotulo = _rotulo(elemento, tag, atributos)
            chamada = _FUNCAO_DO_VALOR.match(valor)
            bloco['eventos'].append({
                'nome': nome_do_evento(achou.group(1), rotulo), 'evento': achou.group(1),
                'linha': linha, 'funcao': chamada.group(1) if chamada else valor.strip()[:40],
                'trecho': _trecho(linhas, linha)})
