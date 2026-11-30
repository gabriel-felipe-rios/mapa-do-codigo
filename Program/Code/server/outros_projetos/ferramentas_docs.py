"""Os handlers que respondem a partir do que uma ROTINA escreveu, e a análise.

Documentação técnica, resumo de pastas, pipeline, busca por descrição, glossário,
arquivos grandes e o mapa de I/O.

⚠️ ARTEFATO NÃO GERADO DIZ QUAL ROTINA O GERA (`leitura.falta`). É a diferença
entre o assistente externo desistir da linha de investigação e o usuário receber
"peça para rodar a rotina X na aba Automação daquele projeto".

── O que mudou com a reformulação do MCP Mapa do código (2026-10) ──
Estes handlers acompanham os do programa (`server/mapa_do_codigo/ferramentas_docs.py`):

* `doc_tecnica` e `resumo_pastas` são lidas POR SEÇÃO (`ler`), de vários alvos
  numa chamada — ver `secoes.py`;
* `pipeline` é lido por NÍVEL (Visão geral → área → bloco → cadeia) — ver
  `pipeline_niveis.py`;
* `glossario` serve um termo, um tópico ou o índice dos tópicos — nunca o
  glossário inteiro;
* `arquivos_grandes` e `io` ganharam o parâmetro `parte`;
* `duplicados` e o Espelho Markdown **saíram do programa**, e daqui com eles.

── Duas ferramentas respondem MENOS aqui que no MCP Mapa do código, e está dito ──

**`busca_semantica` faz busca LITERAL.** A busca por embedding exige gerar o
vetor da pergunta, e isso passa pelo modelo local que o programa hospeda. Este
servidor não invoca o programa (é a decisão de ser autocontido). A descrição da
ferramenta diz isso ao modelo, para ele não concluir que "nada encontrado"
significa "não existe".

**`arquivos_grandes` mede contra um teto que vem do parâmetro.** No programa o
teto é calculado do orçamento de contexto configurado lá (janela − resposta −
margem); este servidor não lê a configuração do programa. A resposta diz qual
teto usou, para ninguém comparar dois números que medem coisas diferentes.

O `io` lê as operações que a rotina Índice de Símbolos gravou (como o programa, desde
a Fase 04) e só cai no motor de expressão regular para o arquivo que o índice
não tem. O regex olha a linha e pega a primeira coisa entre aspas — em
`open(f, 'r', encoding='utf-8')` isso captura `'r'` —, por isso o alvo dele sai
marcado como aproximado.

⚠️ O que NENHUM dos motores faz é descobrir o caminho REAL no disco: ele não
está no código, é montado em tempo de execução.
"""

import difflib
import os
import re

import leitura as L
import secoes as S
import pipeline_niveis as PN


# ═════════════════════════════ Documentação (passou por um modelo) ══

def tool_doc_tecnica(projeto, args, _liberados):
    entradas = S.entradas_md(L.pasta_da_rotina(projeto, 'documentacao-tecnica'))
    if not entradas:
        raise L.falta('documentacao-tecnica', projeto)
    return S.ler_por_secao('documentação técnica', entradas, args.get('ler'),
                           S.SECOES_DOC_TECNICA, S.EXEMPLO_LER_DOC_TECNICA,
                           por_pasta=False, teto=L.TETO_PARTE)


# Na seção «arquivos», cada entrada é uma linha «`nome.ext` — responsabilidade». O
# resumo da pasta não é regenerado a cada mudança, então pode citar arquivo que já
# saiu do disco. Quem confere é o servidor, antes de responder: a linha some.
_LINHA_DE_ARQUIVO = re.compile(r'^`([^`/\\]+\.[A-Za-z0-9]+)` — ')
_CABECALHO_DE_PASTA = re.compile(r'^=== (.+?) ===\s*$')


