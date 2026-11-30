"""O chão dos handlers: o `sys.path`, os cortes e o casamento de nome de arquivo.

Arquivo próprio porque `ferramentas.py` passou a ser a MONTAGEM (ele importa os
handlers e cola no catálogo), e os dois arquivos de handler precisam destes
ajudantes — importá-los de lá fecharia um ciclo.

⚠️ O `sys.path` É RESOLVIDO AQUI, e é o que torna a família importável sozinha.
O `servidor.py` só põe `backend/` e `server/` no caminho DEPOIS de importar
estes módulos.

⚠️ `LEITOR_ASSISTENTE_EXTERNO` É QUEM RESPONDE PELOS FUNIS DE "QUEM PODE LER".
É o que faz um arquivo marcado "só o assistente externo" aparecer para o
`grep`/`ler_arquivo`/`listar_pasta` do MCP e continuar sumido para o chat
interno. Passar o valor errado não dá erro nenhum — só devolve a lista do outro
leitor.

⚠️ `_AVISO_BASE_DE_IDENTIFICADORES` É TEXTO NA RESPOSTA, E NADA MAIS. As três
ferramentas de uso continuam lendo SÓ o Índice de Identificadores; as duas bases
estão separadas por escolha de projeto, e fazer qualquer uma delas ler o grafo
desfaz essa escolha.
"""

import difflib
import os
import re
import sys

# O catálogo e o `comum.py` moram um nível acima (backend/ e server/,
# respectivamente); o `servidor.py` só põe os dois no `sys.path` depois de
# importar este módulo. Resolver aqui deixa este arquivo importável sozinho.
_SERVER_DIR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _SERVER_DIR not in sys.path:
    sys.path.insert(0, _SERVER_DIR)

_BACKEND = os.path.normpath(os.path.join(_SERVER_DIR, '..', 'backend'))
if _BACKEND not in sys.path:
    sys.path.insert(0, _BACKEND)

from comum import erro_util, montar_tools, SemResultado, ErroDeUso  # noqa: E402
from modulos.catalogo_mcp import CATALOGO_MCP  # noqa: E402

# O mesmo helper de sugestões que o `grafo_imports` e o `pipeline` usam quando
# uma parte não existe. Reusá-lo aqui é o que faz o erro de nome do `me_usam`
# ter a mesma cara — mesmo corte, mesmo formato, mesmo rodapé.
from modulos.agentes import partes_artefato  # noqa: E402

# Quem responde pelo assistente externo nos funis de "quem pode ler" (Obra 2).
# ⚠️ É o que faz um arquivo marcado "só o assistente externo" aparecer para o
# `grep`/`ler_arquivo`/`listar_pasta` do MCP e continuar sumido para o chat
# interno. Passar o valor errado aqui não dá erro nenhum — só devolve a lista
# do outro leitor.
from modulos.ignorados import LEITOR_ASSISTENTE_EXTERNO  # noqa: E402


# ⚠️ A REDAÇÃO NÃO FOI INVENTADA AQUI. É a condensação da seção "O que torna
# `eu_uso`, `me_usam` e `relacoes_uso` diferentes de um grep", do
# `Program/Assets/Biblioteca do programa/MCPs/Mapa do código/README.md`, que já lista com estas palavras
# o que estas três enxergam e um grafo de imports não.
#
# ⚠️ ISTO É TEXTO NA RESPOSTA, E NADA MAIS. As três continuam lendo SÓ o Índice
# de Identificadores. As duas bases estão separadas por escolha de projeto —
# fazer qualquer uma delas ler o grafo desfaz essa escolha.
_AVISO_BASE_DE_IDENTIFICADORES = (
    '\n\n(esta base casa MENÇÃO DE IDENTIFICADOR, e não `import`: função global '
    'JS definida num arquivo e chamada em outro, ponte `window.pywebview.api.X` '
    "↔ `def X`, ponte `evaluate_js('nomeCallback')` ↔ `function nomeCallback`, "
    'ID ou classe declarada no HTML e lida no JS, chave de dicionário escrita no '
    'Python e lida pelo nome no JS. Para quem importa quem, a ferramenta é '
    '`grafo_imports`.)')


