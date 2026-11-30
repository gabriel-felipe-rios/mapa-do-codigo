"""O carimbo de frescor: uma linha avisando que a resposta pode estar velha.

**Não é ferramenta.** É uma linha acrescentada ao fim da resposta de algumas
ferramentas do servidor Mapa do código — as que leem um ARTEFATO que uma rotina
gerou antes (`fonte: 'artefato'` no catálogo). As que varrem o disco na hora
(`fonte: 'vivo'`) nunca carimbam: o dado delas não tem como estar velho. Por
isso o servidor Trabalhos (as 8 ferramentas do Quadro, todas `fonte: 'vivo'`)
não importa este módulo.

⚠️ **Fala só quando NÃO está em dia.** Silêncio é o normal, e significa "em
dia". Um aviso em toda resposta viraria ruído que o modelo aprende a ignorar em
três chamadas — que é exatamente o oposto do que este carimbo existe para
fazer.

Dois estados, e só:

    atualizando    uma rotina está rodando ou na fila do ciclo AGORA
    desatualizado  arquivo mudou desde a última passada, ou o ciclo parou no
                   meio, ou o projeto nunca foi indexado

⚠️ **`baseline: False` significa "processar tudo", e não "nada mudou".** Está
escrito no docstring de `get_arquivos_mudados`, e é a armadilha silenciosa
desta parte: lido como "nada mudou", o carimbo diria "em dia" sobre um projeto
que nunca rodou rotina nenhuma — o caso em que o aviso mais importa.

⚠️ **Não confundir os dois "Pendências".** A aba Pendências (`processando.py`)
mostra o que roda agora; o `Pendências.json` (`rotinas_pendencias.py`) é a fila
do ciclo. A colisão de termo é conhecida e aceita no projeto — não "consertar".
"""

import json
import os
import re
import time

from comum import SemResultado, ErroDeUso  # a pasta `server/` já está no sys.path (ver `ferramentas.py`)

# As três ferramentas que LISTAM arquivos do próprio projeto. As outras citam
# nomes de bibliotecas e de outros projetos, e dariam alarme falso.
FERRAMENTAS_QUE_LISTAM_ARQUIVOS = ('resumo_pastas', 'doc_tecnica', 'indice_navegacao')

# Um nome de arquivo de código dentro do texto da resposta.
_ARQUIVO_CITADO = re.compile(r'[\w./-]+\.(?:py|js|css|html|json|md|ts|tsx|jsx)\b')

# Segundos que o resultado vale dentro deste processo. `get_arquivos_mudados`
# chama `_hs_scan`, que VARRE O DISCO inteiro; sem cache, uma sessão que use
# quinze ferramentas pagaria quinze varreduras.
#
# ⚠️ O número é curto de propósito, e não é arbitrário: o ciclo de acionamentos
# leva de dezenas de segundos a minutos, então nada que aconteça dentro de uma
# janela de 15 segundos mudaria a resposta. O carimbo continua honesto.
_VALIDADE_SEGUNDOS = 15

# {project_name: (instante, texto_do_carimbo)}
_CACHE = {}


def _calcular(api, project_name):
    """O texto do carimbo, ou `''` quando está tudo em dia."""
    # 1. Rodando agora? É a resposta mais útil das duas — se uma rotina está no
    # ar, "desatualizado" é verdade mas o usuário não tem nada a fazer.
    try:
        proc = api.get_processando(project_name)
        if proc.get('success'):
            rodando = proc.get('processando') or []
            esperando = proc.get('esperando') or []
            if rodando or esperando:
                quantas = len(rodando) + len(esperando)
                return ('[atualizando] O programa está reindexando este projeto agora '
                        '(%d rotina%s). O que você acabou de ler pode mudar em instantes.'
                        % (quantas, 's' if quantas != 1 else ''))
    except Exception:
        # Carimbo que estoura não pode derrubar a ferramenta: o valor dele é
        # marginal, e o da resposta não.
        pass

    # 2. Ciclo parou no meio?
    try:
        pend = api.get_rotinas_pendencias(project_name)
        if pend.get('success') and pend.get('tem_pendencia'):
            return ('[desatualizado] O último ciclo de rotinas parou antes de terminar '
                    '(%d pendente%s). Parte da documentação deste projeto é de antes '
                    'da última mudança.'
                    % (pend.get('quantos', 0), 's' if pend.get('quantos', 0) != 1 else ''))
    except Exception:
        pass

    # 3. Arquivo mudou desde a última passada?
    try:
        mud = api.get_arquivos_mudados(project_name)
        if mud.get('success'):
            # ⚠️ AQUI. `baseline: False` = nunca houve linha de base, ou seja
            # "tudo por processar" — e `mudados` vem VAZIO nesse caso. Ler o
            # `mudados` vazio como "nada mudou" faria o carimbo silenciar
            # justamente no projeto que nunca foi indexado.
            if not mud.get('baseline'):
                return ('[desatualizado] Este projeto ainda não tem linha de base de '
                        'hashes: nenhuma rotina rodou nele. O que existir de '
                        'documentação pode estar incompleto ou ausente.')
            quantos = len(mud.get('mudados') or []) + len(mud.get('removidos') or [])
            if quantos:
                return ('[desatualizado] %d arquivo%s desde a última passada das '
                        'rotinas. A documentação deste projeto pode não refletir o '
                        'código atual — confira no próprio arquivo antes de decidir.'
                        % (quantos, 's mudaram' if quantos != 1 else ' mudou'))
    except Exception:
        pass

    return ''