def _sem_arquivos_inexistentes(escopo, texto):
    """Tira da resposta do `resumo_pastas` as linhas de arquivo que não existem.

    O cabeçalho da pasta vem no dialeto do índice (`Code/…`, o nome da pasta de
    trabalho na frente): ele é resolvido contra as pastas de trabalho do projeto
    consultado. Pasta que não se resolve deixa a linha como está — na dúvida,
    não esconde.
    """
    pasta_no_disco, pasta, saida = None, None, []
    for linha in texto.split('\n'):
        m = _CABECALHO_DE_PASTA.match(linha)
        if m:
            pasta = m.group(1).strip()
            pasta_no_disco = _resolver_pasta_do_resumo(escopo, pasta)
        else:
            a = _LINHA_DE_ARQUIVO.match(linha)
            if a and pasta and pasta != '.' and pasta_no_disco:
                if not os.path.isfile(os.path.join(pasta_no_disco, a.group(1))):
                    continue
        saida.append(linha)
    return '\n'.join(saida)


def _resolver_pasta_do_resumo(escopo, pasta):
    rel = pasta.replace('\\', '/').strip('/')
    candidatos = [os.path.join(escopo.raiz, *rel.split('/'))]
    for base in escopo.pastas:
        # `Code/backend` com a pasta de trabalho `.../Program/Code`: o primeiro
        # pedaço do cabeçalho é o NOME da pasta de trabalho.
        partes = rel.split('/')
        if partes and partes[0] == os.path.basename(base):
            candidatos.append(os.path.join(base, *partes[1:]))
        candidatos.append(os.path.join(base, *partes))
    for c in candidatos:
        if os.path.isdir(c):
            return c
    return None


def tool_resumo_pastas(projeto, args, _liberados):
    entradas = S.entradas_md(L.pasta_da_rotina(projeto, 'resumo-pastas'))
    if not entradas:
        raise L.falta('resumo-pastas', projeto)
    texto = S.ler_por_secao('resumo de pastas', entradas, args.get('ler'),
                            S.SECOES_RESUMO_PASTAS, S.EXEMPLO_LER_RESUMO_PASTAS,
                            por_pasta=True, teto=L.TETO_PARTE)
    try:
        return _sem_arquivos_inexistentes(L.Escopo(projeto), texto)
    except L.ErroDeUso:
        return texto


def tool_pipeline(projeto, args, _liberados):
    return PN.servir(L.pasta_da_rotina(projeto, 'pipeline'),
                     parte=(args.get('parte') or None),
                     filtro=(args.get('filtro') or None),
                     teto=L.TETO_PARTE)


# As fontes em que a busca por descrição procura. Os dois ids são os mesmos do
# programa (`BUSCA_SEMANTICA_TIPOS`) — eles viajam como parâmetro e não podem ser
# renomeados aqui. `espelho` saiu quando o Espelho Markdown saiu (2026-09).
FONTES_DA_BUSCA = ('documentacao-tecnica', 'resumo-pastas')


def tool_busca_semantica(projeto, args, _liberados):
    descricao = (args.get('descricao') or args.get('query') or '').strip()
    if not descricao:
        return 'Informe o parâmetro "descricao".'
    tipo = (args.get('tipo') or 'documentacao-tecnica').strip()
    if tipo not in FONTES_DA_BUSCA:
        raise L.ErroDeUso(
            'Erro na chamada de busca_semantica: o tipo "%s" não existe. Use '
            'documentacao-tecnica (padrão, por arquivo) ou resumo-pastas (por pasta).\n'
            'Exemplo de chamada certa: busca_semantica(descricao: "dicionário de '
            'tokens por arquivo", tipo: "resumo-pastas").' % tipo)
    arquivos = L.arquivos_da_rotina(projeto, tipo)
    if not arquivos:
        raise L.falta(tipo, projeto)

    alvo = descricao.lower()
    achados = []
    for rel in arquivos:
        conteudo = L.ler_texto(L.pasta_da_rotina(projeto, tipo, *rel.split('/')))
        pos = conteudo.lower().find(alvo)
        if pos == -1:
            continue
        ini = max(0, pos - 200)
        fim = min(len(conteudo), pos + len(descricao) + 200)
        trecho = ('…' if ini > 0 else '') + conteudo[ini:fim].strip() + ('…' if fim < len(conteudo) else '')
        achados.append('- %s: %s' % (rel, L.cortar_em_tokens(trecho, L.TETO_EXCERTO_TOKENS)))
        if len(achados) >= L.MAX_CANDIDATOS:
            break
    if not achados:
        return ('Nada encontrado para "%s" em %s do projeto "%s". ⚠️ A busca aqui é '
                'LITERAL: ela casa o texto como você escreveu, e não por sentido. '
                'Tente outra palavra, ou use `onde_esta` se souber o nome.'
                % (descricao, tipo, projeto))
    return ('Candidatos (busca literal em %s do projeto "%s") — é um achador, não a '
            'resposta final:\n' % (tipo, projeto) + '\n'.join(achados))


