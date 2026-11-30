"""O Pipeline em níveis, do jeito que o assistente externo o lê.

Cópia consciente de `backend/modulos/agentes/pipeline_niveis_leitura.py` do
programa — a mesma leitura, sem a `Api`. A rotina Pipeline grava, na pasta dela
(`Automação/Rotinas/Pipeline/` do projeto consultado):

    _niveis.json     a estrutura: áreas, blocos, cadeias — ids, nomes, contagens
    pipeline.md      a Visão geral (as áreas, cada uma com a sua frase)
    areas/A1.md      uma área: os blocos dela e as ligações
    blocos/B1.md     um bloco (B0 = «Sem ponto de entrada»): arquivos e cadeias
    cadeias/C1.md    uma cadeia: os passos, na ordem

O roteiro é de cima para baixo: sem `parte`, a Visão geral; depois uma área, um
bloco, uma cadeia. Cada nível cita os ids do nível de baixo — quem lê nunca
recebe o pipeline inteiro de uma vez, e sempre sabe qual é o próximo pedido.

⚠️ A VISÃO GERAL SERVIDA LEVA OS BLOCOS DE CADA ÁREA (`_blocos_por_area`): com os
ids dos blocos à mão, vai-se da Visão geral direto ao bloco.

⚠️ NUNCA CORTA CALADO. Um nível maior que o teto vem em PÁGINAS (`"C12:2"`),
cortadas entre linhas, e o fim de cada página diz como pedir a próxima.

⚠️ ID ERRADO DEVOLVE OS IDS DO NÍVEL, não um «não existe» seco: o modelo erra o
número e precisa do caminho de volta sem gastar outra rodada.

⛔ NÃO IMPORTA NADA DO PROGRAMA. Os nomes `_niveis.json` / `pipeline.md` e as
pastas `areas/ blocos/ cadeias/` são CÓPIA do que a rotina grava: se ela mudar
um deles, este leitor passa a dizer «não gerado» — sem erro.
"""

import json
import os
import re

import formato as F
from formato import ErroDeUso

ARQUIVO_NIVEIS = '_niveis.json'
ARQUIVO_VISAO_GERAL = 'pipeline.md'

# Letra do id → (pasta dos .md, lista no _niveis.json, nome, «os que existem»)
_NIVEIS = {
    'A': ('areas', 'areas', 'área', 'As áreas que existem'),
    'B': ('blocos', 'blocos', 'bloco', 'Os blocos que existem'),
    'C': ('cadeias', 'cadeias', 'cadeia', 'As cadeias que existem'),
}

# "A1", "b12", "C3 · 🖱️ Carregar" (o modelo costuma copiar o nome junto) e
# "C12:2" (a página 2). "C1a" e "Conversa" não são id.
_RX_ID = re.compile(r'^\s*([ABCabc])\s*(\d+)\s*(?::\s*(\d+))?(?=\s|·|$)')
# A Visão geral também pode ter página, quando não cabe: "visao:2".
_RX_VISAO = re.compile(r'^\s*vis[aã]o(?:\s+geral)?\s*(?::\s*(\d+))?\s*$', re.IGNORECASE)

_RODE_DE_NOVO = ('peça ao usuário para rodar a rotina Pipeline de novo na aba '
                 'Automação daquele projeto')


# ── Ler ──────────────────────────────────────────────────────────────────────
def carregar_niveis(pasta):
    """O `_niveis.json`, com um índice `_por_id` (id → item). Erro legível se faltar."""
    caminho = os.path.join(pasta, ARQUIVO_NIVEIS)
    if not os.path.isfile(caminho):
        # pipeline.md sem _niveis.json = gerado antes do Pipeline em níveis.
        if os.path.isfile(os.path.join(pasta, ARQUIVO_VISAO_GERAL)):
            raise ErroDeUso('o Pipeline deste projeto está no formato antigo, sem '
                            'níveis — ' + _RODE_DE_NOVO)
        raise ErroDeUso('pipeline não gerado — ' + _RODE_DE_NOVO)
    try:
        with open(caminho, 'r', encoding='utf-8') as f:
            dados = json.load(f)
    except (OSError, ValueError):
        raise ErroDeUso('o %s do Pipeline está ilegível — %s'
                        % (ARQUIVO_NIVEIS, _RODE_DE_NOVO)) from None
    if not isinstance(dados, dict):
        raise ErroDeUso('o %s do Pipeline está ilegível — %s'
                        % (ARQUIVO_NIVEIS, _RODE_DE_NOVO))
    por_id = {}
    for _pasta, lista, _nome, _existem in _NIVEIS.values():
        itens = [i for i in (dados.get(lista) or []) if isinstance(i, dict) and i.get('id')]
        dados[lista] = itens
        for item in itens:
            por_id[str(item['id'])] = item
    dados['_por_id'] = por_id
    return dados