def _match_arquivo(api, project, arquivo):
    """Casa o texto informado com uma chave de arquivo indexada do projeto.

    Devolve `(chave, recado)`. Enquanto casa, `recado` é `None` e o handler
    segue em frente. Quando NÃO casa com nada, o `recado` já vem escrito, com os
    arquivos indexados mais parecidos, e o handler devolve isso em vez de
    consultar as relações.

    ⚠️ **É PARA ISSO QUE O SEGUNDO VALOR EXISTE.** Antes esta função devolvia o
    texto cru quando nada casava, e o handler seguia adiante: `get_relacoes` de
    um caminho inexistente devolve lista vazia, e a resposta saía "ninguém usa
    (ou o índice de identificadores não foi gerado)" — **a mesma frase** que um
    arquivo real e órfão recebe. Um erro de digitação virava um fato sobre o
    projeto, e nada no texto deixava distinguir um do outro.
    """
    arquivo = (arquivo or '').replace('\\', '/').strip()
    keys = []
    try:
        r = api.list_arquivos_indexados(project)
        keys = r.get('arquivos') or r.get('files') or r.get('itens') or []
    except Exception:
        keys = []
    if not keys or not arquivo:
        # Sem índice não dá para AFIRMAR que não casou — e a resposta do handler
        # já ressalva "ou o índice de identificadores não foi gerado", que é
        # exatamente o certo neste caso. Sem `arquivo`, quem cobra o parâmetro é
        # o handler.
        return arquivo, None
    alvo = arquivo.lower()
    for k in keys:
        if k.replace('\\', '/').lower() == alvo:
            return k, None
    return arquivo, SemResultado(
        f'Caminho ok, mas {arquivo} não está no Índice de Identificadores deste projeto.\n'
        'Isso NÃO quer dizer que ninguém o usa: quer dizer que ele não foi indexado '
        '(arquivo novo, ou fora das pastas de trabalho). Para achar quem o menciona, use grep.\n'
        + partes_artefato.sugestoes(keys, alvo, rotulo='Arquivos indexados',
                                    como_ver_todas='veja a aba Relações'))


def sem_acento(texto):
    """Minúsculas e sem acento — como o glossário, a busca da tela e o MCP comparam nomes."""
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFD', str(texto or ''))
                   if not unicodedata.combining(c)).lower()


def _limite(api, chave):
    """Um limite da categoria Configurações → Servidores MCP do programa."""
    return api._mcp_limite(chave)


def _cortar(api, texto, teto_tokens):
    """Corta em TOKEN e diz quanto ficou de fora — nunca corta calado.

    ⚠️ O corte mudo é o pior dos dois mundos: quem recebe um pedaço achando que
    é o todo conclui com confiança sobre o que não leu. Mesmo princípio de
    `_sub_cortar_avisando`, do lado dos subagentes.
    """
    from modulos.tokens import contar_tokens, cortar_em_tokens
    if not texto:
        return texto
    tk = contar_tokens(texto)
    if tk <= teto_tokens:
        return texto
    return (cortar_em_tokens(texto, teto_tokens)
            + f'\n\n(cortado no teto de {teto_tokens} tokens — ficaram de fora '
              f'{tk - teto_tokens} tokens. O teto está em Configurações → '
              f'Servidores MCP do programa.)')


# ════════════════════════════════════════════════════ Caminhos e perguntas ══
# Uma camada só, por fora das 18 funções: o caminho vale igual em todas, e nenhum
# handler precisa saber dele. Tudo aqui só LÊ: nada escreve em disco.

# Por ferramenta, os argumentos que são caminho, como (argumento, tipo, forma).
#   tipo   'arquivo' · 'pasta' · 'chaves' (o argumento é um dicionário cujas CHAVES
#          são caminhos; a chave "." não se confere) · 'qualquer' (arquivo ou pasta,
#          e só se confere quando o valor tem "/": senão é nome de parte, não caminho)
#   forma  'indice' = a ferramenta usa a chave do índice (Code/…, sem o Program/)
#          'programa' = Program/Code/…
ARGUMENTOS_DE_CAMINHO = {
    'eu_uso':           [('arquivo', 'arquivo', 'indice')],
    'me_usam':          [('arquivo', 'arquivo', 'indice')],
    'relacoes_uso':     [('arquivo', 'arquivo', 'indice')],
    'comentarios':      [('arquivo', 'arquivo', 'programa')],
    'io':               [('arquivo', 'arquivo', 'programa')],
    'ler_arquivo':      [('caminho', 'arquivo', 'programa')],
    'listar_pasta':     [('caminho', 'pasta',   'programa')],
    'grep':             [('pasta',   'pasta',   'programa')],
    'doc_tecnica':      [('ler',     'chaves',  'indice')],
    'resumo_pastas':    [('ler',     'chaves',  'indice')],
    'indice_navegacao': [('parte',   'qualquer', 'indice')],
    'grafo_imports':    [('parte',   'qualquer', 'indice')],
}

