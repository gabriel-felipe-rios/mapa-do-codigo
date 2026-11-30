"""Ler a Documentação técnica e o Resumo de pastas POR SEÇÃO, de vários alvos numa chamada.

A pergunta que este arquivo responde: «destes arquivos (ou pastas), quais
seções?». É a cópia consciente de `backend/modulos/agentes/
ferramentas_subagentes_secoes.py` do programa — a mesma leitura, sem a `Api`.

O pedido é um parâmetro só, `ler`, que liga cada alvo às seções:

    {"Program/Code/backend/api.py": "sintese",
     "Program/Code/server": "tudo",
     "Program/Code/frontend/app.js": "sintese,simbolos"}

⚠️ A SEÇÃO É OBRIGATÓRIA. Sem ela a resposta é o erro com o exemplo de como
pedir — nunca o documento inteiro por padrão. O documento inteiro é `tudo`,
pedido de propósito: a média é ~1.060 tokens por arquivo, e só a Síntese ~68.

⚠️ SEÇÃO QUE O ARQUIVO NÃO TEM NÃO É ERRO: sai como uma linha dizendo que não
existe ali, e o resto segue. Nome de seção que não existe em lista nenhuma, esse
sim é erro — é digitação, e a resposta traz a lista certa.

⚠️ O QUE NÃO COUBE NUNCA É CORTADO EM SILÊNCIO. A resposta enche até o teto da
parte, na ordem pedida, e termina com o `ler` exato do que ficou de fora — pronto
para colar na chamada seguinte (a forma `caminho+` é «deste item até o fim da
pasta dele»).

⛔ NÃO IMPORTA NADA DO PROGRAMA. Os nomes das seções abaixo são CÓPIA dos de
`ferramentas_subagentes_constantes.py`: se a rotina mudar um título `## …`, a
seção passa a vir como «não existe neste arquivo» — sem erro.
"""

import json
import os
import re

import formato as F
from formato import ErroDeUso

SECOES_DOC_TECNICA = {
    'sintese':     'Síntese',
    'atribuicoes': 'Atribuições',
    'metadados':   'Metadados',
    'termos':      'Termos do projeto',
    'simbolos':    'Símbolos',
    'conexoes':    'Conexões',
}
SECOES_RESUMO_PASTAS = {
    'papel':    'Papel da pasta',
    'arquivos': 'Arquivos e responsabilidades',
    'simbolos': 'Símbolos exportados principais',
    'internas': 'Conexões internas',
    'externas': 'Conexões externas',
}
SECAO_TUDO = 'tudo'
EXEMPLO_LER_DOC_TECNICA = (
    '"ler": {"Program/Code/backend/modulos/chat.py": "sintese", '
    '"Program/Code/frontend/app.js": "sintese,simbolos", '
    '"Program/Code/server/mapa_do_codigo/servidor.py": "tudo"}')
EXEMPLO_LER_RESUMO_PASTAS = (
    '"ler": {".": "papel", "Program/Code/backend/modulos/agentes": "arquivos"}')

_RE_SECAO = re.compile(r'^(.+?)(?::(\d+))?$')


# ── O que existe no disco ────────────────────────────────────────────────────
def entradas_md(base):
    """{caminho sem `.md`: caminho no disco}.

    ⚠️ O `_` só protege na RAIZ da rotina, onde moram os arquivos dela
    (`_resumo.json`, `_simbolos.json`); lá dentro `__init__.py.md` é a
    documentação de um `__init__.py` como outra qualquer.
    """
    entradas = {}
    if not os.path.isdir(base):
        return entradas
    for dirpath, _dirs, fnames in os.walk(base):
        for fname in fnames:
            if fname.endswith('.md') and not (fname.startswith('_') and dirpath == base):
                full = os.path.join(dirpath, fname)
                entradas[os.path.relpath(full, base).replace(os.sep, '/')[:-3]] = full
    return entradas


def _ordem(rel, por_pasta):
    """Documentação: os ARQUIVOS de uma pasta antes das subpastas dela. Resumo: a
    pasta, depois as subpastas. Nos dois, o que vem depois de um item DENTRO da
    pasta dele é um pedaço contínuo — é o que a forma `caminho+` descreve."""
    partes = rel.split('/')
    if por_pasta:
        return [(1, p) for p in partes]
    return [(1, p) for p in partes[:-1]] + [(0, partes[-1])]