def _ler(caminho):
    with open(caminho, 'r', encoding='utf-8', errors='replace') as f:
        return f.read().strip()


def _rotulo(item):
    """"B3 · Aparência e tema" — o id com o nome."""
    return '%s · %s' % (item.get('id'), item.get('nome') or '(sem nome)')


def _numero(item_id):
    try:
        return int(str(item_id)[1:])
    except ValueError:
        return 0


# ── O que se acrescenta ao texto do nível ────────────────────────────────────
def _trilha(dados, item_id):
    """"Onde fica: Visão geral → A2 · … → B4 · … → C12". Vazia para uma área."""
    por_id = dados['_por_id']
    item = por_id[item_id]
    if item_id[0] == 'A':
        return ''
    bloco = item if item_id[0] == 'B' else por_id.get(item.get('bloco') or '')
    acima = []
    if bloco:
        area = por_id.get(bloco.get('area') or '')
        if area:
            acima.append(_rotulo(area))
        if bloco is not item:
            acima.append(_rotulo(bloco))
    return 'Onde fica: ' + ' → '.join(['Visão geral'] + acima + [item_id])


def _blocos_por_area(dados):
    """Uma linha por área com os ids e nomes dos blocos dela — o atalho da Visão
    geral para o bloco."""
    por_id = dados['_por_id']
    linhas = []
    for area in dados['areas']:
        blocos = [por_id[b] for b in area.get('blocos') or [] if b in por_id]
        if blocos:
            linhas.append('- %s → ' % _rotulo(area) + ', '.join(_rotulo(b) for b in blocos))
    soltos = [b for b in dados['blocos'] if not b.get('area')]
    if soltos:
        linhas.append('- fora de área → ' + ', '.join(_rotulo(b) for b in soltos))
    if not linhas:
        return ''
    return ('## Os blocos de cada área\n\n'
            'Para ir direto a um bloco, peça parte="B…".\n\n' + '\n'.join(linhas))


