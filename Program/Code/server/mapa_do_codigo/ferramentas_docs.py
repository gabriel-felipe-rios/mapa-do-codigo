"""Os handlers que respondem a partir do que uma ROTINA escreveu — e a leitura crua.

Documentação técnica, resumo de pastas, pipeline, busca semântica, glossário,
arquivos grandes e o mapa de I/O; mais as três de leitura direta
(`grep`, `ler_arquivo`, `listar_pasta`).

⚠️ ARTEFATO NÃO GERADO DIZ QUAL AGENTE O GERA. É a diferença entre o assistente
externo desistir da linha de investigação e o usuário receber "peça para rodar o
agente X na aba Automação".

⚠️ AS TRÊS DE LEITURA CRUA PASSAM PELO FUNIL DE "QUEM PODE LER" com
`LEITOR_ASSISTENTE_EXTERNO`. É isso que faz elas respeitarem o que o usuário
tirou do escopo — e é por isso que elas existem aqui em vez de o assistente usar
as ferramentas nativas dele.
"""

import os
import re

from ferramentas_apoio import *  # noqa: F401,F403
from ferramentas_apoio import (  # noqa: E402
    erro_util, partes_artefato, LEITOR_ASSISTENTE_EXTERNO,
    _match_arquivo, _limite, _cortar, _caminho_colavel,
    SemResultado, ErroDeUso, sem_acento, para_forma_do_programa,
)

# ══════════════════════════════════════ Documentação (passou por um modelo) ══

def tool_doc_tecnica(api, project, args):
    """Por seção, de vários arquivos numa chamada (D19, D34) — a MESMA leitura
    do subagente `ler_doc_tecnica`; só o teto muda, por `quem`.

    Era `_casar_md(…, args.get('arquivo'))`: o `.md` inteiro, um arquivo por
    chamada, sem teto nenhum.
    """
    return erro_util(lambda: api._ferr_ler_doc_tecnica(
        project, ler=args.get('ler'), quem=LEITOR_ASSISTENTE_EXTERNO))


# Na seção «arquivos», cada entrada é uma linha «`nome.ext` — responsabilidade». O resumo da
# pasta não é regenerado a cada mudança (régua de 95%, de propósito), então pode citar arquivo
# que já saiu do disco. Quem confere é o MCP, antes de responder: a linha some.
_LINHA_DE_ARQUIVO = re.compile(r'^`([^`/\\]+\.[A-Za-z0-9]+)` — ')
_CABECALHO_DE_PASTA = re.compile(r'^=== (.+?) ===\s*$')


def _sem_arquivos_inexistentes(api, project, texto):
    """Tira da resposta do `resumo_pastas` as linhas de arquivo que não existem no disco."""
    if not isinstance(texto, str):
        return texto
    raiz = api._sub_root_folder(project)
    pasta, pasta_no_disco, saida = None, None, []
    for linha in texto.split('\n'):
        m = _CABECALHO_DE_PASTA.match(linha)
        if m:
            pasta = m.group(1).strip()
            # O cabeçalho pode vir no dialeto do índice (`Code/…`): a forma do programa resolve os dois.
            pasta_no_disco = os.path.join(raiz, para_forma_do_programa(api, project, pasta))
        else:
            a = _LINHA_DE_ARQUIVO.match(linha)
            if a and pasta and pasta != '.':
                if not os.path.isfile(os.path.join(pasta_no_disco, a.group(1))):
                    continue
        saida.append(linha)
    novo = '\n'.join(saida)
    return type(texto)(novo) if isinstance(texto, (SemResultado, ErroDeUso)) else novo


def tool_resumo_pastas(api, project, args):
    texto = erro_util(lambda: api._ferr_ler_resumo_pastas(
        project, ler=args.get('ler'), quem=LEITOR_ASSISTENTE_EXTERNO))
    return _sem_arquivos_inexistentes(api, project, texto)


def tool_pipeline(api, project, args):
    return erro_util(lambda: api._ferr_ler_pipeline(
        project,
        parte=(args.get('parte') or None),
        filtro=(args.get('filtro') or None),
        quem=LEITOR_ASSISTENTE_EXTERNO))