# ── O pedido ─────────────────────────────────────────────────────────────────
def _erro_de_pedido(artefato, exemplo, secoes, motivo, extra=''):
    return ErroDeUso('%s: %s\n\nComo pedir:\n%s\n\nSeções: %s. "%s" = o arquivo '
                     'inteiro. Várias seções no mesmo alvo vão separadas por '
                     'vírgula.%s' % (artefato, motivo, exemplo, ', '.join(secoes),
                                     SECAO_TUDO, extra))


def _pedido(artefato, ler, secoes, exemplo, extra):
    """`ler` validado: [(alvo, [(secao, pagina)])], na ordem do pedido."""
    # O modelo às vezes manda o objeto como texto JSON.
    if isinstance(ler, str) and ler.strip().startswith('{'):
        try:
            ler = json.loads(ler)
        except Exception:
            pass
    if not isinstance(ler, dict) or not ler:
        raise _erro_de_pedido(
            artefato, exemplo, secoes,
            'diga o que ler no parâmetro "ler" — um objeto que liga cada alvo '
            'às seções que você quer.', extra)
    por_nome = {}
    for chave, titulo in secoes.items():
        por_nome[chave] = chave
        por_nome[F.normalizar(titulo)] = chave
    pedido = []
    for alvo, valor in ler.items():
        if isinstance(valor, list):
            valor = ','.join(str(v) for v in valor)
        if not isinstance(valor, str) or not valor.strip():
            raise _erro_de_pedido(artefato, exemplo, secoes,
                                  'faltou dizer as seções de "%s".' % alvo)
        escolhidas = []
        for pedaco in valor.split(','):
            nome_pedido = F.normalizar(pedaco)
            if not nome_pedido:
                continue
            m = _RE_SECAO.match(nome_pedido)
            nome, pagina = m.group(1).strip(), int(m.group(2) or 1)
            if nome == SECAO_TUDO:
                novas = [(c, 1) for c in secoes]
            elif nome in por_nome:
                novas = [(por_nome[nome], max(1, pagina))]
            else:
                raise _erro_de_pedido(
                    artefato, exemplo, secoes,
                    'a seção "%s" (em "%s") não existe.' % (pedaco.strip(), alvo))
            escolhidas += [s for s in novas if s not in escolhidas]
        if not escolhidas:
            raise _erro_de_pedido(artefato, exemplo, secoes,
                                  'faltou dizer as seções de "%s".' % alvo)
        pedido.append((str(alvo), escolhidas))
    return pedido


def _resolver_alvo(alvo, nomes, por_pasta):
    """(base, [itens em ordem]) de UM alvo, ou (None, aviso).

    Documentação: o alvo é um arquivo, ou uma pasta — que vale por todos os
    arquivos dela. Resumo: o alvo é a pasta, e só o resumo DELA; uma pasta sem
    resumo próprio vale pelos resumos das de dentro. Nos dois, `.` é o projeto
    inteiro e `caminho+` é o item e o que vem depois dele na pasta dele. Aceita o
    fim do caminho e ignora acento, caixa, `\\` e `.md`. Dois caminhos diferentes
    que casam com o mesmo fim não se escolhem: vira aviso com os candidatos.
    """
    def ordem(n):
        return _ordem(n, por_pasta)
    mais = alvo.strip().endswith('+')
    k = F.normalizar(alvo.strip().rstrip('+'))
    if k in ('', '.') and not mais:
        return '.', sorted(nomes, key=ordem)

    def casam(so_o_item):
        achadas = set()
        for n in nomes:
            partes = n.split('/')
            for i in range(len(partes) if so_o_item else 1, len(partes) + 1):
                prefixo = '/'.join(partes[:i])
                p = F.normalizar(prefixo)
                if p == k or p.endswith('/' + k):
                    achadas.add(prefixo)
        return achadas

    bases = casam(True) if (mais or por_pasta) else set()
    if not bases and not mais:
        bases = casam(False)
    if not bases:
        return None, ('"%s": nada com esse caminho. ' % alvo
                      + F.sugestoes(nomes, k, rotulo='Caminhos',
                                    como_ver_todas='veja o índice de navegação'))
    if len(bases) > 1:
        lista = sorted(bases)
        resto = '\n(e mais %d)' % (len(lista) - 5) if len(lista) > 5 else ''
        return None, ('"%s" casa %d caminhos diferentes — passe o caminho inteiro de '
                      'um deles:\n' % (alvo, len(lista))
                      + '\n'.join('- %s' % b for b in lista[:5]) + resto)
    base = bases.pop()
    if not mais:
        if por_pasta and base in nomes:
            return base, [base]
        return base, sorted([n for n in nomes if n == base or n.startswith(base + '/')],
                            key=ordem)
    pai = base.rsplit('/', 1)[0] if '/' in base else ''
    da_pasta = sorted([n for n in nomes if not pai or n.startswith(pai + '/')], key=ordem)
    return pai or '.', da_pasta[da_pasta.index(base):]