# ── Páginas ──────────────────────────────────────────────────────────────────
def paginar(texto, teto):
    """O texto em páginas de até `teto` tokens, cortadas ENTRE linhas.

    Prefere abrir página nova num cabeçalho `## ` quando a página corrente já
    passou da metade do teto. Uma linha sozinha maior que o teto vai inteira na
    sua página: cortar no meio dela daria ao leitor um passo pela metade.
    """
    if F.contar_tokens(texto) <= teto:
        return [texto]
    paginas, atual, usado = [], [], 0
    for linha in texto.split('\n'):
        custo = F.contar_tokens(linha) + 1
        cabecalho = linha.startswith('## ')
        if atual and (usado + custo > teto or (cabecalho and usado > teto // 2)):
            paginas.append('\n'.join(atual).strip())
            atual, usado = [], 0
        atual.append(linha)
        usado += custo
    if atual:
        paginas.append('\n'.join(atual).strip())
    return [p for p in paginas if p] or ['']


def _pagina(texto, chave, pagina, teto):
    """A página pedida (1 se nenhuma), com o aviso de como pedir a próxima."""
    paginas = paginar(texto, teto)
    total = len(paginas)
    n = pagina or 1
    if n < 1 or n > total:
        raise ErroDeUso('%s tem %d página(s) — peça de "%s:1" a "%s:%d"'
                        % (chave, total, chave, chave, total))
    if total == 1:
        return paginas[0]
    corpo = '--- %s · página %d de %d ---\n%s' % (chave, n, total, paginas[n - 1])
    if n < total:
        corpo += ('\n\n(continua — peça parte="%s:%d" para a página %d de %d)'
                  % (chave, n + 1, n + 1, total))
    return corpo


# ── Erros que devolvem o caminho de volta ────────────────────────────────────
def _erro_id(dados, item_id):
    """Id de formato certo que não existe: os ids daquele nível."""
    _pasta, lista, nome, existem = _NIVEIS[item_id[0]]
    itens = dados[lista]
    if not itens:
        return ('%s não existe: o Pipeline não tem nenhum(a) %s. Chame sem "parte" '
                'para a Visão geral.' % (item_id, nome))
    if item_id[0] in ('A', 'B'):
        linhas = '\n'.join('- %s' % _rotulo(i) for i in itens)
        return '%s não existe. %s:\n%s' % (item_id, existem, linhas)
    # Cadeias são centenas: a faixa, as de número mais próximo e o caminho.
    alvo = _numero(item_id)
    perto = sorted(itens, key=lambda i: (abs(_numero(i['id']) - alvo), _numero(i['id'])))
    perto = sorted(perto[:F.MAX_SUGESTOES], key=lambda i: _numero(i['id']))
    numeros = [_numero(i['id']) for i in itens]
    linhas = '\n'.join('- %s' % _rotulo(i) for i in perto)
    return ('%s não existe. As cadeias vão de C%d a C%d; as de número mais '
            'próximo:\n%s\nPara ver as cadeias de um bloco, peça parte="B…" — a '
            'Visão geral (sem "parte") lista as áreas e os blocos de cada uma.'
            % (item_id, min(numeros), max(numeros), linhas))


def _erro_pedido(dados, pedido):
    """`parte` que não tem forma de id: o formato certo e as áreas."""
    areas = '\n'.join('- %s' % _rotulo(a) for a in dados['areas']) or '(nenhuma área)'
    return ('"%s" não é um id do Pipeline. Use o id de um nível: "A1" (área), '
            '"B1" (bloco; "B0" é o bloco «Sem ponto de entrada») ou "C1" (cadeia). '
            'Sem "parte" vem a Visão geral. As áreas:\n%s' % (pedido, areas))


# ── Filtro: as cadeias que passam por um arquivo ─────────────────────────────
def _cadeias_do_id(dados, item_id):
    """Os ids das cadeias dentro de uma área, de um bloco, ou a própria cadeia."""
    por_id = dados['_por_id']
    item = por_id[item_id]
    if item_id[0] == 'C':
        return {item_id}
    if item_id[0] == 'B':
        blocos = [item]
    else:
        blocos = [por_id[b] for b in item.get('blocos') or [] if b in por_id]
    return {c for b in blocos for c in (b.get('cadeias') or [])}


def cadeias_por_arquivo(dados, filtro, teto, dentro_de=None):
    """As cadeias que passam por um arquivo (ou pedaço de caminho): id, nome,
    bloco e área de cada uma — não o texto inteiro. `dentro_de` = um id que
    limita a busca àquela área, bloco ou cadeia.

    Casa a cabeça da cadeia, a origem e o destino de cada passo e, por último, os
    selos: um hub (ex.: `utils.js`) nunca é origem nem destino — virou selo — e
    responder «nenhuma cadeia» para ele seria dizer que ele não roda.
    """
    alvo = F.normalizar(filtro)
    if not alvo:
        raise ErroDeUso('o parâmetro "filtro" está vazio — passe um caminho de '
                        'arquivo, inteiro ou um pedaço, ex. "chat.py"')
    por_id = dados['_por_id']
    escopo = _cadeias_do_id(dados, dentro_de) if dentro_de else None
    onde_busca = ' dentro de %s' % _rotulo(por_id[dentro_de]) if dentro_de else ''

    def casa(caminho):
        return bool(caminho) and alvo in F.normalizar(caminho)

    achadas, todos = [], set()
    for c in dados['cadeias']:
        if escopo is not None and c['id'] not in escopo:
            continue
        passos = [p for p in c.get('passos') or [] if isinstance(p, dict)]
        arquivos = {c.get('cabeca') or ''}
        selos = set()
        for p in passos:
            arquivos.update((p.get('origem') or '', p.get('destino') or ''))
            selos.update(s for s in p.get('selos') or [] if isinstance(s, str))
        todos.update(a for a in arquivos if a)
        pelo_passo = any(casa(a) for a in arquivos)
        pelo_selo = not pelo_passo and any(casa(s) for s in selos)
        if not (pelo_passo or pelo_selo):
            continue
        bloco = por_id.get(c.get('bloco') or '')
        area = por_id.get(bloco.get('area') or '') if bloco else None
        onde = ' · '.join(x for x in ('bloco %s' % _rotulo(bloco) if bloco else '',
                                      'área %s' % _rotulo(area) if area else '') if x)
        emoji = '%s ' % c['emoji'] if c.get('emoji') else ''
        achadas.append((c['id'],
                        '- %s · %s%s (%d passos) — %s%s'
                        % (c['id'], emoji, c.get('nome') or '(sem nome)', len(passos),
                           onde or 'sem bloco',
                           ' · só como selo (hub)' if pelo_selo else '')))

    if not achadas:
        raise ErroDeUso(
            'nenhuma cadeia%s passa por arquivo com "%s". Isso não quer dizer que o '
            'arquivo não rode: pode ser que nenhuma chamada entre arquivos o '
            'alcance. ' % (onde_busca, filtro)
            + F.sugestoes(sorted(todos), alvo, rotulo='Arquivos do Pipeline',
                          como_ver_todas='peça a Visão geral, sem parâmetro'))

    topo = ['Cadeias%s que passam por arquivo com "%s" — %d:' % (onde_busca, filtro, len(achadas))]
    hubs = [h for h in dados.get('hubs') or [] if isinstance(h, str) and casa(h)]
    if hubs:
        topo.insert(0, '⚠️ `%s` é hub: fica fora das setas e aparece como selo nos '
                       'passos — as cadeias marcadas «só como selo» apenas o citam.' % hubs[0])
    rodape = 'Abra uma pelo id, ex. parte="%s".' % achadas[0][0]

    saida = list(topo)
    usado = F.contar_tokens('\n'.join(topo + [rodape]))
    for i, (_id, linha) in enumerate(achadas):
        custo = F.contar_tokens(linha) + 1
        if usado + custo > teto:
            saida.append('(e mais %d cadeia(s) que não couberam no teto de %d tokens — '
                         'estreite com um filtro mais longo, ou com parte="A…"/"B…" '
                         'junto do filtro)' % (len(achadas) - i, teto))
            break
        saida.append(linha)
        usado += custo
    saida.append(rodape)
    return '\n'.join(saida)


# ── A leitura única ──────────────────────────────────────────────────────────
def servir(pasta, parte=None, filtro=None, teto=12000):
    """A leitura do Pipeline.

        sem parte, sem filtro   → a Visão geral (pipeline.md) + os blocos de cada área
        parte = "A1"/"B1"/"C1"  → o .md daquele nível, com a linha «Onde fica:»
        parte = "C1:2"          → a página 2 dele, quando não coube no teto
        filtro = caminho        → as cadeias que passam por ele (com parte: só dentro dela)

    Erros saem como `ErroDeUso`, com a mensagem para o modelo ler.
    """
    dados = carregar_niveis(pasta)
    pedido = '' if parte is None else str(parte).strip()
    item_id, pagina = None, None
    if pedido:
        visao = _RX_VISAO.match(pedido)
        m = None if visao else _RX_ID.match(pedido)
        if visao:
            pagina = int(visao.group(1)) if visao.group(1) else None
        elif m:
            item_id = m.group(1).upper() + str(int(m.group(2)))
            pagina = int(m.group(3)) if m.group(3) else None
        else:
            raise ErroDeUso(_erro_pedido(dados, pedido))
        if item_id and item_id not in dados['_por_id']:
            raise ErroDeUso(_erro_id(dados, item_id))

    if filtro is not None and str(filtro).strip():
        return cadeias_por_arquivo(dados, str(filtro), teto, item_id)

    if not item_id:
        caminho = os.path.join(pasta, ARQUIVO_VISAO_GERAL)
        if not os.path.isfile(caminho):
            raise ErroDeUso('a Visão geral (pipeline.md) não existe — ' + _RODE_DE_NOVO)
        texto = _ler(caminho)
        atalho = _blocos_por_area(dados)
        if atalho:
            texto = '%s\n\n%s' % (texto, atalho)
        return _pagina(texto, 'visao', pagina, teto)

    pasta_nivel = _NIVEIS[item_id[0]][0]
    caminho = os.path.join(pasta, pasta_nivel, item_id + '.md')
    if not os.path.isfile(caminho):
        raise ErroDeUso('%s está no %s, mas %s/%s.md não existe — %s'
                        % (item_id, ARQUIVO_NIVEIS, pasta_nivel, item_id, _RODE_DE_NOVO))
    texto = _ler(caminho)
    trilha = _trilha(dados, item_id)
    if trilha:
        texto = '%s\n\n%s' % (trilha, texto)
    return _pagina(texto, item_id, pagina, teto)
