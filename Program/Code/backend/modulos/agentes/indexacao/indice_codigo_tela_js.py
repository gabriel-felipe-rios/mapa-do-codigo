"""Os eventos que o JavaScript liga à tela (`addEventListener('click', f)`,
`x.onclick = f`).

Mixin do `_Coletor` (`indice_codigo_extra.py`). A captura de texto de tela saiu
com a tela «Tudo que existe» (discussão «Melhorias gerais do programa», D13 e P5):
sem definição exata do que aparece no aplicativo, ler a sintaxe não separa isso.
"""

from .indice_codigo_html import nome_do_evento
from .indice_codigo_regras import (
    ATRIBUTO_DE_EVENTO, NOS_FUNCAO_ANONIMA, NOS_TEXTO,
)

_LINGUAGENS_JS = ('JavaScript', 'TypeScript')


def _txt(no):
    return no.text.decode('utf-8', errors='replace')


class TelaJsMixin:

    # ── JavaScript: eventos ───────────────────────────────

    def evento_na_chamada(self, no, funcao, lista, linha):
        """`x.addEventListener('click', f)`."""
        if funcao is None:
            return
        texto = _txt(funcao).strip()
        primeiro = lista[0] if lista else None
        literal = (self.valor_do_literal(primeiro)
                   if primeiro is not None and primeiro.type in NOS_TEXTO[self.lang] else None)
        if (self.lang in _LINGUAGENS_JS and funcao.type == 'member_expression'
                and texto.endswith('.addEventListener') and literal and len(lista) > 1):
            receptor = funcao.child_by_field_name('object')
            self.evento_js(literal, receptor, lista[1], linha)

    def evento_js(self, evento, receptor, tratador, linha):
        if tratador.type == 'identifier':
            funcao = _txt(tratador)
        elif tratador.type in NOS_FUNCAO_ANONIMA:
            funcao = '(função anônima)'
        else:
            return
        rotulo = self.rotulo_do_receptor(receptor)
        if rotulo:
            self.bloco['eventos'].append({
                'nome': nome_do_evento(evento, rotulo), 'evento': evento, 'linha': linha,
                'funcao': funcao, 'trecho': self.trecho(linha)})

    def rotulo_do_receptor(self, receptor):
        """`#salvar` para `document.getElementById('salvar')`; senão o próprio texto."""
        if receptor is None:
            return None
        if receptor.type == 'call_expression':
            f = receptor.child_by_field_name('function')
            args = receptor.child_by_field_name('arguments')
            if f is not None and args is not None and args.named_children:
                primeiro = args.named_children[0]
                valor = self.valor_do_literal(primeiro) if primeiro.type in NOS_TEXTO[self.lang] else None
                if valor and _txt(f).endswith('getElementById'):
                    return '#' + valor
                if valor and _txt(f).endswith('querySelector'):
                    return valor[:30]
            return None
        texto = ' '.join(_txt(receptor).split())
        return texto[:30] if texto else None

    def atribuicao_de_tela(self, no, linha):
        esquerda, direita = no.child_by_field_name('left'), no.child_by_field_name('right')
        if esquerda is None or direita is None or esquerda.type != 'member_expression':
            return
        propriedade = esquerda.child_by_field_name('property')
        nome = _txt(propriedade) if propriedade is not None else ''
        if ATRIBUTO_DE_EVENTO.match(nome):
            if direita.type == 'identifier' or direita.type in NOS_FUNCAO_ANONIMA:
                self.evento_js(ATRIBUTO_DE_EVENTO.match(nome).group(1),
                               esquerda.child_by_field_name('object'), direita, linha)