# ══════════════════════════════════════════════════════════════ Contexto ══

def _chave_do_termo(texto):
    """A chave com que um termo é comparado: sem acento, sem caixa, sem crase."""
    return L.sem_acento(str(texto or '').strip().strip('`').strip())


def tool_glossario(projeto, args, _liberados):
    """Uma linha de termo, um tópico, ou o índice dos tópicos — nunca o
    glossário inteiro de uma vez.

    ⚠️ O corte é em TOKEN, e é de ORÇAMENTO: o que se recorta é o que entra na
    janela de quem perguntou.
    """
    texto = L.artefato(projeto, 'glossario', 'glossario.md')
    termo = (args.get('termo') or '').strip()
    topico = (args.get('topico') or '').strip()

    # As seções `### Tópico`, cada uma com o cabeçalho da tabela e as linhas.
    secoes = []
    for linha in texto.splitlines():
        if linha.startswith('### '):
            secoes.append({'titulo': linha[4:].strip(), 'cabecalho': [], 'linhas': []})
        elif secoes and linha.startswith('|'):
            if len(secoes[-1]['cabecalho']) < 2:
                secoes[-1]['cabecalho'].append(linha)
            else:
                secoes[-1]['linhas'].append(linha)

    def celula_do_termo(linha):
        return linha.strip('|').split('|', 1)[0].strip().strip('`').strip()

    indice = ', '.join('%s (%d)' % (s['titulo'], len(s['linhas'])) for s in secoes)

    if termo:
        alvo = _chave_do_termo(termo)
        achados = []
        for s in secoes:
            linhas = [l for l in s['linhas'] if _chave_do_termo(celula_do_termo(l)) == alvo]
            if linhas:
                achados.append('\n'.join(['### ' + s['titulo']] + s['cabecalho'] + linhas))
        if not achados:
            todos = {celula_do_termo(l): l for s in secoes for l in s['linhas']}
            chaves = {_chave_do_termo(t): t for t in todos}
            perto = difflib.get_close_matches(alvo, list(chaves), n=3, cutoff=0.6)
            if perto:
                nomes = [chaves[p] for p in perto]
                frase = ('O mais próximo é %s. É esse que você quer?' % nomes[0]
                         if len(nomes) == 1 else
                         'Os mais próximos são %s. É um desses que você quer?' % ', '.join(nomes))
                return L.SemResultado('Não existe verbete para "%s" no projeto "%s".\n%s\nTópicos: %s'
                                      % (termo, projeto, frase, indice))
            return L.SemResultado('Termo "%s" não está no glossário do projeto "%s". Tópicos: %s'
                                  % (termo, projeto, indice))
        return L.cortar('\n\n'.join(achados), L.TETO_GLOSSARIO)

    if topico:
        alvo = _chave_do_termo(topico)
        for s in secoes:
            if _chave_do_termo(s['titulo']) == alvo:
                return L.cortar('\n'.join(['### ' + s['titulo']] + s['cabecalho'] + s['linhas']),
                                L.TETO_GLOSSARIO)
        return L.SemResultado('Tópico "%s" não está no glossário do projeto "%s". Tópicos: %s'
                              % (topico, projeto, indice))

    return '\n'.join(['Tópicos do glossário de "%s":' % projeto]
                     + ['- %s: %d termo(s)' % (s['titulo'], len(s['linhas'])) for s in secoes]
                     + ['', 'Passe "termo" para a linha de um termo, ou "topico" para um '
                            'tópico inteiro.'])


# ═════════════════════════════════════════ Análise (o que está torto no código) ══

