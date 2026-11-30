"""Os handlers que respondem sobre o CÓDIGO: onde está, quem usa, quem importa.

⚠️ `eu_uso`, `me_usam` E `relacoes_uso` LEEM O ÍNDICE DE IDENTIFICADORES, e
`grafo_imports` lê outra base. Não é redundância: a primeira casa MENÇÃO DE
IDENTIFICADOR — função global JS chamada de outro arquivo, ponte
`window.pywebview.api.X` ↔ `def X`, id declarado no HTML e lido no JS —, e a
segunda casa `import`. Unificá-las apaga justamente o que um grep não acha.

⚠️ OS `_ferr_*` DA `Api` LEVANTAM `ValueError` COM A MENSAGEM PENSADA PARA O
MODELO LER. O `servidor.py` embrulharia qualquer exceção num
`Erro na ferramenta X: …`, que perde essa redação — por isso todo handler que os
chama captura `ValueError` e devolve `str(e)`.
"""

import difflib
import os

from ferramentas_apoio import *  # noqa: F401,F403
from ferramentas_apoio import (  # noqa: E402
    erro_util, partes_artefato, LEITOR_ASSISTENTE_EXTERNO,
    _AVISO_BASE_DE_IDENTIFICADORES, _match_arquivo, _limite, _cortar,
    _caminho_colavel, SemResultado, ErroDeUso, sem_acento,
)


def _onde_esta_sem_achado(nome, syms, corte=0.75):
    """O que responder quando o símbolo não existe: o mais próximo, e o próximo passo.

    Compara sem acento e sem caixa. Com um só próximo, pergunta se é esse; com
    vários, pergunta se é um deles. Sempre diz o que fazer quando não é um
    símbolo: busca_semantica para descrição, grep para variável.
    """
    por_nome = {}
    for s in syms:
        por_nome.setdefault(sem_acento(s.get('name') or ''), s)
    proximos = difflib.get_close_matches(sem_acento(nome), list(por_nome), n=3, cutoff=corte)
    fim = ('Se só sabe a descrição, use busca_semantica. Variáveis não são indexadas: '
           'se for uma variável, use grep.')
    if not proximos:
        return SemResultado(f'Não existe símbolo chamado "{nome}".\n{fim}')
    nomes = [f"{por_nome[p].get('name')} ({por_nome[p].get('type')})" for p in proximos]
    if len(nomes) == 1:
        frase = f'O mais próximo é {nomes[0]}. É esse que você quer?'
    else:
        frase = f'Os mais próximos são {", ".join(nomes)}. É um desses que você quer?'
    return SemResultado(f'Não existe símbolo chamado "{nome}".\n{frase}\n{fim}')


def tool_onde_esta(api, project, args):
    nome = (args.get('nome') or '').strip()
    if not nome:
        return 'Informe o parâmetro "nome".'
    r = api.get_symbol_index(project)
    idx = r.get('index') if r.get('success') else None
    if not idx:
        return SemResultado('O índice de símbolos ainda não foi gerado para este projeto. '
                            'Peça ao usuário para rodar a rotina Índice de símbolos na aba Automação; '
                            'enquanto isso, use grep.')
    syms = idx.get('symbols', [])
    low = sem_acento(nome)
    exatos = [s for s in syms if sem_acento(s.get('name') or '') == low]
    parciais = [s for s in syms if low in sem_acento(s.get('name') or '') and s not in exatos]
    achados = (exatos + parciais)[:_limite(api, 'mcp_onde_esta_max_simbolos')]
    if not achados:
        return _onde_esta_sem_achado(nome, syms, _limite(api, 'mcp_sugestao_semelhanca_pct') / 100)
    linhas = [f"- {s.get('name')} ({s.get('type')}) — {_caminho_colavel(s)}:{s.get('line')}" for s in achados]
    return f'{len(achados)} símbolo(s) para "{nome}":\n' + '\n'.join(linhas)


# Um casamento de nome entre linguagens que NÃO têm ponte por nome: um `.py` «usando» um `.css`/`.html` só porque os dois
# têm um identificador comum (`erro`, `sintese`…). A ponte back↔front de verdade (função exposta do `.py` chamada no `.js`,
# ID do `.html` lido no `.js`) fica de fora desta regra e continua em «Usa (certos)».
_EXTENSOES_SO_PELO_NOME = {'.css', '.html'}


