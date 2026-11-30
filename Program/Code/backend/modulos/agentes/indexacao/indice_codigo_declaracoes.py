"""As declarações da lista à parte do Índice do código: que nó declara uma
variável ou constante, em cada linguagem, e qual das duas ele declara.

Mixin do `_Coletor` (`indice_codigo_extra.py`): usa `self.lang`. As tabelas e a
regra de cada linguagem estão em `indice_codigo_regras.py`; aqui só se lê a
árvore. O que a linguagem não garante pela própria sintaxe não entra (D73, D131).
"""

import re

from modulos.treesitter import FUNCOES_COMO_VALOR

from .indice_codigo_regras import NO_DECLARADOR

_LINGUAGENS_JS = ('JavaScript', 'TypeScript')
_FINAL = re.compile(r'\bfinal\b')


def _txt(no):
    return no.text.decode('utf-8', errors='replace')


class DeclaracoesMixin:

    def declarados(self, no, esc):
        """`[(nó do nome, tipo ou None, com valor?)]` de um nó que declara nomes.
        `tipo` `None` quer dizer «decide o Python»."""
        lang, tipo = self.lang, no.type
        if lang == 'Python':
            esq = no.child_by_field_name('left') if tipo == 'assignment' else None
            return [(esq, None, False)] if esq is not None and esq.type == 'identifier' else []
        if tipo == NO_DECLARADOR.get(lang):
            return self.declarador(no, lang)
        if lang == 'Go':
            if tipo in ('const_spec', 'var_spec'):
                ids = [c for c in no.children if c.type == 'identifier']
                com_valor = any(c.type == 'expression_list' for c in no.children)
                return [(i, 'constant' if tipo == 'const_spec' else 'variable', com_valor)
                        for i in ids]
            if tipo == 'short_var_declaration':
                esq = no.child_by_field_name('left')
                return [(i, 'variable', True) for i in (esq.named_children if esq is not None else [])
                        if i.type == 'identifier']
        if lang == 'Rust':
            if tipo in ('const_item', 'static_item'):
                nome = no.child_by_field_name('name')
                mutavel = any(c.type == 'mutable_specifier' for c in no.children)
                if nome is not None:
                    return [(nome, 'variable' if tipo == 'static_item' and mutavel else 'constant',
                             no.child_by_field_name('value') is not None)]
            if tipo == 'let_declaration':
                padrao = no.child_by_field_name('pattern')
                if padrao is not None and padrao.type == 'identifier':
                    return [(padrao, 'variable', no.child_by_field_name('value') is not None)]
        if lang in ('C', 'C++'):
            if tipo == 'preproc_def':
                nome = no.child_by_field_name('name')
                return [(nome, 'constant', False)] if nome is not None else []
            if tipo == 'declaration':
                constante = any(c.type in ('type_qualifier', 'storage_class_specifier')
                                and _txt(c) in ('const', 'constexpr') for c in no.children)
                saida = []
                for c in no.children:
                    if c.type == 'init_declarator':
                        d = c.child_by_field_name('declarator')
                        if d is not None and d.type == 'identifier':
                            saida.append((d, 'constant' if constante else 'variable', True))
                    elif c.type == 'identifier':
                        saida.append((c, 'constant' if constante else 'variable', False))
                return saida
        return []

    def declarador(self, no, lang):
        """O `variable_declarator` de JavaScript, TypeScript, Java e C#."""
        pai = no.parent
        valor = no.child_by_field_name('value')
        if lang in _LINGUAGENS_JS:
            nome = no.child_by_field_name('name')
            if nome is None or nome.type != 'identifier':
                return []
            if valor is not None and valor.type in FUNCOES_COMO_VALOR:
                return []     # função é símbolo (`SIMBOLO_PELO_VALOR`), não variável
            constante = pai is not None and pai.children and pai.children[0].type == 'const'
            return [(nome, 'constant' if constante else 'variable', valor is not None)]
        nome = no.child_by_field_name('name') or next(
            (c for c in no.children if c.type == 'identifier'), None)
        if nome is None or nome.type != 'identifier':
            return []
        if lang == 'Java':
            mods = [c for c in (pai.children if pai is not None else []) if c.type == 'modifiers']
            constante = any(_FINAL.search(_txt(m)) for m in mods)
        else:   # C#: o declarador mora dentro de `variable_declaration`
            avo = pai.parent if pai is not None else None
            constante = avo is not None and any(
                c.type == 'modifier' and _txt(c) in ('const', 'readonly') for c in avo.children)
        com_valor = valor is not None or len(no.named_children) > 1
        return [(nome, 'constant' if constante else 'variable', com_valor)]