# As extensões que contam como código para a varredura. Cópia da lista do
# programa (`CODE_EXTS`, em `analise.py`): inclui `.rb`/`.php`/`.swift`, que são
# código mesmo sem gramática instalada, e exclui `.html`/`.css`, porque a
# fronteira aqui é código × marcação.
EXTENSOES_DE_CODIGO = {
    '.py', '.pyw', '.js', '.jsx', '.ts', '.tsx', '.cs', '.java', '.go',
    '.rs', '.c', '.cpp', '.cc', '.h', '.hpp', '.rb', '.php', '.swift',
}


def _numero(n):
    """Com ponto de milhar: 44192 vira 44.192."""
    return '{:,}'.format(int(n)).replace(',', '.')


def tool_arquivos_grandes(projeto, args, _liberados):
    """Os arquivos que não cabem numa leitura só — e os que mais pesam.

    ⚠️ **O TETO AQUI É UM PARÂMETRO, e no MCP Mapa do código é calculado.** Lá ele
    sai do orçamento de contexto configurado no programa (janela − resposta
    reservada − margem); este servidor não lê aquela configuração, então o teto
    vem do modelo ou do padrão (`TETO_LER_ARQUIVO`). A resposta diz qual teto
    usou, para ninguém comparar dois números que medem coisas diferentes.
    """
    parte = (args.get('parte') or '').strip().lower()
    if parte not in ('', 'margem', 'maiores'):
        raise L.ErroDeUso(
            'Erro na chamada de arquivos_grandes: a parte "%s" não existe. Partes: '
            'margem, maiores.\nExemplo de chamada certa: '
            'arquivos_grandes(projeto: "Meu app", parte: "maiores").' % args.get('parte'))
    escopo = L.Escopo(projeto)
    try:
        teto = int(args.get('teto') or L.TETO_LER_ARQUIVO)
    except (TypeError, ValueError):
        teto = L.TETO_LER_ARQUIVO

    todos = []
    for dirpath, dirs, files in escopo.caminhar():
        if escopo.removido(dirpath):
            dirs.clear()
            continue
        dirs[:] = [d for d in dirs if not escopo.removido(os.path.join(dirpath, d))]
        for fname in sorted(files):
            caminho = os.path.join(dirpath, fname)
            if escopo.removido(caminho):
                continue
            if os.path.splitext(fname)[1].lower() not in EXTENSOES_DE_CODIGO:
                continue
            try:
                conteudo = L.ler_texto(caminho)
            except Exception:
                continue
            todos.append((escopo.relativo(caminho), len(conteudo.splitlines()),
                          L.contar_tokens(conteudo)))
    if not todos:
        return L.SemResultado('Nenhum arquivo de código nas pastas de trabalho do projeto "%s".' % projeto)
    todos.sort(key=lambda x: -x[2])
    grandes = [t for t in todos if t[2] > teto]

    secoes = []
    if parte in ('', 'margem'):
        quanto = ('Nenhum arquivo passa do teto.' if not grandes else
                  '%d arquivo(s) passam do teto e precisam ser divididos.' % len(grandes))
        secoes.append('Teto usado: %s tokens por arquivo (parâmetro "teto"; padrão %s). '
                      'Aqui ele NÃO é calculado da janela de contexto configurada no '
                      'programa, como no MCP Mapa do código.\n%s'
                      % (_numero(teto), _numero(L.TETO_LER_ARQUIVO), quanto))
    if parte in ('', 'maiores'):
        mostrados = todos[:L.MAX_ARQUIVOS_GRANDES]
        linhas = ['Os %d maiores do projeto "%s", em tokens, com %% do teto de %s:'
                  % (len(mostrados), projeto, _numero(teto))]
        for i, (rel, n_linhas, tokens) in enumerate(mostrados, start=1):
            linhas.append('%d. %s · %s tokens · %d%% do teto · %d linhas%s'
                          % (i, rel, _numero(tokens), round(tokens / teto * 100), n_linhas,
                             ' · PASSA DO TETO' if tokens > teto else ''))
        secoes.append('\n'.join(linhas))
    return '\n\n'.join(secoes)