def _caminho_do_codigo(tipo, rel):
    """O caminho do ARQUIVO DE CÓDIGO, e não o do artefato de documentação que casou.

    Na documentação técnica cada arquivo vira `<arquivo>.md` (`servidor.py.md`): quem lê a resposta quer o `servidor.py`.
    No resumo de pastas o caminho já é o da pasta.
    """
    rel = rel or ''
    if tipo == 'documentacao-tecnica' and rel.lower().endswith('.md'):
        return rel[:-3]
    return rel


def _cortar_em_fim_de_frase(api, texto, teto_tokens):
    """Como `_cortar`, mas o pedaço que fica termina em fim de frase (ponto, «?», «!») ou quebra de linha.

    Nunca no meio de palavra («…para o a»). O aviso «cortado no teto» de `_cortar` continua no fim.
    """
    cortado = _cortar(api, texto, teto_tokens)
    if cortado == texto:
        return texto
    marca = '\n\n(cortado no teto'
    corpo, achou, aviso = cortado.partition(marca)
    if not achou:
        return cortado
    fim = max([m.end() for m in re.finditer(r'[.!?](?=\s|$)', corpo)] + [corpo.rfind('\n')])
    if fim > 0:
        corpo = corpo[:fim]
    elif ' ' in corpo:
        corpo = corpo[:corpo.rfind(' ')]
    return corpo.rstrip() + marca + aviso


def tool_busca_semantica(api, project, args):
    """A fonte deixou de ser fixa: `tipo` escolhe entre as duas.

    Era `search_embeddings(project, desc, 'documentacao-tecnica', 8)` — a fonte
    e o número de candidatos cravados no código. A documentação técnica e o
    resumo de pastas são as duas fontes.
    """
    desc = (args.get('descricao') or args.get('query') or '').strip()
    if not desc:
        return 'Informe o parâmetro "descricao".'
    tipo = (args.get('tipo') or 'documentacao-tecnica').strip()
    # Tipo desconhecido é recusado AQUI: o `except` abaixo engoliria o erro da
    # busca e a resposta viraria "nada encontrado" — como se o tipo existisse.
    # `espelho` caiu nessa quando o Espelho saiu (2026-09).
    from modulos.agentes.ferramentas_subagentes_constantes import BUSCA_SEMANTICA_TIPOS
    if tipo not in BUSCA_SEMANTICA_TIPOS:
        return ErroDeUso(f'Erro na chamada de busca_semantica: o tipo "{tipo}" não existe. '
                         'Use documentacao-tecnica (padrão, por arquivo) ou resumo-pastas (por pasta).\n'
                         'Exemplo de chamada certa: busca_semantica(descricao: "dicionário de tokens por arquivo", tipo: "resumo-pastas").')
    candidatos = _limite(api, 'mcp_busca_semantica_candidatos')
    # ⚠️ O trecho é cortado em TOKEN, e não nos 120 caracteres de antes: o que
    # ele consome é a janela de quem pergunta, e caractere não diz quanto de
    # janela custa — 120 de código denso não custam o mesmo que 120 de prosa.
    corte = _limite(api, 'mcp_busca_semantica_excerpt_tokens')
    try:
        r = api.search_embeddings(project, desc, tipo, candidatos)
        if r.get('success') and r.get('results'):
            limiar = _limite(api, 'mcp_busca_semantica_limiar_pct') / 100
            acima = [x for x in r['results'] if float(x.get('score', 0)) >= limiar]
            if not acima:
                melhor = max(float(x.get('score', 0)) for x in r['results'])
                fracos = '\n'.join(
                    f"- {_caminho_do_codigo(tipo, x.get('source_file'))} (score {float(x.get('score', 0)):.2f})"
                    for x in r['results'][:3])
                return SemResultado(
                    f'Nada bom para esta descrição (melhor candidato: {melhor:.2f}, abaixo do mínimo de {limiar:.2f} '
                    '— Configurações → Servidores MCP do programa). '
                    'Tente `grep` ou `onde_esta`, ou descreva de outro jeito.\n'
                    f'Os mais próximos, só para conferir:\n{fracos}')
            return f'Candidatos (busca semântica em {tipo}):\n' + '\n'.join(
                f"- {_caminho_do_codigo(tipo, x.get('source_file'))} (score {float(x.get('score', 0)):.2f}): "
                f"{_cortar_em_fim_de_frase(api, x.get('excerpt') or '', corte)}"
                for x in acima)
    except Exception:
        pass
    try:
        r = api.search_doc_content(project, desc, tipo)
        res = r.get('results', []) if isinstance(r, dict) else []
        if res:
            linhas = []
            for x in res[:candidatos]:
                if isinstance(x, dict):
                    linhas.append(f"- {x.get('source_file') or x.get('doc_path') or x}")
                else:
                    linhas.append(f"- {x}")
            return 'Candidatos (busca literal — embedding indisponível):\n' + '\n'.join(linhas)
    except Exception as e:
        return ErroDeUso(f'Busca indisponível: {e}. Use grep ou onde_esta enquanto isso.')
    return SemResultado('Nenhum candidato com semelhança suficiente para essa descrição.\n'
                        'Esta ferramenta só devolve candidatos, nunca a resposta final. '
                        'Se tem um nome em mente, use onde_esta; para um texto exato, use grep.')


