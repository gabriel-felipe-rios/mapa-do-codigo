"""A extração da lista à parte do Índice do código: o que, além dos símbolos, um
arquivo de código escreve — variáveis e constantes, onde cada nome recebe valor,
classe-pai, chamadas escritas direto, campos de objeto,
achados no código (as regras de Configurações › Achados no código,
`indice_codigo_achados.py`), eventos e operações de disco.

`extrair_extra_do_arquivo` é chamada dentro da MESMA passada que já parseia o
arquivo (`indexacao.py::_idx_simbolos_do_arquivo`, D94): recebe a árvore pronta,
não abre o arquivo de novo. Só grava o que está escrito direto no código (D73):
nome montado na hora (`funcoes[nome]()`, `base + "/x"`) fica de fora, e a regra
de cada linguagem está em `indice_codigo_regras.py`.

Nunca levanta: qualquer exceção devolve `None` e o arquivo fica sem `extra` (o
resto da passada segue). O formato do bloco está no briefing da Fase 04.
"""

import re

from modulos.analise_io import extrair_por_arvore
from modulos.treesitter import simbolo_do_no

from .indice_codigo_achados import NOS_COMENTARIO, aplicar as aplicar_achados, sem_comentarios
from .indice_codigo_declaracoes import DeclaracoesMixin
from .indice_codigo_html import extrair_html, novo_bloco
from .indice_codigo_tela_js import TelaJsMixin
from .indice_codigo_regras import (
    CHAMADA_DIRETA, CONSTANTE_PYTHON, LIMITE_DO_TRECHO,
    LINGUAGENS_COM_EXTRA, NO_DECLARADOR, NO_RETORNO, NOMES_DE_CAMPO, NOS_ATRIBUICAO,
    NOS_CAMPO, NOS_CHAMADA, NOS_CLASSE, NOS_DE_INTERPOLACAO,
    NOS_PARAMETROS, NOS_SEM_LEITURA, NOS_TEXTO, PAIS_DA_CLASSE,
)

_DENTRO_DE = (('parenteses', re.compile(r'\(([^)]*)\)')),
              ('chaves', re.compile(r'\{([^}]*)\}')),
              ('colchetes', re.compile(r'\[([^\]]*)\]')))
_SO_ESPACOS = re.compile(r'''"[^"]*"|'[^']*'|\([^)]*\)|\{[^}]*\}|\[[^\]]*\]''')

_LINGUAGENS_JS = ('JavaScript', 'TypeScript')
_CAMPOS_QUE_NAO_SAO_LEITURA = ('name', 'attribute', 'field', 'property')
# Só estes nós embrulham o nome do pai (`implements A, B`); descer em outros
# acharia o `metaclass=M` de `class A(metaclass=M)` como se fosse pai.
_EMBRULHOS_DE_PAIS = ('type_list', 'extends_clause', 'implements_clause')
_FINAL = re.compile(r'\bfinal\b')


def _txt(no):
    return no.text.decode('utf-8', errors='replace')


def _primeiro_nome(no, profundidade=3):
    """O primeiro `identifier` dentro de `no` (até `profundidade` níveis)."""
    if no.type == 'identifier':
        return _txt(no)
    if profundidade > 0:
        for filho in no.named_children:
            achou = _primeiro_nome(filho, profundidade - 1)
            if achou:
                return achou
    return None