# Os apelidos que os handlers já aceitam. A checagem de parâmetro obrigatório e a
# conferência de caminho respeitam os dois nomes.
ALIAS_DE_PARAMETRO = {
    'busca_semantica': {'descricao': ['query']},
    'ler_arquivo': {'caminho': ['arquivo']},
}

# O tipo do que cada ferramenta de "chaves" recebe. `resumo_pastas` pede PASTAS; sugerir
# arquivo para pasta é ruído. `doc_tecnica` fica 'qualquer' porque aceita arquivo OU pasta.
_TIPO_DAS_CHAVES = {'resumo_pastas': 'pasta'}

# Só nestas três a pergunta sem candidato ganha a dica de que pode ser variável.
_VARIAVEL_NAO_INDEXADA = ('eu_uso', 'me_usam', 'relacoes_uso')

# Estas devolvem texto cru de arquivo: não se mexe no que sai delas.
_SEM_TROCA_DE_CAMINHO = ('grep', 'ler_arquivo', 'listar_pasta')


def _existe(raiz, caminho, tipo):
    completo = os.path.join(raiz, caminho)
    if tipo == 'arquivo':
        return os.path.isfile(completo)
    if tipo == 'pasta':
        return os.path.isdir(completo)
    return os.path.exists(completo)


def _nas_pastas_de_trabalho(api, project, tipo):
    """Os caminhos, relativos à raiz e com "/", de arquivos e pastas do escopo.

    Passa pelo mesmo funil de "quem pode ler" que o `grep` usa.
    """
    raiz = api._sub_root_folder(project)
    esta_ignorado = api._sub_ignore_checker(project, LEITOR_ASSISTENTE_EXTERNO)
    achados = []
    for dirpath, dirs, files in api._sub_walk_escopo(api._sub_escopo(project)):
        if esta_ignorado(dirpath):
            dirs.clear()
            continue
        dirs[:] = [d for d in dirs if not esta_ignorado(os.path.join(dirpath, d))]
        if tipo != 'arquivo':
            achados.append(dirpath)
        if tipo != 'pasta':
            achados += [os.path.join(dirpath, f) for f in files
                        if not esta_ignorado(os.path.join(dirpath, f))]
    return [os.path.relpath(a, raiz).replace('\\', '/') for a in achados]


def _melhor_candidato(informado, achados, corte=0.75):
    """O caminho que a IA provavelmente quis dizer, ou `None`."""
    com_o_fim = [c for c in achados if c.endswith('/' + informado)]
    if com_o_fim:
        return min(com_o_fim, key=len)
    por_nome = {}
    for c in achados:
        por_nome.setdefault(c.rsplit('/', 1)[-1], []).append(c)
    parecido = difflib.get_close_matches(informado.rsplit('/', 1)[-1], list(por_nome), 1, corte)
    if not parecido:
        return None
    return max(por_nome[parecido[0]],
               key=lambda c: difflib.SequenceMatcher(None, informado, c).ratio())


def conferir_caminho(api, project, informado, tipo, pode_ser_variavel=False):
    """Confere um caminho que a IA mandou: `(caminho, None)` ou `(None, pergunta)`.

    Existir fora das pastas de trabalho também vale aqui: quem recusa é a
    ferramenta, com a mensagem de "fora do escopo", que é erro e não pergunta.
    """
    n = (informado or '').replace('\\', '/').strip().rstrip('/')
    if n in ('', '.'):
        return n, None
    raiz = api._sub_root_folder(project)
    if _existe(raiz, n, tipo):
        return n, None
    if n.startswith('Code/') and _existe(raiz, 'Program/' + n, tipo):
        candidato = 'Program/' + n
    else:
        candidato = _melhor_candidato(n, _nas_pastas_de_trabalho(api, project, tipo),
                                      _limite(api, 'mcp_sugestao_semelhanca_pct') / 100)
    if candidato:
        return None, SemResultado(
            f'Não existe {informado}.\n'
            f'O mais próximo é {candidato}.\n'
            'É esse que você quer? Se sim, chame de novo com esse caminho.')
    texto = (f'Não existe {informado}, e não achei nada parecido nas pastas de trabalho.\n'
             'Confira a grafia, a partir de Program/Code/, ou use listar_pasta para ver o que existe.')
    if pode_ser_variavel:
        texto += f'\nSe "{informado}" é uma variável: variáveis não são indexadas, use grep.'
    return None, SemResultado(texto)