# ══════════════════════════════════════════════════════════════════ Contexto ══

def tool_glossario(api, project, args):
    # ⚠️ `sugerir=True` faz o verbete ausente vir com o mais próximo; os
    # subagentes do LM Studio não passam o parâmetro e seguem como antes.
    """Uma linha de termo, um tópico, ou o índice dos tópicos — nunca o
    glossário inteiro de uma vez (D40).

    ⚠️ O corte é em TOKEN. Era em caractere (`mcp_glossario_chars`), e estava
    errado pela regra da unidade do projeto: caractere só vale onde o corte é de
    APRESENTAÇÃO — a linha do grep, que é amostra para o modelo se localizar.
    Aqui o corte é de ORÇAMENTO, porque o que se recorta é o que entra na janela
    de quem perguntou.
    """
    def _ler():
        texto = _cortar(api, api._ferr_ler_glossario(
            project, (args.get('termo') or '').strip() or None,
            (args.get('topico') or '').strip() or None, sugerir=True),
            _limite(api, 'mcp_glossario_tokens'))
        if texto.startswith(('Não existe verbete', 'Termo "', 'Tópico "')):
            return SemResultado(texto)
        return texto
    return erro_util(_ler)


# ═════════════════════════════════════════ Análise (o que está torto no código) ══

def _numero(n):
    """Com ponto de milhar: 44192 vira 44.192."""
    return f'{int(n):,}'.replace(',', '.')


def _margem_arquivos_grandes(r):
    orc = r['orcamento']
    linha = (f"Margem usada: janela de {_numero(orc['janela'])} tokens − resposta reservada "
             f"{_numero(orc['saida'])} − margem de {orc['margem_pct']}% ({_numero(orc['margem'])}) "
             f"= {_numero(r['limite'])} tokens por arquivo.")
    explica = ('Um arquivo passa do teto quando o texto dele não cabe nessa sobra numa só '
               'chamada de agente (e, na geração da documentação, o arquivo é pulado).')
    n = len(r.get('arquivos') or [])
    quanto = ('Nenhum arquivo passa do teto.' if not n
              else f'{n} arquivo(s) passam do teto e precisam ser divididos.')
    return '\n'.join([linha, explica, quanto])


def _maiores_arquivos_grandes(r):
    limite = r['limite']
    maiores = r.get('maiores') or []
    if not maiores:
        return 'Nenhum arquivo de código nas pastas de trabalho.'
    out = [f'Os {len(maiores)} maiores, em tokens, com % do teto de {_numero(limite)}:']
    for i, it in enumerate(maiores, start=1):
        pct = round(it['tokens'] / limite * 100)
        passa = ' · PASSA DO TETO' if it['tokens'] > limite else ''
        out.append(f"{i}. {it['relativo']} · {_numero(it['tokens'])} tokens · "
                   f"{pct}% do teto · {it['linhas']} linhas{passa}")
    return '\n'.join(out)