def _cruza_sem_ponte(arq_a, arq_b):
    ea, eb = os.path.splitext(arq_a)[1].lower(), os.path.splitext(arq_b)[1].lower()
    return (ea == '.py' and eb in _EXTENSOES_SO_PELO_NOME) or (eb == '.py' and ea in _EXTENSOES_SO_PELO_NOME)


def _separar_usa_ambiguo(arq, usa):
    """`(certos, ambiguos)`. Entre linguagens sem ponte, só sobra em «Pode usar» o nome que UM arquivo único define.

    O rótulo «(ambíguo: também em …)» já vem do índice quando mais de um arquivo define o nome; esse é o nome comum
    demais, e some da resposta. Se não sobrou nenhum nome único, o arquivo não aparece em lugar nenhum.
    """
    certos, ambiguos = [], []
    for u in usa:
        if not _cruza_sem_ponte(arq, u.get('arquivo') or ''):
            certos.append(u)
            continue
        unicos = [v for v in u.get('via', []) if '(ambíguo' not in v]
        if unicos:
            ambiguos.append({**u, 'via': unicos})
    return certos, ambiguos


def tool_eu_uso(api, project, args):
    arq, recado = _match_arquivo(api, project, args.get('arquivo', ''))
    if recado:
        return recado
    r = api.get_relacoes(project, arq, confirmadas=True)
    if not r.get('success'):
        return r.get('error', 'Erro ao ler relações.')
    certos, ambiguos = _separar_usa_ambiguo(arq, r.get('usa', []))
    if not certos and not ambiguos:
        return (f'{arq}: não usa ninguém (ou o índice de identificadores não foi '
                'gerado).' + _AVISO_BASE_DE_IDENTIFICADORES)

    def linha(u):
        return f"- {u.get('arquivo')} (via {', '.join(u.get('via', []))})"
    partes = []
    if certos:
        partes.append(f'{arq} — Usa (certos):\n' + '\n'.join(linha(u) for u in certos))
    if ambiguos:
        partes.append('Pode usar (ambíguos: só o NOME casa, e o arquivo é de outra linguagem; confira antes de confiar):\n'
                      + '\n'.join(linha(u) for u in ambiguos))
    return '\n\n'.join(partes) + _AVISO_BASE_DE_IDENTIFICADORES


def tool_me_usam(api, project, args):
    arq, recado = _match_arquivo(api, project, args.get('arquivo', ''))
    if recado:
        return recado
    r = api.get_relacoes(project, arq, confirmadas=True)
    if not r.get('success'):
        return r.get('error', 'Erro ao ler relações.')
    usado = r.get('usado_por', [])
    if not usado:
        return (f'{arq}: ninguém usa (ou o índice de identificadores não foi '
                'gerado).' + _AVISO_BASE_DE_IDENTIFICADORES)
    return (f'{arq} é USADO POR:\n' + '\n'.join(
        f"- {u.get('arquivo')} (via {', '.join(u.get('via', []))})" for u in usado)
        + _AVISO_BASE_DE_IDENTIFICADORES)