# ── O mapa de I/O ────────────────────────────────────────────────────────────
# A parte «le» é o que só consulta o disco; «grava» é o que o muda. Os tipos são os
# que o Mapa de Operações de disco do programa usa (`MIOM_FAMILIAS`).
_IO_TIPOS_LE = {'read_file', 'read_dir', 'check_file', 'check_dir', 'check_path'}
_IO_TIPOS_GRAVA = {'write_file', 'create_dir', 'delete_file', 'delete_dir', 'delete'}

# O que o regex devolve, traduzido para os tipos acima. `copy`, `move` e `file`
# mudam o disco (ou não se sabe) — ficam em «grava», que é o lado cauteloso.
_TIPO_DO_REGEX = {'read': 'read_file', 'write': 'write_file', 'delete': 'delete_file',
                  'mkdir': 'create_dir', 'copy': 'write_file', 'move': 'write_file',
                  'file': 'write_file'}

_EXTRAS = {}


def _operacoes_do_indice(projeto):
    """`{caminho do arquivo: [operações]}` do Índice de Símbolos, ou `{}`.

    As operações vêm da lista à parte que a rotina escreveu
    (`extra.arquivos[caminho].operacoes_disco`), sem abrir o código. Em cache por
    processo, invalidado pelo mtime do arquivo: o índice é grande.
    """
    caminho = L.pasta_de_dados(projeto, 'Análise', 'Índice de Símbolos.json')
    if not os.path.isfile(caminho):
        return {}
    chave = (projeto, os.path.getmtime(caminho))
    if chave in _EXTRAS:
        return _EXTRAS[chave]
    dados = L.ler_json(caminho, {}) or {}
    arquivos = ((dados.get('extra') or {}).get('arquivos')) or {}
    saida = {}
    for arq, info in arquivos.items():
        if isinstance(info, dict):
            saida[arq] = info.get('operacoes_disco') or []
    _EXTRAS.clear()
    _EXTRAS[chave] = saida
    return saida


def _linha_de_operacao(op):
    alvo = op.get('alvo')
    linha = '  L%s %s: %s' % (op.get('linha'), op.get('tipo'), op.get('chamada'))
    if alvo:
        linha += '  → alvo: %s' % alvo
    return linha


# ── O caminho de reserva, no motor de expressão regular ──────────────────────
# Cópia do caminho de reserva do programa (`analise_io.py::extrair_por_regex`).
PADROES_DE_IO = [
    (re.compile(r'\bopen\s*\('),            'open'),
    (re.compile(r'\bfopen\s*\('),           'open'),
    (re.compile(r'\bos\.remove\s*\('),      'delete'),
    (re.compile(r'\bos\.unlink\s*\('),      'delete'),
    (re.compile(r'\bshutil\.rmtree\s*\('),  'delete'),
    (re.compile(r'\bos\.rmdir\s*\('),       'delete'),
    (re.compile(r'\bos\.makedirs\s*\('),    'mkdir'),
    (re.compile(r'\bos\.mkdir\s*\('),       'mkdir'),
    (re.compile(r'\bshutil\.copy\w*\s*\('), 'copy'),
    (re.compile(r'\bshutil\.move\s*\('),    'move'),
    (re.compile(r'\bos\.rename\s*\('),      'move'),
    (re.compile(r'\bjson\.dump\s*\('),      'write'),
    (re.compile(r'\bjson\.load\s*\('),      'read'),
    (re.compile(r'\.write\s*\('),           'write'),
    (re.compile(r'\.read\s*\('),            'read'),
    (re.compile(r'\bwriteFileSync\s*\('),   'write'),
    (re.compile(r'\breadFileSync\s*\('),    'read'),
    (re.compile(r'\bwriteFile\s*\('),       'write'),
    (re.compile(r'\breadFile\s*\('),        'read'),
    (re.compile(r'\bFile\.\w+\s*\('),       'file'),
]

MODO_DE_ESCRITA = re.compile(r'''['"]\s*[wWaAxX+][^'"]{0,4}['"]''')
LITERAL = re.compile(r'''["']([^"'\n]{1,200})["']''')


