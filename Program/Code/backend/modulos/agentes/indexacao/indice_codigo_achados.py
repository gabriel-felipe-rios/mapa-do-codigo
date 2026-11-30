"""Os achados no código: o que as regras de Configurações › Achados no código
acham escrito num arquivo (D8, D10 — discussão «Melhorias gerais do programa»).

Pergunta deste arquivo: «dado um texto, um comentário ou uma linha de código,
que regras ligadas casam nele?». Quem percorre a árvore é `indice_codigo_extra.py`
(e `indice_codigo_html.py`, para os atributos de tag); aqui só se lê, compila e
aplica as regras, gravando em `bloco['achados']`:

    {'regra': id, 'linha': n, 'trecho': '…', 'valor': casamento inteiro,
     'partes': [grupo 1, grupo 2, …]}

As regras moram em `Internal/config/achados-no-codigo.json` (chave
`achados_regras`; o padrão de fábrica em `padroes_de_fabrica.PADROES_DOS_ACHADOS`).
São lidas UMA vez enquanto o arquivo não muda (a data de modificação é a chave do
cache): a passada do Índice do código chama isto para cada arquivo do projeto.

Onde cada regra vale (`onde`):
  aspas       — o valor de um literal de texto (e o de um atributo de tag do HTML);
                `texto`, o nome antigo, vale como `aspas`;
  parenteses · chaves · colchetes — o que está entre esses sinais numa linha de código;
  comentario  — o texto de um comentário;
  codigo      — a linha de código sem o comentário e sem o que está entre aspas,
                parênteses, chaves e colchetes. `como: chamada` olha a linha inteira
                (o padrão dela inclui os parênteses da chamada), e só
                linhas onde há uma chamada ou um acesso a membro (`os.environ[…]`
                não é chamada, mas é o nome do código que a regra procura).

Regra cujo padrão não compila é pulada em silêncio — a tela de Configurações já
avisa enquanto se edita. Nunca levanta.
"""

import os
import re

from modulos.constantes import CONFIGS_DIR, PADROES_DOS_ACHADOS

_ARQUIVO = os.path.join(CONFIGS_DIR, 'achados-no-codigo.json')
_CHAVE = 'achados_regras'
_cache = {'assinatura': None, 'regras': []}

# «Ignorar acentos»: cada letra do padrão vira a classe das suas formas. A cópia
# em JavaScript é `_achcSemAcento` em `frontend/modulos/config-achados.js` — o
# mapa tem de ser o mesmo nos dois.
_FORMAS = {'a': 'aáàâãä', 'e': 'eéèêë', 'i': 'iíìîï', 'o': 'oóòôõö',
           'u': 'uúùûü', 'c': 'cç', 'n': 'nñ'}
_BASE = {}
for _b, _fs in _FORMAS.items():
    for _f in _fs:
        _BASE[_f] = _b
        _BASE[_f.upper()] = _b.upper()


def _sem_acento(padrao):
    """Troca cada letra fora de `\\x` e de `[…]` pela classe das suas formas."""
    saida, i, em_classe = [], 0, False
    while i < len(padrao):
        c = padrao[i]
        if c == '\\' and i + 1 < len(padrao):
            saida.append(padrao[i:i + 2])
            i += 2
            continue
        if em_classe:
            em_classe = c != ']'
        elif c == '[':
            em_classe = True
        elif c in _BASE:
            base = _BASE[c]
            formas = _FORMAS[base.lower()]
            saida.append('[' + (formas.upper() if base.isupper() else formas) + ']')
            i += 1
            continue
        saida.append(c)
        i += 1
    return ''.join(saida)

# Os nós de comentário. `comentarios.py` olha `comment`; Rust e Java chamam os
# seus de `line_comment` / `block_comment`.
NOS_COMENTARIO = ('comment', 'line_comment', 'block_comment')


def _compilar(regra):
    """`(regex, regra)` ou `None` se a regra não vale (desligada, vazia, não compila)."""
    if not regra.get('ligada'):
        return None
    padrao = regra.get('padrao') or ''
    flags = 0 if regra.get('diferenciar') else re.IGNORECASE
    if regra.get('como') == 'texto':
        padrao = re.escape(padrao)
    if regra.get('como') == 'palavras':
        palavras = [p.strip() for p in padrao.splitlines() if p.strip()]
        if not palavras:
            return None
        padrao = r'\b(%s)\b' % '|'.join(re.escape(p) for p in palavras)
    if not padrao.strip():
        return None
    if regra.get('ignorar_acentos', True):
        padrao = _sem_acento(padrao)
    try:
        return re.compile(padrao, flags), regra
    except re.error:
        return None


def _ler_regras():
    try:
        from modulos.configuracoes import carregar_settings
        regras = carregar_settings().get(_CHAVE)
    except Exception:
        regras = None
    if not isinstance(regras, list):
        regras = PADROES_DOS_ACHADOS[_CHAVE]
    return regras


def regras_ligadas():
    """As regras ligadas, já compiladas: `[(regex, regra), …]`, na ordem do arquivo."""
    try:
        assinatura = os.path.getmtime(_ARQUIVO)
    except OSError:
        assinatura = 'fabrica'
    if _cache['assinatura'] != assinatura:
        compiladas = []
        for regra in _ler_regras():
            if isinstance(regra, dict):
                c = _compilar(regra)
                if c:
                    compiladas.append(c)
        _cache['regras'] = compiladas
        _cache['assinatura'] = assinatura
    return _cache['regras']


def aplicar(texto, onde, linha, trecho, bloco, so_chamada=None, linha_inteira=None):
    """Aplica as regras ligadas que valem em `onde` sobre `texto`, que começa na
    `linha`. `trecho(n)` devolve o texto da linha n. `so_chamada` (para `codigo`):
    se falso, as regras `como: chamada` não olham este texto. `linha_inteira`
    (para `codigo`): o texto que as regras `como: chamada` olham no lugar de
    `texto`, porque o padrão delas inclui os parênteses e as aspas da chamada."""
    for regex, regra in regras_ligadas():
        alvo = texto
        if onde == 'codigo' and regra.get('como') == 'chamada' and linha_inteira is not None:
            alvo = linha_inteira
        if not alvo:
            continue
        if onde not in {'aspas' if o == 'texto' else o for o in regra.get('onde') or ()}:
            continue
        if onde == 'codigo' and regra.get('como') == 'chamada' and not so_chamada:
            continue
        for m in regex.finditer(alvo):
            if not m.group(0):
                continue
            n = linha + texto.count('\n', 0, m.start())
            partes = [g if g is not None else '' for g in m.groups()] or [m.group(0)]
            bloco['achados'].append({'regra': regra.get('id') or '', 'linha': n,
                                     'trecho': trecho(n), 'valor': m.group(0),
                                     'partes': partes})


def regras_para_a_tela():
    """As regras LIGADAS como a tela as mostra (sem compilar), na ordem do arquivo.
    É a lista dos filtros de Análise › Achados no código; «Todos» não é regra."""
    saida = []
    for regra in _ler_regras():
        if isinstance(regra, dict) and regra.get('ligada') and regra.get('id'):
            saida.append(dict(regra, nome=regra.get('nome') or regra['id']))
    return saida


def sem_comentarios(texto_da_linha, faixas):
    """A linha com as faixas de comentário (`[(col_ini, col_fim)]`) apagadas."""
    if not faixas:
        return texto_da_linha
    letras = list(texto_da_linha)
    for ini, fim in faixas:
        for i in range(max(ini, 0), min(fim, len(letras))):
            letras[i] = ' '
    return ''.join(letras)