def tool_relacoes_uso(api, project, args):
    arq, recado = _match_arquivo(api, project, args.get('arquivo', ''))
    if recado:
        return recado
    # O nível deixou de ser o `3` cravado aqui: virou campo de Configurações →
    # Servidores MCP do programa, porque quão fundo a cascata desce é decisão
    # de quem usa.
    nivel = _limite(api, 'mcp_cascata_nivel')
    r = api.get_cascata(project, arq, nivel, confirmadas=True)
    if not r.get('success'):
        return r.get('error', 'Erro ao ler cascata.')
    niveis = r.get('niveis', [])
    if not niveis:
        return SemResultado(f'{arq}: nada quebra em cascata (nível ≤ {nivel}).'
                            + _AVISO_BASE_DE_IDENTIFICADORES)
    por_pagina = _limite(api, 'mcp_relacoes_itens_por_pagina')
    teto = _limite(api, 'mcp_relacoes_teto_total')
    contagem = ' · '.join(f"nível {nv.get('nivel')}: {len(nv.get('itens', []))}" for nv in niveis)
    if r.get('restantes'):
        contagem += f" · além do nível {nivel}: {r['restantes']}"
    topo = (f'Cascata de impacto de {arq} (nível ≤ {nivel} — só o que quebra). '
            f'Contagem por nível: {contagem}. (O nível 1 é o que `me_usam` lista.)')
    pedido = args.get('nivel')
    escolhidos = [nv for nv in niveis if pedido in (None, '') or nv.get('nivel') == int(pedido)]
    if not escolhidos:
        return SemResultado(topo + f'\nNão há o nível {pedido} nesta cascata. Níveis: '
                            + ', '.join(str(nv.get('nivel')) for nv in niveis) + '.')
    itens = [(nv.get('nivel'), it) for nv in escolhidos for it in nv.get('itens', [])]
    pagina = max(1, int(args.get('pagina') or 1))
    if len(itens) > teto and not args.get('pagina'):
        return (topo + f'\nSão {len(itens)} itens, acima do teto de {teto} por consulta '
                f'(Configurações → Servidor MCP do programa). Peça um nível menor '
                f'(parâmetro "nivel") ou uma página (parâmetro "pagina", {por_pagina} itens cada).'
                + _AVISO_BASE_DE_IDENTIFICADORES)
    inicio = (pagina - 1) * por_pagina
    if inicio >= min(len(itens), teto):
        return SemResultado(topo + f'\nA página {pagina} está além do teto de {teto} itens '
                            f'({len(itens)} no total). Peça um nível menor.')
    fatia = itens[inicio:inicio + por_pagina]
    fim_visivel = min(inicio + len(fatia), teto)
    fatia = fatia[:max(0, fim_visivel - inicio)]
    out = [topo, f'Itens {inicio + 1}–{inicio + len(fatia)} de {len(itens)} (página {pagina}):']
    nivel_atual = None
    for n, it in fatia:
        if n != nivel_atual:
            out.append(f'Nível {n}:')
            nivel_atual = n
        out.append(f"  - {it.get('arquivo')} (via {', '.join(it.get('via', []))}, através de {it.get('atraves_de', '')})")
    if inicio + len(fatia) < len(itens):
        out.append(f'... há mais; use "pagina": {pagina + 1}.')
    return '\n'.join(out) + _AVISO_BASE_DE_IDENTIFICADORES


def tool_indice_navegacao(api, project, args):
    """O mapa do projeto, servido EM PARTES — como as três irmãs.

    ⚠️ Este handler lia o `.md` cru e devolvia a árvore inteira: **15.497 tokens
    numa tacada**, sem teto e sem paginação — a única ferramenta de artefato
    assim. Era a anomalia, e não o padrão: `_ferr_ler_indice` já divide por
    cabeçalho, já serve por partes e já traz a dica de que o índice é POR PASTA,
    e o prompt do Buscador já descreve a ferramenta exatamente assim para o
    modelo local ("sem parâmetro, devolve a LISTA das partes"). Aqui ela só
    deixou de ser ignorada — nenhum mecanismo novo foi escrito.

    ⚠️ **O comportamento muda, e de propósito.** Com `mcp_teto_parte_tokens` em
    12000, `indice_navegacao()` passa a devolver o índice das 41 partes (~732
    tokens) em vez da árvore inteira. Quem quiser a árvore numa chamada só põe
    esse campo em **16000** (Configurações → Servidores MCP do programa): fica
    acima dos 15.497 do índice e ainda abaixo dos 19.369 do pipeline, que
    continua paginado. É a única forma de descobrir o ajuste sem refazer a
    medição.

    ⚠️ **O `erro_util` é obrigatório aqui.** `_sub_conteudo_agente` levanta
    `ValueError` quando o artefato não foi gerado, e `casar_parte` levanta
    `ValueError` com as sugestões quando a parte não existe. Sem o embrulho, as
    duas viram `Erro na ferramenta indice_navegacao: …` e perdem a redação que
    foi escrita para o modelo ler.
    """
    return erro_util(lambda: api._ferr_ler_indice(
        project,
        parte=(args.get('parte') or None),
        quem=LEITOR_ASSISTENTE_EXTERNO))


def tool_grafo_imports(api, project, args):
    return erro_util(lambda: api._ferr_ler_grafo_imports(
        project,
        parte=(args.get('parte') or None),
        quem=LEITOR_ASSISTENTE_EXTERNO))