def para_forma_do_indice(api, project, caminho):
    """`Program/Code/x/y.py` vira `Code/x/y.py`: relativo ao pai da pasta de trabalho."""
    absoluto = os.path.normpath(os.path.join(api._sub_root_folder(project), caminho))
    for pasta in api._sub_escopo(project):
        if api._sub_dentro_do_escopo([pasta], absoluto):
            return os.path.relpath(absoluto, os.path.dirname(pasta)).replace('\\', '/')
    return caminho


def para_forma_do_programa(api, project, texto):
    """Nas respostas, `Code/x` vira `Program/Code/x`, para cada pasta de trabalho."""
    if not isinstance(texto, str):
        return texto
    raiz = api._sub_root_folder(project)
    novo = str(texto)
    for pasta in api._sub_escopo(project):
        base = os.path.basename(pasta)
        rel = os.path.relpath(pasta, raiz).replace('\\', '/')
        if rel in (base, '.'):
            continue
        novo = re.sub(r'(?<![\w./\\-])' + re.escape(base) + '/', rel + '/', novo)
    if isinstance(texto, (SemResultado, ErroDeUso)):
        return type(texto)(novo)
    return novo


def _na_forma(api, project, caminho, forma):
    return para_forma_do_indice(api, project, caminho) if forma == 'indice' else caminho


def _chave_informada(nome, argumento, args):
    """A chave pela qual a IA mandou o valor: o parâmetro, ou um dos apelidos."""
    for chave in [argumento] + ALIAS_DE_PARAMETRO.get(nome, {}).get(argumento, []):
        if args.get(chave):
            return chave
    return None


def envolver_com_caminhos(nome, fn):
    """A função da ferramenta, com a conferência de caminho na frente.

    Na primeira falha devolve a pergunta e não chama a ferramenta: a conferência
    custa zero, e a IA vê o caminho certo antes de gastar a busca.
    """
    def chamar(api, project, args):
        args = dict(args or {})
        for argumento, tipo, forma in ARGUMENTOS_DE_CAMINHO.get(nome, []):
            chave = _chave_informada(nome, argumento, args)
            if chave is None:
                continue
            valor = args[chave]
            if tipo == 'chaves' and isinstance(valor, dict):
                novo = {}
                for caminho, secoes in valor.items():
                    if caminho == '.':
                        novo[caminho] = secoes
                        continue
                    ok, pergunta = conferir_caminho(api, project, caminho,
                                                    _TIPO_DAS_CHAVES.get(nome, 'qualquer'))
                    if pergunta:
                        return pergunta
                    novo[_na_forma(api, project, ok, forma)] = secoes
                args[chave] = novo
            elif isinstance(valor, str) and (tipo != 'qualquer' or '/' in valor):
                ok, pergunta = conferir_caminho(api, project, valor, tipo,
                                                nome in _VARIAVEL_NAO_INDEXADA)
                if pergunta:
                    return pergunta
                args[chave] = _na_forma(api, project, ok, forma)
        resultado = fn(api, project, args)
        if nome in _SEM_TROCA_DE_CAMINHO:
            return resultado
        return para_forma_do_programa(api, project, resultado)
    return chamar


# ══════════════════════════════════════════ Determinísticas (saem de índice) ══

def _caminho_colavel(s):
    """O caminho de um símbolo no dialeto do resto do MCP: `Program/Code/…`.

    O índice guarda `folder` (o caminho ABSOLUTO da pasta de trabalho) e
    `relative` (o resto, com a barra do Windows). Sozinho, o `relative` saía
    `Code\\backend\\modulos\\analise.py` — contrabarra, e sem o prefixo — e não
    colava em `ler_arquivo`, que fala `Program/Code/…` como todo o resto do
    servidor. Uma ferramenta cujo resultado não entra na outra obriga o
    assistente a adivinhar o caminho, que é justamente o que o índice existe
    para poupar.

    ⚠️ É **FORMATAÇÃO, NÃO INDEXAÇÃO**: nada é recalculado e nenhum arquivo é
    aberto. A linha continua sendo a que o índice registrou.

    ⚠️ Se `folder` vier vazio, cai no comportamento de antes em vez de estourar:
    uma exceção aqui derrubaria a ferramenta inteira por causa de um item.
    """
    rel = (s.get('relative') or '').replace('\\', '/')
    folder = s.get('folder') or ''
    prefixo = os.path.basename(os.path.normpath(folder)) if folder else ''
    return f'{prefixo}/{rel}' if prefixo else rel