# ── A leitura ────────────────────────────────────────────────────────────────
def _paginas(corpo, teto):
    """Uma seção em páginas de linhas inteiras, cada uma dentro do teto."""
    if F.contar_tokens(corpo) <= teto:
        return [corpo]
    paginas, atual, tk_atual = [], [], 0
    for linha in corpo.split('\n'):
        tk = F.contar_tokens(linha) + 1
        if tk > teto:
            linha, tk = F.cortar_em_tokens(linha, teto - 1), teto
        if atual and tk_atual + tk > teto:
            paginas.append('\n'.join(atual))
            atual, tk_atual = [], 0
        atual.append(linha)
        tk_atual += tk
    if atual:
        paginas.append('\n'.join(atual))
    return paginas


def _unidades(rel, caminho, escolhidas, secoes, teto_pagina):
    """As seções pedidas de UM item, prontas: [((secao, pagina), texto)]."""
    with open(caminho, 'r', encoding='utf-8', errors='replace') as f:
        partes = F.dividir_por_cabecalho(f.read())
    corpo_de = {F.normalizar(n): c for n, c in partes}
    unidades = []
    for secao, pagina in escolhidas:
        titulo = secoes[secao]
        corpo = corpo_de.get(F.normalizar(titulo))
        if corpo is None:
            unidades.append(((secao, pagina),
                             '## %s\n(esta seção não existe neste arquivo)' % titulo))
            continue
        paginas = _paginas(corpo, teto_pagina)
        if len(paginas) == 1:
            unidades.append(((secao, pagina), '## %s\n%s' % (titulo, corpo)))
        elif pagina > len(paginas):
            unidades.append(((secao, pagina),
                             '## %s\n(esta seção tem %d páginas — a página %d não existe)'
                             % (titulo, len(paginas), pagina)))
        else:
            for p in range(pagina, len(paginas) + 1):
                if (secao, p) not in [u[0] for u in unidades]:
                    unidades.append(((secao, p), '## %s (página %d de %d)\n%s'
                                     % (titulo, p, len(paginas), paginas[p - 1])))
    if unidades:
        chave, texto = unidades[0]
        unidades[0] = (chave, '=== %s ===\n%s' % (rel, texto))
    return unidades