def tool_arquivos_grandes(api, project, args):
    """Os arquivos que NÃO CABEM numa chamada de agente do programa.

    ⚠️ O critério não é "os maiores": é passar do teto em token calculado
    contra a janela de contexto configurada, com o prompt vazio (o cenário mais
    generoso possível). Um arquivo listado aqui não cabe em chamada nenhuma.
    """
    parte = (args.get('parte') or '').strip().lower()
    if parte not in ('', 'margem', 'maiores'):
        return ErroDeUso(f'Erro na chamada de arquivos_grandes: a parte "{args.get("parte")}" não existe. '
                         'Partes: margem, maiores.\n'
                         'Exemplo de chamada certa: arquivos_grandes(parte: "maiores").')
    r = api.get_arquivos_grandes(project)
    if not r.get('success'):
        return ErroDeUso(r.get('error', 'Erro ao medir os arquivos.'))
    if not r.get('limite'):
        return SemResultado('O projeto não tem pastas de trabalho configuradas.')
    secoes = []
    if parte in ('', 'margem'):
        secoes.append(_margem_arquivos_grandes(r))
    if parte in ('', 'maiores'):
        secoes.append(_maiores_arquivos_grandes(r))
    return '\n\n'.join(secoes)


# A parte «le» é o que só consulta o disco; «grava» é o que o muda. Os tipos são os
# que o Mapa de Operações de disco usa (`mapas-matriz-io.js`, MIOM_FAMILIAS).
_IO_TIPOS_LE = {'read_file', 'read_dir', 'check_file', 'check_dir', 'check_path'}
_IO_TIPOS_GRAVA = {'write_file', 'create_dir', 'delete_file', 'delete_dir', 'delete'}


def tool_io(api, project, args):
    parte = (args.get('parte') or '').strip().lower()
    if parte not in ('', 'le', 'grava'):
        return ErroDeUso(f'Erro na chamada de io: a parte "{args.get("parte")}" não existe. '
                         'Partes: le (consulta o disco), grava (muda o disco).\n'
                         'Exemplo de chamada certa: io(arquivo: "Program/Code/backend/modulos/mcp_log.py", parte: "grava").')
    tipos_da_parte = {'le': _IO_TIPOS_LE, 'grava': _IO_TIPOS_GRAVA}.get(parte)
    filtro = (args.get('arquivo') or '').replace('\\', '/').lower()
    r = api.scan_file_io(project)
    if not r.get('success'):
        return r.get('error', 'Erro ao varrer I/O.')
    files = r.get('files', [])
    if filtro:
        files = [f for f in files
                 if filtro in (f.get('relative', '') + '|' + f.get('path', '')).replace('\\', '/').lower()]
    if not files:
        return SemResultado('Nenhuma operação de disco encontrada' + (f' para "{args.get("arquivo")}".' if filtro else '.'))
    max_arq = _limite(api, 'mcp_io_max_arquivos')
    max_ops = _limite(api, 'mcp_io_max_operacoes')
    out = []
    for f in files[:max_arq]:
        entradas = [e for e in f.get('entries', [])
                    if tipos_da_parte is None or e.get('type') in tipos_da_parte]
        if not entradas:
            continue
        out.append(f"{f.get('relative')} ({len(entradas) if tipos_da_parte else f.get('io_count')} operações):")
        for e in entradas[:max_ops]:
            # `alvo` é a expressão do argumento tal como escrita no código, não
            # o caminho final no disco — esse é montado em execução e não existe
            # no texto do programa. Vem junto com a chamada, e não NO LUGAR
            # dela: antes o campo entrava com `or`, então quando ele trazia
            # lixo (`'r'`, `'utf-8'`) o modelo perdia a chamada, que era a
            # informação boa, e ficava só com o lixo.
            alvo = e.get('alvo')
            linha = f"  L{e.get('line')} {e.get('type')}: {e.get('call')}"
            if alvo:
                linha += f"  → alvo: {alvo}"
            out.append(linha)
        # O corte nunca é mudo: sem esta linha o modelo recebe as 30 primeiras
        # operações achando que são todas, e conclui sobre o que não leu.
        if len(entradas) > max_ops:
            out.append(f"  ... +{len(entradas) - max_ops} operações não listadas.")
    if len(files) > max_arq:
        out.append(f'... +{len(files) - max_arq} arquivo(s) não listados.')
    if not out:
        return SemResultado(f'Nenhuma operação que {"lê" if parte == "le" else "grava"} encontrada para "{args.get("arquivo")}".')
    return '\n'.join(out)