class _Coletor(DeclaracoesMixin, TelaJsMixin):
    """Percorre uma árvore uma vez e junta as listas do bloco."""

    def __init__(self, lang, linhas):
        self.lang = lang
        self.linhas = linhas
        self.bloco = novo_bloco()
        self.escopos = []        # {nome, tipo, inicio, fim, parametros(set)}
        self.defs = {}           # (id do escopo de função ou None, nome) → definição
        self.ocorrencias = []    # (nome, linha, escopos) — resolvidas no fim
        self.ignorar = set()     # ids de identificadores que são nome declarado ou alvo de `=`
        self.python_vistos = set()
        # Para os achados de `codigo` (`achados_no_codigo`): onde há comentário em
        # cada linha (colunas), as linhas de dentro de um texto de várias linhas,
        # e as linhas com chamada ou acesso a membro.
        self.comentarios_por_linha = {}
        self.linhas_de_texto = set()
        self.linhas_de_chamada = set()

    # ── utilidades ────────────────────────────────────────────────────────

    def trecho(self, linha):
        if 1 <= linha <= len(self.linhas):
            return self.linhas[linha - 1].strip()[:LIMITE_DO_TRECHO]
        return ''

    def funcao_de(self, esc):
        """`(id, nome)` do escopo function/method mais interno, ou `(None, None)`."""
        for sid in reversed(esc):
            if self.escopos[sid]['tipo'] != 'class':
                return sid, self.escopos[sid]['nome']
        return None, None

    # ── a passada ─────────────────────────────────────────────────────────

    def percorrer(self, raiz, base):
        pilha = [(raiz, (), False, None)]
        while pilha:
            no, esc, suprimido, campo = pilha.pop()
            esc_dos_filhos = esc
            novo = self.escopo_do_no(no, base)
            if novo is not None:
                self.escopos.append(novo)
                esc_dos_filhos = esc + (len(self.escopos) - 1,)
            self.visitar(no, esc, suprimido, campo, base)
            suprimir = suprimido or no.type in NOS_PARAMETROS or no.type in NOS_SEM_LEITURA
            filhos = no.children
            for i in range(len(filhos) - 1, -1, -1):
                nome_do_campo = no.field_name_for_child(i)
                pilha.append((filhos[i], esc_dos_filhos,
                              suprimir and nome_do_campo != 'value', nome_do_campo))

    def escopo_do_no(self, no, base):
        try:
            achado = simbolo_do_no(no, self.lang)
        except Exception:
            achado = None
        tipo = nome = None
        if achado is not None and achado[0] in ('function', 'method', 'class'):
            tipo, nome = achado
        elif self.lang in ('C', 'C++') and no.type == 'function_definition':
            alvo = no.child_by_field_name('declarator')
            while alvo is not None and alvo.type != 'identifier':
                alvo = alvo.child_by_field_name('declarator')
            if alvo is not None:
                tipo, nome = 'function', _txt(alvo)
        if tipo is None:
            return None
        return {'nome': nome, 'tipo': tipo, 'inicio': no.start_point[0] + 1 + base,
                'fim': no.end_point[0] + 1 + base,
                'parametros': self.parametros_de(no) if tipo != 'class' else set()}

    def parametros_de(self, no):
        alvo = no
        if no.type == 'variable_declarator':
            alvo = no.child_by_field_name('value') or no
        listas, nomes = [], set()
        pilha = [(alvo, 0)]
        while pilha:
            atual, prof = pilha.pop()
            for filho in atual.children:
                if filho.type in NOS_PARAMETROS:
                    listas.append(filho)
                elif prof < 2 and filho.type in ('function_declarator', 'pointer_declarator'):
                    pilha.append((filho, prof + 1))
        unico = alvo.child_by_field_name('parameter')  # `x => x + 1`
        if unico is not None and unico.type == 'identifier':
            nomes.add(_txt(unico))
        for lista in listas:
            for p in lista.named_children:
                if p.type == 'identifier':
                    nomes.add(_txt(p))
                    continue
                achou = False
                for i, c in enumerate(p.children):
                    if p.field_name_for_child(i) in ('name', 'pattern', 'declarator', 'left'):
                        n = _primeiro_nome(c)
                        if n:
                            nomes.add(n)
                            achou = True
                if not achou:
                    n = _primeiro_nome(p)
                    if n:
                        nomes.add(n)
        return nomes

    # ── o que cada nó pode dizer ──────────────────────────────────────────

    def visitar(self, no, esc, suprimido, campo, base):
        tipo = no.type
        linha = no.start_point[0] + 1 + base
        lang = self.lang
        if tipo in NOS_COMENTARIO:
            self.comentario(no, linha, base)
            return
        if tipo in NOS_ATRIBUICAO.get(lang, ()):
            self.atribuicao(no, esc, linha)
        self.declaracoes(no, esc, linha)
        if tipo == 'identifier':
            if (not suprimido and no.id not in self.ignorar
                    and campo not in _CAMPOS_QUE_NAO_SAO_LEITURA):
                self.ocorrencias.append((_txt(no), linha, esc))
            return
        if tipo == NO_RETORNO.get(lang):
            self.bloco['retornos'].append({'linha': linha, 'em_funcao': self.funcao_de(esc)[1],
                                           'trecho': self.trecho(linha)})
        if tipo == NOS_CLASSE.get(lang):
            self.classe(no, linha)
        if tipo == NOS_CHAMADA.get(lang):
            self.linhas_de_chamada.add(linha)
            self.chamada(no, esc, linha)
        campo_tipo = NOS_CAMPO.get(lang)
        if campo_tipo and tipo == campo_tipo[0]:
            self.linhas_de_chamada.add(linha)
            self.campo_de_objeto(no, esc, linha, campo_tipo)
        if tipo in NOS_TEXTO.get(lang, ()):
            fim = no.end_point[0] + 1 + base
            self.linhas_de_texto.update(range(linha + 1, fim + 1))
            # As regras de `texto` olham o valor do literal (D10).
            aplicar_achados(self.valor_do_literal(no), 'aspas', linha, self.trecho, self.bloco)
        if lang in _LINGUAGENS_JS and tipo == 'assignment_expression':
            self.atribuicao_de_tela(no, linha)

    # ── achados no código (comentário e linha de código) ──────────────────

    def _coluna(self, linha, coluna_em_bytes):
        """A coluna em letras: o Tree-sitter conta bytes, e acento ocupa dois."""
        if 1 <= linha <= len(self.linhas):
            return len(self.linhas[linha - 1].encode('utf-8')[:coluna_em_bytes]
                       .decode('utf-8', errors='replace'))
        return coluna_em_bytes

    def comentario(self, no, linha, base):
        fim = no.end_point[0] + 1 + base
        for n in range(linha, fim + 1):
            ini = self._coluna(n, no.start_point[1]) if n == linha else 0
            ate = self._coluna(n, no.end_point[1]) if n == fim else 10 ** 6
            self.comentarios_por_linha.setdefault(n, []).append((ini, ate))
        aplicar_achados(_txt(no), 'comentario', linha, self.trecho, self.bloco)

    def achados_no_codigo(self, raiz, base):
        """As regras de `codigo`, linha a linha, sem o comentário e sem as linhas
        de dentro de um texto de várias linhas."""
        primeira = raiz.start_point[0] + 1 + base
        ultima = min(raiz.end_point[0] + 1 + base, len(self.linhas))
        for n in range(primeira, ultima + 1):
            if n in self.linhas_de_texto:
                continue
            texto = sem_comentarios(self.linhas[n - 1], self.comentarios_por_linha.get(n))
            if not texto.strip():
                continue
            # O que está entre parênteses, chaves e colchetes vale para «Dentro
            # de …»; «No código» é a linha com esses trechos e os literais
            # trocados por espaços (a coluna não anda). As mesmas expressões das
            # peças «Dentro de» do montador em `config-achados.js`.
            for onde, expr in _DENTRO_DE:
                for m in expr.finditer(texto):
                    aplicar_achados(m.group(1), onde, n, self.trecho, self.bloco)
            resto = _SO_ESPACOS.sub(lambda m: ' ' * len(m.group(0)), texto)
            aplicar_achados(resto, 'codigo', n, self.trecho, self.bloco,
                            so_chamada=n in self.linhas_de_chamada, linha_inteira=texto)

    def valor_do_literal(self, no):
        """O texto do literal sem aspas, ou `None` se tem interpolação."""
        pilha = list(no.children)
        while pilha:
            filho = pilha.pop()
            if filho.type in NOS_DE_INTERPOLACAO:
                return None
            pilha.extend(filho.children)
        texto = _txt(no)
        if self.lang == 'Python':
            texto = texto.lstrip('rRbBuUfF')
        elif self.lang in ('C#', 'Rust'):
            texto = texto.lstrip('@$rb#')
        if texto[:3] in ('"""', "'''") and len(texto) >= 6:
            return texto[3:-3]
        if len(texto) >= 2 and texto[0] in '"\'`':
            return texto[1:-1]
        return None

    # ── definições e escritas ─────────────────────────────────────────────

    def atribuicao(self, no, esc, linha):
        esquerda = no.child_by_field_name('left')
        if esquerda is None:
            return
        alvos = [esquerda] if esquerda.type == 'identifier' else (
            [c for c in esquerda.named_children if c.type == 'identifier']
            if esquerda.type == 'expression_list' else [])
        for alvo in alvos:
            self.ignorar.add(alvo.id)
            self.bloco['escritas'].append({'nome': _txt(alvo), 'linha': linha,
                                           'trecho': self.trecho(linha)})

    def declaracoes(self, no, esc, linha):
        for ident, tipo, com_valor in self.declarados(no, esc):
            nome = _txt(ident)
            sid, em_funcao = self.funcao_de(esc)
            if self.lang == 'Python':
                if esc and self.escopos[esc[-1]]['tipo'] == 'class':
                    continue              # atributo de classe, não variável
                chave_py = (sid, nome)
                if chave_py in self.python_vistos:
                    continue
                self.python_vistos.add(chave_py)
                pai = no.parent
                direto = pai is not None and (pai.type == 'module' or (
                    pai.type == 'expression_statement' and pai.parent is not None
                    and pai.parent.type == 'module'))
                tipo = 'constant' if direto and CONSTANTE_PYTHON.match(nome) else 'variable'
            self.ignorar.add(ident.id)
            definicao = {'nome': nome, 'tipo': tipo, 'linha': linha, 'em_funcao': em_funcao}
            self.bloco['definicoes'].append(definicao)
            self.defs.setdefault((sid, nome), definicao)
            if com_valor:
                self.bloco['escritas'].append({'nome': nome, 'linha': linha,
                                               'trecho': self.trecho(linha)})

    def resolver_leituras(self):
        """Cada leitura de um nome definido NESTE arquivo: o parâmetro de mesmo
        nome a esconde; senão vale a definição local; senão a do nível do arquivo."""
        vistos = set()
        for nome, linha, esc in self.ocorrencias:
            achada = None
            for sid in reversed(esc):
                escopo = self.escopos[sid]
                if escopo['tipo'] == 'class':
                    continue
                if nome in escopo['parametros']:
                    achada = 'parametro'
                    break
                if (sid, nome) in self.defs:
                    achada = self.defs[(sid, nome)]
                    break
            else:
                achada = self.defs.get((None, nome))
            if not isinstance(achada, dict) or linha == achada['linha']:
                continue
            em_funcao = self.funcao_de(esc)[1]
            chave = (nome, linha, em_funcao)
            if chave in vistos:
                continue
            vistos.add(chave)
            self.bloco['leituras'].append({'nome': nome, 'linha': linha, 'em_funcao': em_funcao,
                                           'def_em': achada['em_funcao']})

    # ── classes, chamadas, campos ─────────────────────────────────────────

    def classe(self, no, linha):
        nome = no.child_by_field_name('name')
        if nome is None:
            return
        pais = []
        for contêiner, tipos in PAIS_DA_CLASSE.get(self.lang, ()):
            for filho in no.children:
                if filho.type != contêiner:
                    continue
                pilha = [(filho, 0)]
                while pilha:
                    atual, prof = pilha.pop()
                    for c in atual.children:
                        if c.type in tipos:
                            pais.append(_txt(c).strip())
                        elif c.type in _EMBRULHOS_DE_PAIS and prof < 3:
                            pilha.append((c, prof + 1))
        self.bloco['classes'].append({'nome': _txt(nome), 'linha': linha, 'pais': pais})

    def texto_da_chamada(self, no):
        if self.lang == 'Java':
            nome = no.child_by_field_name('name')
            objeto = no.child_by_field_name('object')
            if nome is None:
                return None
            return (_txt(objeto) + '.' if objeto is not None else '') + _txt(nome)
        funcao = no.child_by_field_name('function')
        return _txt(funcao) if funcao is not None else None

    def chamada(self, no, esc, linha):
        lang = self.lang
        funcao = no.child_by_field_name('function')
        args = no.child_by_field_name('arguments')
        if args is None:
            args = next((c for c in no.children if c.type in ('argument_list', 'arguments')), None)
        lista = [a for a in (args.named_children if args is not None else []) if a.type != 'comment']
        if lang in _LINGUAGENS_JS or lang == 'Python':
            self.evento_na_chamada(no, funcao, lista, linha)
        texto = self.texto_da_chamada(no)
        if texto is None or not CHAMADA_DIRETA.match(texto):
            return        # montada na hora: fica de fora (D73)
        guarda = None
        pai = no.parent
        if pai is not None and pai.type in (set(NOS_ATRIBUICAO.get(lang, ())) | {NO_DECLARADOR.get(lang)}):
            alvo = pai.child_by_field_name('left') or pai.child_by_field_name('name')
            valor = pai.child_by_field_name('right') or pai.child_by_field_name('value') or (
                pai.named_children[-1] if pai.named_children else None)
            if alvo is not None and alvo.type == 'identifier' and valor is not None and valor.id == no.id:
                guarda = _txt(alvo)
        self.bloco['chamadas'].append({
            'chamada': texto, 'linha': linha, 'em_funcao': self.funcao_de(esc)[1],
            'argumentos': [' '.join(_txt(a).split())[:60] for a in lista], 'guarda_em': guarda,
            'trecho': self.trecho(linha)})

    def campo_de_objeto(self, no, esc, linha, campo_tipo):
        _tipo, f_objeto, f_campo = campo_tipo
        objeto, campo = no.child_by_field_name(f_objeto), no.child_by_field_name(f_campo)
        if objeto is None or campo is None:
            return
        if objeto.type != 'identifier' or campo.type not in NOMES_DE_CAMPO:
            return
        pai = no.parent
        if pai is not None and pai.type == NOS_CHAMADA.get(self.lang):
            alvo_da_chamada = pai.child_by_field_name('function')
            if alvo_da_chamada is not None and alvo_da_chamada.id == no.id:
                return            # é o alvo de uma chamada: vira chamada, não campo
        escreve = False
        if pai is not None:
            # Go: o alvo do `=` é uma `expression_list` com o campo dentro.
            ref, dono = (pai, pai.parent) if (pai.type == 'expression_list'
                                              and pai.parent is not None) else (no, pai)
            esquerda = (dono.child_by_field_name('left')
                        if dono.type in NOS_ATRIBUICAO.get(self.lang, ()) else None)
            escreve = esquerda is not None and esquerda.id == ref.id
        self.bloco['campos'].append({
            'objeto': _txt(objeto), 'campo': _txt(campo), 'linha': linha,
            'em_funcao': self.funcao_de(esc)[1], 'acao': 'escreve' if escreve else 'le',
            'trecho': self.trecho(linha)})

    def fechar(self):
        self.resolver_leituras()
        self.bloco['escopos'] = [
            {'nome': e['nome'], 'tipo': e['tipo'], 'inicio': e['inicio'], 'fim': e['fim'],
             'parametros': sorted(e['parametros'])} for e in self.escopos]
        for chave in ('definicoes', 'escritas', 'leituras', 'retornos', 'chamadas', 'campos',
                      'achados', 'eventos'):
            self.bloco[chave].sort(key=lambda x: x.get('linha', 0))
        return self.bloco