def _compactar_resto(restante, nomes, por_pasta):
    """O `ler` do que ficou de fora, o mais curto que diga exatamente isso.

    `restante` é [(item, [(secao, pagina)], inteiro)], na ordem. O item que ficou
    pela metade vai sozinho, com as seções que faltam. Cada item que ficou
    inteiro de fora vira a pasta mais alta cujos itens — TODOS os do projeto —
    ficaram de fora com as mesmas seções; se nem a pasta serve, vira `item+`, e
    só em último caso ele mesmo. Assim 900 arquivos voltam como meia dúzia de
    chaves, e não 900.
    """
    def texto(escolhidas):
        return ','.join(s if p == 1 else '%s:%d' % (s, p) for s, p in escolhidas
                        if p == 1 or (s, p - 1) not in escolhidas)

    em_ordem = sorted(nomes, key=lambda n: _ordem(n, por_pasta))
    posicao = {n: i for i, n in enumerate(em_ordem)}
    debaixo = {}

    def sob(pasta):
        if pasta not in debaixo:
            debaixo[pasta] = [n for n in em_ordem
                              if not pasta or n == pasta or n.startswith(pasta + '/')]
        return debaixo[pasta]

    fora = {rel: texto(e) for rel, e, inteiro in restante if inteiro}
    resto, cobertos = {}, set()
    for rel, escolhidas, inteiro in restante:
        if rel in cobertos:
            continue
        chave, cobre = rel, [rel]
        if inteiro:
            meu = fora[rel]
            partes = rel.split('/')
            # No resumo a pasta com resumo próprio vale só por ele: "a pasta
            # inteira" não se diz com o nome dela — fica o `+`.
            for i in (range(len(partes) - 1, 0, -1) if not por_pasta else ()):
                pasta = '/'.join(partes[:i])
                if all(fora.get(n) == meu for n in sob(pasta)):
                    chave, cobre = pasta, sob(pasta)
                else:
                    break
            if chave == rel:
                pai = rel.rsplit('/', 1)[0] if '/' in rel else ''
                seguintes = [n for n in sob(pai) if posicao[n] >= posicao[rel]]
                if len(seguintes) > 1 and all(fora.get(n) == meu for n in seguintes):
                    chave, cobre = rel + '+', seguintes
        cobertos.update(cobre)
        resto[chave] = texto(escolhidas)
    return resto


def ler_por_secao(artefato, entradas, ler, secoes, exemplo, por_pasta, teto):
    """A leitura única: `entradas` vem de `entradas_md`, `teto` é o da parte."""
    nomes = sorted(entradas)
    if por_pasta:
        extra = ('\n\nPastas com resumo (%d):\n' % len(nomes)
                 + '\n'.join('- %s' % n for n in nomes))
    else:
        extra = ('\n\nOs caminhos dos arquivos estão no índice de navegação; '
                 'uma pasta vale por todos os arquivos dela.')
    pedido = _pedido(artefato, ler, secoes, exemplo, extra)
    # O conteúdo deixa ~500 tokens para os avisos e o rodapé do que não coube; a
    # página de uma seção grande, ~600 (o cabeçalho do item também).
    teto_conteudo = max(200, teto - 500)
    teto_pagina = max(500, teto - 600)

    # Um item pedido duas vezes (por ele e pela pasta dele) sai uma vez só, com
    # as seções dos dois pedidos.
    avisos, itens, vistos = [], [], {}
    for alvo, escolhidas in pedido:
        base, achados = _resolver_alvo(alvo, nomes, por_pasta)
        if base is None:
            avisos.append(achados)
            continue
        for rel in achados:
            if rel in vistos:
                vistos[rel].extend(s for s in escolhidas if s not in vistos[rel])
                continue
            vistos[rel] = list(escolhidas)
            itens.append((rel, vistos[rel]))

    # Enche até o teto, unidade por unidade, na ordem. A primeira sempre entra.
    blocos, usados, restante = [], 0, []
    for pos, (rel, escolhidas) in enumerate(itens):
        unidades = _unidades(rel, entradas[rel], escolhidas, secoes, teto_pagina)
        for n, (chave, texto) in enumerate(unidades):
            tk = F.contar_tokens(texto)
            if blocos and usados + tk > teto_conteudo:
                restante.append((rel, [c for c, _t in unidades[n:]], n == 0))
                restante += [(r, e, True) for r, e in itens[pos + 1:]]
                break
            blocos.append(texto)
            usados += tk
        if restante:
            break

    resposta = []
    if avisos:
        resposta.append('\n'.join('⚠️ %s' % a for a in avisos))
    if blocos:
        resposta.append('\n\n'.join(blocos))
    elif not avisos:
        resposta.append('%s: não há nada para ler.' % artefato)
    if restante:
        resto = _compactar_resto(restante, nomes, por_pasta)
        resposta.append(
            '(não coube no teto de %d tokens — ficaram %d %s por ler. Para o resto, '
            'chame de novo com este "ler", copiado como está:\n%s)'
            % (teto, len(restante), 'pasta(s)' if por_pasta else 'arquivo(s)',
               json.dumps(resto, ensure_ascii=False)))
    return '\n\n'.join(resposta)