def carimbo(api, project_name):
    """O carimbo, com cache curto. `''` quando está em dia."""
    agora = time.monotonic()
    guardado = _CACHE.get(project_name)
    if guardado and (agora - guardado[0]) < _VALIDADE_SEGUNDOS:
        return guardado[1]
    texto = _calcular(api, project_name)
    _CACHE[project_name] = (agora, texto)
    return texto


def _arquivos_que_o_indice_conhece(api, project_name, raiz):
    """Os caminhos (relativos à raiz, com `/`) que o Índice do código tem de uma indexação anterior.

    Vazio quando o índice não existe ou não abre: sem ele não dá para saber se um nome «sumiu» ou nunca existiu.
    """
    from modulos import caminhos as caminhos_do_programa   # o `servidor.py` já pôs o `backend` no sys.path
    try:
        with open(caminhos_do_programa.obter_arquivo_de_indice_de_simbolos(project_name), 'r', encoding='utf-8') as f:
            indice = json.load(f)
    except (OSError, ValueError):
        return set()
    conhecidos = set()
    arquivos = (indice.get('extra') or {}).get('arquivos') or {}
    for fpath in list(arquivos) + [s.get('file') for s in (indice.get('symbols') or [])]:
        if not fpath:
            continue
        try:
            conhecidos.add(os.path.relpath(fpath, raiz).replace('\\', '/') if os.path.isabs(fpath) else fpath.replace('\\', '/'))
        except ValueError:   # outro disco: não é do projeto
            continue
    return conhecidos


def _citados_que_sumiram(api, project_name, texto):
    """Os arquivos que a resposta cita, que o índice JÁ CONHECIA e que não existem mais no disco (até 5).

    ⚠️ Nome que o índice nunca teve (o usuário digitou um arquivo que nunca existiu) NÃO conta como «sumiu»: a resposta
    para ele é «não encontrado», e carimbá-la com «o índice pode estar velho» mentiria sobre o motivo.
    Confere só o que está nas pastas de trabalho. Nunca derruba a ferramenta: qualquer erro vira "nada a avisar".
    """
    try:
        raiz = api._sub_root_folder(project_name)
        conhecidos = _arquivos_que_o_indice_conhece(api, project_name, raiz)
        if not conhecidos:
            return []
        nomes_conhecidos = {c.rsplit('/', 1)[-1] for c in conhecidos}
        caminhos, nomes = set(), set()
        for dirpath, _dirs, files in api._sub_walk_escopo(api._sub_escopo(project_name)):
            for f in files:
                caminhos.add(os.path.relpath(os.path.join(dirpath, f), raiz).replace('\\', '/'))
                nomes.add(f)
        citados = list(dict.fromkeys(_ARQUIVO_CITADO.findall(texto)))[:300]
        sumidos = []
        for termo in citados:
            if '/' in termo:
                existe = (termo in caminhos
                          or any(c.endswith('/' + termo) for c in caminhos)
                          or ('Program/' + termo) in caminhos)
            else:
                existe = termo in nomes
            if existe:
                continue
            if '/' in termo:
                conhecido = (termo in conhecidos or any(c.endswith('/' + termo) for c in conhecidos)
                             or ('Program/' + termo) in conhecidos)
            else:
                conhecido = termo in nomes_conhecidos
            if conhecido:   # o índice já tinha este arquivo e ele não está mais no disco
                sumidos.append(termo)
        return sumidos[:5] + (['(e mais %d)' % (len(sumidos) - 5)] if len(sumidos) > 5 else [])
    except Exception:
        return []


def _data_curta(instante):
    return time.strftime('%d/%m %H:%M', time.localtime(instante))


def _pipeline_velho(api, project_name):
    """0 ou 1 linha: o pipeline é de antes de algum arquivo de código mudar (D19, D27, D39b).

    Vale em todo modo menos «Não avisar nada»: o aviso geral (`carimbo`) segue a opção do usuário,
    e este só fala quando o código mudou depois de o pipeline ser gerado.
    """
    try:
        from modulos.caminhos import obter_pasta_da_rotina   # o `servidor.py` já pôs o `backend` no sys.path
        pasta = obter_pasta_da_rotina(project_name, 'pipeline')
        datas = [os.path.getmtime(os.path.join(pasta, n)) for n in ('pipeline.md', '_niveis.json')
                 if os.path.isfile(os.path.join(pasta, n))]
        if not datas:
            return []
        gerado = max(datas)
        raiz = api._sub_root_folder(project_name)
        mudaram = 0
        for rel in _arquivos_que_o_indice_conhece(api, project_name, raiz):
            caminho = os.path.join(raiz, rel)
            if os.path.isfile(caminho) and os.path.getmtime(caminho) > gerado:
                mudaram += 1
        if not mudaram:
            return []
        return ['[desatualizado] O pipeline foi gerado em %s e %d arquivo(s) de código mudaram depois. '
                'A ordem descrita pode não bater com o código atual.' % (_data_curta(gerado), mudaram)]
    except Exception:
        return []