def _casar_md(api, project, agent, alvo, oque):
    """Acha o `.md` daquele arquivo dentro da árvore de saída de uma rotina.

    A saída espelha as pastas de trabalho. Ir direto ao caminho montado à mão
    não funciona — a árvore tem prefixo de pasta que o assistente não conhece.

    O casamento é pelo CAMINHO: nome repetido (`__init__.py`,
    `system-prompt.txt`) devolvia a doc de outro arquivo do mesmo projeto. Em
    ordem: o caminho inteiro ou o fim dele; o nome do arquivo; o nome contido.
    Mais de um candidato não escolhe: devolve a lista para quem pediu passar o
    caminho.
    """
    alvo = (alvo or '').replace('\\', '/').lower()
    if not alvo:
        return 'Informe o parâmetro "arquivo".'
    lst = api.list_agent_files(project, agent)
    files = [f for f in lst.get('files', []) if f.endswith('.md')]
    if not files:
        return SemResultado(f'{oque} ainda não foi gerado para este projeto. Peça ao usuário para rodar a rotina correspondente na aba Automação.')
    alvo = alvo[:-3] if alvo.endswith('.md') else alvo
    nome = alvo.split('/')[-1]
    norm = {f: f.replace('\\', '/').lower()[:-3] for f in files}
    cand = [f for f, n in norm.items() if n == alvo or n.endswith('/' + alvo)]
    if not cand:
        cand = [f for f, n in norm.items() if n == nome or n.endswith('/' + nome)]
    if not cand:
        cand = [f for f, n in norm.items() if nome in n]
    if not cand:
        return SemResultado(f'Sem {oque.lower()} para "{alvo}". O arquivo pode não ter comentário, ou não ter sido indexado; confira o caminho com listar_pasta.')
    if len(cand) > 1:
        caminhos = '\n'.join(f.replace('\\', '/')[:-3] for f in sorted(cand)[:20])
        return (f'Há {len(cand)} arquivos que casam com "{alvo}". Passe o caminho '
                f'de um deles:\n{caminhos}')
    r = api.read_agent_file(project, agent, cand[0])
    return r.get('content', '') if r.get('success') else r.get('error', 'Erro.')


def tool_comentarios(api, project, args):
    return _casar_md(api, project, 'comentarios', args.get('arquivo'),
                     'Os comentários')


def tool_bibliotecas(api, project, args):
    """Sem `nome`, a lista das de terceiros; com `nome`, a ficha daquela.

    A saída da rotina é uma árvore de `.md` em dois grupos —
    `Bibliotecas de terceiros (N)/` e `Padrão da linguagem (N)/`. Sem parâmetro
    listam-se as de TERCEIROS, e não as duas: as da linguagem padrão são
    dezenas de `os`, `sys`, `json` que o assistente já conhece e que só
    afogariam as que importam.
    """
    lst = api.list_agent_files(project, 'bibliotecas')
    files = [f for f in lst.get('files', []) if f.endswith('.md')]
    if not files:
        return SemResultado('As bibliotecas ainda não foram indexadas neste projeto. Peça ao usuário para rodar a rotina Bibliotecas na aba Automação.')

    nome = (args.get('nome') or '').strip().lower()
    if nome:
        cand = [f for f in files if nome in os.path.basename(f).lower()]
        if not cand:
            cand = [f for f in files if nome in f.lower()]
        if not cand:
            return SemResultado(f'Não existe biblioteca chamada "{args.get("nome")}". '
                    'Chame esta ferramenta sem parâmetro para ver a lista.')
        r = api.read_agent_file(project, 'bibliotecas', cand[0])
        return r.get('content', '') if r.get('success') else r.get('error', 'Erro.')

    terceiros = [f for f in files if f.replace('\\', '/').lower().startswith('bibliotecas de terceiro')]
    if not terceiros:
        return SemResultado('Nenhuma biblioteca de terceiros neste projeto — só as padrão da '
                'linguagem. Peça uma pelo nome para ver a ficha dela.')
    # `{grupo}/{linguagem}/{nome}.md` → agrupa pela linguagem, que é o nível do meio.
    por_lang = {}
    for f in terceiros:
        partes = f.replace('\\', '/').split('/')
        lang = partes[1] if len(partes) > 2 else '(sem linguagem)'
        por_lang.setdefault(lang, []).append(os.path.splitext(partes[-1])[0])
    out = ['Bibliotecas de terceiros deste projeto '
           '(peça uma pelo nome para ver onde é usada):']
    for lang in sorted(por_lang):
        out.append(f'\n{lang}:')
        out.append('  ' + ' · '.join(sorted(por_lang[lang])))
    return '\n'.join(out)