# ═══════════════════════════════════════════════════════ Nativas com escopo ══
# ⚠️ As três passam `LEITOR_ASSISTENTE_EXTERNO` aos funis de "quem pode ler".
# É o único ponto do programa que o faz — todo o resto responde pelo LM Studio.

def _grep_sem_ocorrencia(termo, alternativas, saida, buscar):
    """Sem ocorrência, diz por quê e sugere a outra grafia.

    O grep não dobra acento: `funcao` não acha `função`. Se o termo tem acento e
    a versão sem acento acha alguma coisa, sugere essa. Em qualquer outro caso
    devolve a resposta com o aviso de que o grep é literal.
    """
    if not alternativas and sem_acento(termo) != termo.lower():
        sem = sem_acento(termo)
        achou = buscar(sem)
        m = (re.match(r'(\d+) ocorrência\(s\) de .* em (\d+) arquivo\(s\)', achou)
             if isinstance(achou, str) else None)
        if m:
            return SemResultado(f'Nenhuma ocorrência de "{termo}". O grep é literal: não ignora acento.\n'
                                f'O mais próximo é "{sem}", sem acento ({m.group(1)} ocorrências em {m.group(2)} arquivos).\n'
                                'É esse que você quer? Se sim, chame de novo com esse termo.')
    return SemResultado(saida + '\nO grep é literal: não ignora acento ("funcao" não acha "função") '
                        'e não é expressão regular. Use a|b para buscar mais de um termo de uma vez.')


def tool_grep(api, project, args):
    termo = (args.get('termo') or '').strip()
    if not termo:
        return 'Informe o parâmetro "termo".'
    # ⚠️ AUSÊNCIA TEM DE VIRAR `False`, e nunca `None`. O cliente manda `true`/
    # `false` JSON, e `args.get(...)` de um parâmetro que ele não enviou devolve
    # `None` — que é falso em Python, mas não é o mesmo valor, e o motor testa
    # `if palavra_inteira or diferenciar_maiusculas`. `bool()` fecha os dois
    # casos e mantém a assinatura do motor honesta.
    # `a|b` busca a ou b. Um termo sem `|` segue o caminho de sempre.
    alternativas = [a.strip() for a in termo.split('|') if a.strip()]
    if len(alternativas) < 2:
        alternativas = None

    def _buscar(t, alts=None):
        return erro_util(lambda: api._ferr_grep(
            project, t, pasta=(args.get('pasta') or None),
            palavra_inteira=bool(args.get('palavra_inteira')),
            diferenciar_maiusculas=bool(args.get('diferenciar_maiusculas')),
            so_contagem=bool(args.get('contagem')),
            quem=LEITOR_ASSISTENTE_EXTERNO, alternativas=alts))

    saida = _buscar(termo, alternativas)
    if isinstance(saida, str) and saida.startswith('Nenhuma ocorrência de'):
        return _grep_sem_ocorrencia(termo, alternativas, saida, _buscar)
    return saida


def tool_ler_arquivo(api, project, args):
    caminho = (args.get('caminho') or args.get('arquivo') or '').strip()
    if not caminho:
        return 'Informe o parâmetro "caminho".'
    return erro_util(lambda: api._ferr_ler_arquivo(
        project, caminho, linhas=(args.get('linhas') or None),
        quem=LEITOR_ASSISTENTE_EXTERNO))


def tool_listar_pasta(api, project, args):
    caminho = args.get('caminho')
    if caminho is None:
        return 'Informe o parâmetro "caminho".'
    return erro_util(lambda: api._ferr_listar_pasta(
        project, caminho, quem=LEITOR_ASSISTENTE_EXTERNO))