def _operacoes_por_regex(caminho):
    operacoes = []
    for numero, linha in enumerate(L.ler_texto(caminho).splitlines(), 1):
        for padrao, tipo in PADROES_DE_IO:
            if not padrao.search(linha):
                continue
            if tipo == 'open':
                tipo = 'write' if MODO_DE_ESCRITA.search(linha) else 'read'
            literal = LITERAL.search(linha)
            operacoes.append({'linha': numero, 'tipo': _TIPO_DO_REGEX.get(tipo, tipo),
                              'chamada': linha.strip()[:L.GREP_CORTE_LINHA],
                              # ⚠️ "aproximado" não é modéstia: aqui o campo é a
                              # primeira coisa entre aspas da linha, então em
                              # `open(f, 'r', encoding='utf-8')` ele sai como `r`.
                              'alvo': ('(aproximado) ' + literal.group(1)) if literal else ''})
            break
    return operacoes


def tool_io(projeto, args, _liberados):
    parte = (args.get('parte') or '').strip().lower()
    if parte not in ('', 'le', 'grava'):
        raise L.ErroDeUso(
            'Erro na chamada de io: a parte "%s" não existe. Partes: le (consulta o '
            'disco), grava (muda o disco).\nExemplo de chamada certa: io(projeto: '
            '"Meu app", arquivo: "Program/Code/backend/modulos/mcp_log.py", '
            'parte: "grava").' % args.get('parte'))
    tipos_da_parte = {'le': _IO_TIPOS_LE, 'grava': _IO_TIPOS_GRAVA}.get(parte)
    alvo = (args.get('arquivo') or '').replace('\\', '/').strip()
    if not alvo:
        return 'Informe o parâmetro "arquivo".'
    escopo = L.Escopo(projeto)

    # 1) O gravado: casa o pedido com os caminhos do índice, por pedaço.
    baixo = alvo.lower()
    arquivos = []
    for arq, ops in _operacoes_do_indice(projeto).items():
        if baixo in arq.replace('\\', '/').lower() and not escopo.removido(arq):
            arquivos.append((escopo.relativo(arq), ops))

    # 2) O índice não tem este arquivo: calcula na hora, como o programa faz.
    if not arquivos:
        caminho = escopo.resolver(alvo)
        if not escopo.dentro(caminho):
            raise escopo.erro_fora_do_escopo(alvo)
        if escopo.removido(caminho):
            raise L.ErroDeUso(
                '"%s" está na lista de removidos do projeto "%s" — o usuário o tirou do '
                'escopo de propósito.' % (alvo, projeto))
        if not os.path.isfile(caminho):
            raise L.ErroDeUso('arquivo não encontrado no projeto "%s": %s' % (projeto, alvo))
        arquivos = [(escopo.relativo(caminho), _operacoes_por_regex(caminho))]

    if not any(ops for _rel, ops in arquivos):
        return L.SemResultado('Nenhuma operação de disco encontrada para "%s" (projeto "%s").'
                              % (alvo, projeto))
    out = []
    for rel, ops in arquivos[:L.MAX_IO_ARQUIVOS]:
        entradas = [e for e in ops if tipos_da_parte is None or e.get('tipo') in tipos_da_parte]
        if not entradas:
            continue
        out.append('%s (%d operações):' % (rel, len(entradas)))
        for e in entradas[:L.MAX_IO_OPERACOES]:
            out.append(_linha_de_operacao(e))
        # O corte nunca é mudo: sem esta linha o modelo recebe as primeiras
        # operações achando que são todas, e conclui sobre o que não leu.
        if len(entradas) > L.MAX_IO_OPERACOES:
            out.append('  ... +%d operações não listadas.' % (len(entradas) - L.MAX_IO_OPERACOES))
    if len(arquivos) > L.MAX_IO_ARQUIVOS:
        out.append('... +%d arquivo(s) não listados.' % (len(arquivos) - L.MAX_IO_ARQUIVOS))
    if not out:
        return L.SemResultado('Nenhuma operação que %s encontrada para "%s".'
                              % ('lê' if parte == 'le' else 'grava', alvo))
    return '\n'.join(out)