def _bloco_do_codigo(raiz, lang, linhas, base):
    coletor = _Coletor(lang, linhas)
    coletor.percorrer(raiz, base)
    coletor.achados_no_codigo(raiz, base)
    return coletor.fechar()


def _operacoes_de_disco(content, lang, tree):
    """As operações de disco, da MESMA árvore (`analise_io`, D110)."""
    saida = extrair_por_arvore(content, None, lang, tree)
    return [{'linha': e['line'], 'tipo': e['type'], 'chamada': e.get('chamada', ''),
             'alvo': e['alvo'], 'destino': e.get('destino', ''),
             'caminho_direto': e.get('caminho_direto'), 'via': e.get('via') or [],
             'trecho': e.get('trecho', '')} for e in (saida or [])]


def extrair_extra_do_arquivo(fpath, lang, tree, content):
    """O bloco de UM arquivo (`extra.arquivos[caminho]`), ou `None` se a
    linguagem não tem regra ou algo falhou."""
    if lang not in LINGUAGENS_COM_EXTRA or tree is None:
        return None
    try:
        linhas = content.decode('utf-8', errors='replace').split('\n')
        if lang == 'HTML':
            bloco = extrair_html(
                tree.root_node, linhas,
                lambda raiz, base: _bloco_do_codigo(raiz, 'JavaScript', linhas, base))
            return bloco
        bloco = _bloco_do_codigo(tree.root_node, lang, linhas, 0)
        bloco['operacoes_disco'] = _operacoes_de_disco(content, lang, tree)
        return bloco
    except Exception:
        return None