# Teto de linhas do aviso do `doc_tecnica`: pedir uma pasta inteira não pode virar uma lista sem fim.
_DOC_VELHA_MAX_LINHAS = 10


def _doc_tecnica_velha(api, project_name, argumentos):
    """Uma linha por arquivo pedido em `ler` cujo código mudou depois da documentação (D19, D39b).

    O `.md` é achado do mesmo jeito que o `doc_tecnica` acha para responder (`_sub_entradas_md` +
    `_sub_resolver_alvo`). Sem documentação para o arquivo, ou documentação mais nova: nada.
    """
    try:
        from modulos.caminhos import obter_pasta_da_rotina
        from ferramentas_apoio import para_forma_do_indice, para_forma_do_programa
        ler = argumentos.get('ler')
        if isinstance(ler, str) and ler.strip().startswith('{'):
            ler = json.loads(ler)
        if not isinstance(ler, dict) or not ler:
            return []
        entradas = api._sub_entradas_md(obter_pasta_da_rotina(project_name, 'documentacao-tecnica'))
        if not entradas:
            return []
        nomes = sorted(entradas)
        raiz = api._sub_root_folder(project_name)
        linhas, vistos = [], set()
        for alvo in ler:
            try:
                _base, achados = api._sub_resolver_alvo(para_forma_do_indice(api, project_name, str(alvo)),
                                                        nomes, False)
            except Exception:
                continue
            if not isinstance(achados, list):
                continue    # nada casou: o próprio `doc_tecnica` já diz isso
            for rel in achados:
                if rel in vistos or rel not in entradas:
                    continue
                vistos.add(rel)
                codigo = os.path.join(raiz, para_forma_do_programa(api, project_name, rel))
                if not os.path.isfile(codigo):
                    continue
                documentado, mudou = os.path.getmtime(entradas[rel]), os.path.getmtime(codigo)
                if mudou > documentado:
                    linhas.append('[desatualizado] `%s` mudou depois da documentação (documentado em %s; '
                                  'arquivo mudou em %s). Confira no próprio arquivo antes de decidir.'
                                  % (rel.rsplit('/', 1)[-1], _data_curta(documentado), _data_curta(mudou)))
        if len(linhas) > _DOC_VELHA_MAX_LINHAS:
            resto = len(linhas) - _DOC_VELHA_MAX_LINHAS
            linhas = linhas[:_DOC_VELHA_MAX_LINHAS] + ['[desatualizado] (e mais %d arquivo(s) mudaram depois '
                                                       'da documentação)' % resto]
        return linhas
    except Exception:
        return []


def aplicar(api, project_name, texto, carimba, ferramenta=None, argumentos=None):
    """Devolve a resposta com o carimbo colado no fim, se houver o que avisar.

    `carimba` vem do campo `fonte` do catálogo: `True` para `'artefato'`,
    `False` para `'vivo'`. A decisão não é tomada aqui de propósito — está no
    catálogo, ferramenta por ferramenta, onde dá para conferir a lista inteira
    de uma vez.

    Além do aviso de rotina, as ferramentas de `FERRAMENTAS_QUE_LISTAM_ARQUIVOS`
    ganham um aviso quando a resposta cita arquivo que sumiu do disco.
    """
    if not carimba or not texto:
        return texto
    # «Não achei» e «chamou errado» não são resposta velha: não levam carimbo nenhum (`comum.SemResultado` / `ErroDeUso`).
    if isinstance(texto, (SemResultado, ErroDeUso)):
        return texto
    modo = api._mcp_opcao('mcp_aviso_frescor', ('hoje', 'nenhum', 'so_se_sumiu'))
    if modo == 'nenhum':
        return texto
    partes = [texto]
    aviso = carimbo(api, project_name) if modo == 'hoje' else ''
    if aviso:
        partes.append(aviso)
    # pipeline e doc_tecnica: aviso próprio, só quando o código mudou depois de gerados (D19, D39b).
    if ferramenta == 'pipeline':
        partes.extend(_pipeline_velho(api, project_name))
    if ferramenta == 'doc_tecnica':
        partes.extend(_doc_tecnica_velha(api, project_name, argumentos or {}))
    if ferramenta in FERRAMENTAS_QUE_LISTAM_ARQUIVOS:
        sumidos = _citados_que_sumiram(api, project_name, texto)
        if sumidos:
            partes.append('[desatualizado] A resposta cita arquivo(s) que não existem mais '
                          'no disco: %s. O índice pode estar velho: confira com listar_pasta '
                          'antes de decidir.' % ', '.join(sumidos))
    return '\n\n'.join(partes)
