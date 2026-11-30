"""Extração das operações de disco de um arquivo de código — os dois motores.

Quem varre o projeto é `analise.py::scan_file_io`; quem olha DENTRO de um
arquivo e devolve a lista de operações é este módulo. A separação nasceu quando
o motor trocou de regex para tree-sitter: os dois extratores juntos passavam de
80 linhas, e `analise.py` já estava em 471 — dividir virou obrigação da AMF, não
escolha de estilo.

── Por que DOIS motores, e não um ──
`extrair_por_arvore` é o motor principal e roda em toda linguagem com gramática
instalada (ver `EXT_LANG` em `treesitter.py`). `extrair_por_regex` é o caminho de
exceção, e continua existindo por três motivos concretos:

  1. `.rb`, `.php` e `.swift` estão em `CODE_EXTS` (contam como código para o
     Mapa de I/O) e NÃO estão em `EXT_LANG` (não há gramática instalada). Sem o
     regex, esses três perderiam a cobertura que já tinham.
  2. `make_parser` devolve `None` quando falta o binding daquela linguagem na
     máquina. Sem fallback, o arquivo sumiria da tela em vez de aparecer com
     menos precisão.
  3. Arquivo que não parseia (truncado, encoding estranho) ainda dá alguma
     resposta.

── O que o tree-sitter ganha, concretamente ──
O regex olha uma LINHA e pega a primeira coisa entre aspas como se fosse o
caminho. Em `open(fpath, 'r', encoding='utf-8')` isso captura `'r'`. Medido neste
projeto: 174 operações mostravam um modo de abertura ou um encoding no lugar do
caminho. A árvore sintática sabe qual nó é o primeiro argumento, então o valor
sai certo — e quando o argumento é uma variável, sai a expressão, que é verdade,
em vez de um literal aleatório da mesma linha.

⚠️ O que NENHUM dos dois faz: descobrir o caminho REAL no disco. Ele não está no
código — é montado em tempo de execução a partir das pastas que o usuário
configura. Foi medido por quatro métodos diferentes (regex, AST, AST com
resolução de variáveis, tree-sitter): zero de 716 chamadas resolvem para um
caminho literal. Não tente "melhorar o parser" para conseguir: a informação não
está no texto do programa.
"""

import re

from modulos.treesitter import (
    IO_CHAMADAS, IO_INSTANCIACOES, RECEPTOR_QUALQUER, SEM_RECEPTOR,
)
from modulos.analise_io_chamadas import (
    CHAMADAS_DE_ARQUIVO_ABERTO, COPIAS, LINGUAGENS_DE_COMANDO,
    NOS_CHAMADA_DAS_ADAPTADAS, OPERADORES_DE_TESTE, chamada_adaptada, comando,
    teste_de_shell, vias_do_open,
)

# Os padrões do motor antigo. Continuam sendo a verdade para `.rb`/`.php`/
# `.swift` e para quando falta o binding — ver o cabeçalho do módulo.
PATTERNS = [
    # open() genérico — o modo decide entre leitura e escrita, mais abaixo
    (re.compile(r'\bopen\s*\('),          'open'),
    (re.compile(r'\bfopen\s*\('),         'open'),
    (re.compile(r'\.read_text\s*\('),     'read_file'),
    (re.compile(r'\.read_bytes\s*\('),    'read_file'),
    (re.compile(r'\bjson\.load\b'),       'read_file'),
    (re.compile(r'\byaml\.safe_load\b'),  'read_file'),
    (re.compile(r'\bcsv\.reader\b'),      'read_file'),
    (re.compile(r'\.write_text\s*\('),    'write_file'),
    (re.compile(r'\.write_bytes\s*\('),   'write_file'),
    (re.compile(r'\bjson\.dump\b'),       'write_file'),
    (re.compile(r'\byaml\.dump\b'),       'write_file'),
    (re.compile(r'\bshutil\.copy\b'),     'write_file'),
    (re.compile(r'\bshutil\.copy2\b'),    'write_file'),
    (re.compile(r'\bshutil\.move\b'),     'write_file'),
    (re.compile(r'\bos\.listdir\s*\('),   'read_dir'),
    (re.compile(r'\bglob\.glob\s*\('),    'read_dir'),
    (re.compile(r'\bglob\.iglob\s*\('),   'read_dir'),
    (re.compile(r'\.iterdir\s*\('),       'read_dir'),
    (re.compile(r'\bos\.scandir\s*\('),   'read_dir'),
    (re.compile(r'\bos\.makedirs\s*\('),  'create_dir'),
    (re.compile(r'\bos\.mkdir\s*\('),     'create_dir'),
    (re.compile(r'\.mkdir\s*\('),         'create_dir'),
    (re.compile(r'\bos\.remove\s*\('),    'delete_file'),
    (re.compile(r'\bos\.unlink\s*\('),    'delete_file'),
    (re.compile(r'\.unlink\s*\('),        'delete_file'),
    (re.compile(r'\bfs::remove_file\b'),  'delete_file'),
    (re.compile(r'\bshutil\.rmtree\b'),   'delete_dir'),
    (re.compile(r'\bos\.rmdir\s*\('),     'delete_dir'),
    (re.compile(r'\.rmdir\s*\('),         'delete_dir'),
    (re.compile(r'\bfs::remove_dir\b'),   'delete_dir'),
    (re.compile(r'\bos\.path\.isfile\s*\('),  'check_file'),
    (re.compile(r'\.is_file\s*\('),            'check_file'),
    (re.compile(r'\bos\.path\.isdir\s*\('),   'check_dir'),
    (re.compile(r'\.is_dir\s*\('),             'check_dir'),
    (re.compile(r'\bos\.path\.exists\s*\('),  'check_path'),
    (re.compile(r'\bos\.path\.lexists\s*\('), 'check_path'),
    (re.compile(r'\.exists\s*\('),             'check_path'),
    (re.compile(r'\bfs\.readFile\b'),          'read_file'),
    (re.compile(r'\bfs\.readFileSync\b'),      'read_file'),
    (re.compile(r'\bfs\.writeFile\b'),         'write_file'),
    (re.compile(r'\bfs\.writeFileSync\b'),     'write_file'),
    (re.compile(r'\bfs\.appendFile\b'),        'write_file'),
    (re.compile(r'\bfs\.readdir\b'),           'read_dir'),
    (re.compile(r'\bfs\.readdirSync\b'),       'read_dir'),
    (re.compile(r'\bfs\.mkdir\b'),             'create_dir'),
    (re.compile(r'\bfs\.mkdirSync\b'),         'create_dir'),
    (re.compile(r'\bfs\.unlink\b'),            'delete_file'),
    (re.compile(r'\bfs\.rmdir\b'),             'delete_dir'),
    (re.compile(r'\bfs\.rm\b'),                'delete'),
    (re.compile(r'\bfs\.existsSync\b'),        'check_path'),
    (re.compile(r'\bfs\.access\b'),            'check_path'),
    (re.compile(r'\bfs\.stat\b'),              'check_path'),
    (re.compile(r'\bfs\.statSync\b'),          'check_path'),
    (re.compile(r'\bos\.Open\b'),              'read_file'),
    (re.compile(r'\bos\.Create\b'),            'write_file'),
    (re.compile(r'\bos\.ReadDir\b'),           'read_dir'),
    (re.compile(r'\bos\.MkdirAll\b'),          'create_dir'),
    (re.compile(r'\bos\.Remove\b'),            'delete'),
    (re.compile(r'\bos\.RemoveAll\b'),         'delete_dir'),
    (re.compile(r'\bos\.Stat\b'),              'check_path'),
    (re.compile(r'\bFile::open\b'),            'read_file'),
    (re.compile(r'\bFile::create\b'),          'write_file'),
    (re.compile(r'\bfs::create_dir\b'),        'create_dir'),
    (re.compile(r'\bfs::metadata\b'),          'check_path'),
    (re.compile(r'new\s+FileReader'),          'read_file'),
    (re.compile(r'new\s+FileInputStream'),     'read_file'),
    (re.compile(r'new\s+FileWriter'),          'write_file'),
    (re.compile(r'new\s+FileOutputStream'),    'write_file'),
    (re.compile(r'\bFiles\.readAllBytes\b'),   'read_file'),
    (re.compile(r'\bFiles\.readString\b'),     'read_file'),
    (re.compile(r'\bFiles\.write\b'),          'write_file'),
    (re.compile(r'\bFiles\.writeString\b'),    'write_file'),
    (re.compile(r'\bFiles\.createDirectory\b'),  'create_dir'),
    (re.compile(r'\bFiles\.createDirectories\b'),'create_dir'),
    (re.compile(r'\bFiles\.delete\b'),           'delete'),
    (re.compile(r'\bFiles\.exists\b'),           'check_path'),
    (re.compile(r'\bFiles\.isDirectory\b'),      'check_dir'),
    (re.compile(r'\bFiles\.isRegularFile\b'),    'check_file'),
]

# "Este `open()` é de leitura ou de escrita?" — decidido pelo modo, que é o
# segundo argumento: `'w'`, `'a'`, `'x'`, ou qualquer um deles com `+`/`b`.
WRITE_MODE = re.compile(r'''['"]\s*[wWaAxX+][^'"]{0,4}['"]''')
_PATH_LITERAL = re.compile(r'''["']([^"'\n]{1,200})["']''')

# Nós de chamada e de lista de argumentos, por família de gramática. Os nomes
# mudam de linguagem para linguagem; o formato da árvore, não.
_NOS_CHAMADA = {'call', 'call_expression', 'method_invocation', 'invocation_expression'}
_NOS_ARGUMENTOS = {'argument_list', 'arguments'}
_NOS_INSTANCIACAO = {'object_creation_expression', 'new_expression'}


def _texto(no, fonte):
    return fonte[no.start_byte:no.end_byte].decode('utf-8', errors='replace')


def _receptor_e_nome(no, fonte):
    """Separa `os.path.exists` em ('os.path', 'exists').

    O receptor é o que impede contar `el.classList.remove('x')` como deleção de
    arquivo. Um protótipo desta obra, sem esta separação, marcou 227 chamadas de
    `classList.remove` como I/O — todas em cima de manipulação de classe CSS.

    ⚠️ Duas formas de árvore, não uma. Em Python/JS/Go/Rust o nó da chamada tem
    um campo `function` com a expressão inteira (`Files.readString`), e basta
    partir no último separador. Em Java e C# o nó é `method_invocation` /
    `invocation_expression`, que guarda o receptor num campo `object` SEPARADO e
    deixa em `name` só o nome curto. Sem tratar as duas, todo `Files.*` do Java
    passava batido — o receptor saía vazio e nada casava na tabela.
    """
    objeto = no.child_by_field_name('object')
    nome_no = no.child_by_field_name('name')
    if objeto is not None and nome_no is not None:
        return _texto(objeto, fonte).strip(), _texto(nome_no, fonte).strip()

    alvo = no.child_by_field_name('function') or nome_no
    if alvo is None:
        return None, None
    inteiro = _texto(alvo, fonte).strip()
    # Rust usa `::`; o resto usa `.`. Normalizar aqui evita uma tabela por sintaxe.
    separador = '::' if '::' in inteiro and '.' not in inteiro else '.'
    if separador not in inteiro:
        return SEM_RECEPTOR, inteiro
    receptor, _, nome = inteiro.rpartition(separador)
    return receptor.strip(), nome.strip()


def _argumento(no, indice=0):
    """O nó do argumento nº `indice` — pela POSIÇÃO na árvore, não pela 1ª aspas.

    É esta função que acaba com o `'r'` de `open(f, 'r')` aparecendo como se
    fosse um caminho: o modo é o argumento 1, e quem interessa é o 0.

    O índice não é sempre 0 porque nem toda assinatura põe o caminho na frente —
    `json.dump(dados, arquivo)` é o caso que obrigou o parâmetro a existir.
    """
    args = no.child_by_field_name('arguments')
    if args is None:
        for filho in no.children:
            if filho.type in _NOS_ARGUMENTOS:
                args = filho
                break
    if args is None:
        return None
    reais = [f for f in args.named_children if f.type != 'comment']
    if indice < len(reais):
        return reais[indice]
    # Argumento ausente (chamada com menos parâmetros do que a assinatura
    # completa) — melhor não devolver alvo nenhum do que devolver o errado.
    return None


def _e_escrita(no, fonte):
    """Para `open(...)`: o modo de abertura diz se é leitura ou escrita.

    ⚠️ Olha SÓ o argumento do modo — o 2º posicional, ou o `mode=` nomeado —,
    nunca a linha inteira. O motor antigo varria o texto todo com `WRITE_MODE`,
    e como esse padrão aceita qualquer literal curto começando em `w`/`a`/`x`,
    um caminho como `'x.txt'` ou `'a.md'` era lido como modo de escrita:
    `open('x.txt')`, que é leitura, aparecia na tela como escrita de arquivo.
    Com a árvore dá para perguntar pelo argumento certo.
    """
    modo = _argumento(no, 1)
    if modo is not None and modo.type == 'keyword_argument':
        modo = None
    if modo is None:
        # `mode=` nomeado pode vir em qualquer posição.
        args = no.child_by_field_name('arguments')
        if args is None:
            for filho in no.children:
                if filho.type in _NOS_ARGUMENTOS:
                    args = filho
                    break
        if args is None:
            return False
        for filho in args.named_children:
            if filho.type != 'keyword_argument':
                continue
            chave = filho.child_by_field_name('name')
            if chave is not None and _texto(chave, fonte).strip() == 'mode':
                modo = filho.child_by_field_name('value')
                break
    if modo is None:
        return False
    return bool(WRITE_MODE.search(_texto(modo, fonte)))


def _formatar_alvo(texto):
    """Deixa a expressão do alvo em UMA linha, sem as aspas de fora.

    Uma chamada quebrada em cinco linhas traz o argumento com quebras e
    indentação no meio; jogado assim na tela, estoura a coluna e fica ilegível.
    Aqui vira `os.path.join(base, 'x.json')`, em linha única.
    """
    texto = ' '.join(texto.split())
    if len(texto) >= 2 and texto[0] == texto[-1] and texto[0] in '\'"`':
        texto = texto[1:-1]
    return texto[:200]


# O argumento-alvo é um literal de texto SEM interpolação? É o que separa
# «caminho escrito direto» de «caminho montado» (D110).
_LITERAIS_DIRETOS = {
    'string', 'template_string', 'interpreted_string_literal', 'raw_string_literal',
    'string_literal', 'verbatim_string_literal', 'encapsed_string', 'line_string_literal',
    'string_content', 'word', 'raw_string', 'expandable_string_literal',
}
# Qualquer um destes dentro do texto o torna MONTADO, não escrito direto.
_NOS_DE_INTERPOLACAO = {
    'interpolation', 'template_substitution', 'interpolated_string_expression',
    'interpolated_expression', 'variable', 'sub_expression', 'variable_name',
    'simple_expansion', 'expansion', 'command_substitution',
}


def _caminho_direto(arg, nome_da_chamada, receptor):
    """True se o alvo é literal sem interpolação; False se é outra expressão;
    None se é o identificador de um arquivo já aberto (`json.load(f)`)."""
    if arg is None:
        return False
    if (receptor, nome_da_chamada) in CHAMADAS_DE_ARQUIVO_ABERTO and arg.type == 'identifier':
        return None
    if arg.type not in _LITERAIS_DIRETOS:
        return False
    pilha = list(arg.children)
    while pilha:
        no = pilha.pop()
        if no.type in _NOS_DE_INTERPOLACAO:
            return False
        pilha.extend(no.children)
    return True


def _entrada(no, fonte, tipo, arg, chamada, caminho_direto, destino=''):
    linha = no.start_point[0] + 1
    linhas = fonte.split(b'\n')
    texto_linha = ''
    if 0 <= no.start_point[0] < len(linhas):
        texto_linha = linhas[no.start_point[0]].decode('utf-8', errors='replace').strip()
    return {
        'type': tipo,
        'line': linha,
        'call': texto_linha[:120],
        'alvo': _formatar_alvo(_texto(arg, fonte)) if arg is not None else '',
        'chamada': chamada,
        'destino': destino,
        'caminho_direto': caminho_direto,
        'via': [],
        'trecho': texto_linha[:200],
    }


def _chamadas_e_tipos(chamadas):
    """Os dois índices de `IO_CHAMADAS`: com receptor exigido e sobre qualquer objeto."""
    por_receptor, por_nome_livre = {}, {}
    for entrada in chamadas:
        receptor, nome, tipo = entrada[0], entrada[1], entrada[2]
        indice = entrada[3] if len(entrada) > 3 else 0
        if receptor == RECEPTOR_QUALQUER:
            por_nome_livre.setdefault(nome, (tipo, indice))
        else:
            por_receptor[(receptor, nome)] = (tipo, indice)
    return por_receptor, por_nome_livre


def _comando_de_disco(no, fonte, lang, por_receptor):
    """Operações de um nó `command` (PowerShell, Shell): `[(tipo, nó_do_alvo, nome)]`."""
    achado = comando(no, fonte, lang)
    if achado is None:
        return []
    nome, args, opcoes = achado
    if lang == 'Shell' and nome == 'test':
        for opcao in opcoes:
            tipo = OPERADORES_DE_TESTE.get(opcao)
            if tipo:
                return [(tipo, args[0] if args else None, 'test ' + opcao)]
        return []
    entrada = None
    for (rec, n), valor in por_receptor.items():
        if rec == SEM_RECEPTOR and (n.lower() == nome if lang == 'PowerShell' else n == nome):
            entrada, nome = valor, n
            break
    if entrada is None:
        return []
    return [(entrada[0], args[0] if args else None, nome)]


def extrair_por_arvore(fonte, parser, lang, tree=None):
    """Operações de disco de um arquivo, pela árvore sintática.

    `fonte` são os bytes do arquivo; `tree`, se vier, é a árvore que o chamador
    já montou (o Índice do código parseia uma vez e entrega aqui). Devolve lista
    de dicts com `type`, `line`, `call`, `alvo` e — D110 — `chamada` (a função
    chamada), `caminho_direto` (True: o alvo é texto escrito inteiro; False:
    montado; None: é o arquivo já aberto), `destino` (copiar/mover: o 2º
    argumento), `via` (as chamadas que usam o arquivo que um `open` abriu) e
    `trecho`.

    O campo `alvo` é a EXPRESSÃO do argumento, como escrita no código —
    `'config.json'` quando é literal, `caminho` quando é variável,
    `os.path.join(base, 'x.json')` quando é composta. Nunca é inventado um `*`
    nem um caminho "provável": o caminho real não está no código.

    ⚠️ Devolve `None` quando NÃO CONSEGUIU ler (linguagem sem tabela, árvore que
    não montou) e uma lista — possivelmente **vazia** — quando leu. A diferença
    não é cosmética: é ela que diz ao chamador se vale a pena cair no regex.
    Tratar lista vazia como falha faz um arquivo sem I/O nenhum ser reescaneado
    pelo motor antigo, que então inventa operações a partir de `open(` escrito
    dentro de comentário ou docstring. Aconteceu.
    """
    chamadas = IO_CHAMADAS.get(lang) or []
    if not chamadas and lang not in IO_INSTANCIACOES:
        return None

    por_receptor, por_nome_livre = _chamadas_e_tipos(chamadas)
    instanciacoes = IO_INSTANCIACOES.get(lang) or {}
    nos_chamada = NOS_CHAMADA_DAS_ADAPTADAS.get(lang, _NOS_CHAMADA)

    if tree is None:
        try:
            tree = parser.parse(fonte)
        except Exception:
            return None

    com_no = []          # (entrada, nó) — para tirar as consumidas no fim
    vistos = set()
    pilha = [tree.root_node]
    while pilha:
        no = pilha.pop()
        pilha.extend(no.children)

        achados = []   # (tipo, nó do alvo, chamada, destino, receptor)
        if lang in LINGUAGENS_DE_COMANDO and no.type == 'command':
            for tipo, arg, nome in _comando_de_disco(no, fonte, lang, por_receptor):
                achados.append((tipo, arg, nome, '', ''))
        elif lang == 'Shell' and no.type == 'test_command':
            teste = teste_de_shell(no, fonte)
            if teste:
                achados.append((teste[0], teste[1], '[ ]', '', ''))
        elif no.type in nos_chamada:
            if lang in NOS_CHAMADA_DAS_ADAPTADAS:
                dados = chamada_adaptada(no, fonte, lang)
                if dados is None:
                    continue
                receptor, nome, args, _no_receptor = dados
            else:
                receptor, nome = _receptor_e_nome(no, fonte)
                args = None
            if nome is None:
                continue
            achado = por_receptor.get((receptor, nome))
            # Sem receptor exigido só vale para MÉTODO — `p.read_text()`. Uma
            # função solta com o mesmo nome (`read_text(x)`) não é I/O.
            if achado is None and receptor != SEM_RECEPTOR:
                achado = por_nome_livre.get(nome)
            if achado is None:
                continue
            tipo, indice = achado
            if tipo == 'open':
                tipo = 'write_file' if _e_escrita(no, fonte) else 'read_file'
            if args is not None:
                arg = args[indice] if indice < len(args) else None
            else:
                arg = _argumento(no, indice)
            chamada = (receptor + '.' + nome) if receptor else nome
            if (receptor, nome) in COPIAS:
                # Copiar e mover leem a origem E escrevem o destino: duas linhas.
                if args is not None:
                    destino_no = args[1] if len(args) > 1 else None
                else:
                    destino_no = _argumento(no, 1)
                destino = _formatar_alvo(_texto(destino_no, fonte)) if destino_no is not None else ''
                achados.append(('read_file', arg, chamada, destino, receptor))
                achados.append(('write_file', destino_no, chamada, destino, receptor))
            else:
                achados.append((tipo, arg, chamada, '', receptor))
        elif no.type in _NOS_INSTANCIACAO and instanciacoes:
            classe = no.child_by_field_name('type')
            if classe is None:
                continue
            tipo = instanciacoes.get(_texto(classe, fonte).strip())
            if tipo is None:
                continue
            achados.append((tipo, _argumento(no), 'new ' + _texto(classe, fonte).strip(), '', ''))
        else:
            continue

        for tipo, arg, chamada, destino, receptor in achados:
            chave = (no.start_point[0] + 1, tipo)
            # Mesma regra do motor antigo: uma entrada por (linha, tipo). Sem ela,
            # `open(a) if x else open(b)` viraria duas leituras idênticas na tela.
            if chave in vistos:
                continue
            vistos.add(chave)
            direto = _caminho_direto(arg, chamada.rpartition('.')[2], receptor)
            com_no.append((_entrada(no, fonte, tipo, arg, chamada, direto, destino), no))

    # `with open(x) as f:` + `json.load(f)`: a leitura/escrita do arquivo aberto
    # vira `via` da linha do `open` e deixa de ser linha própria (D110).
    consumidos = set()
    if lang == 'Python':
        for entrada, no in com_no:
            if entrada['chamada'] != 'open':
                continue
            vias, usadas = vias_do_open(no, fonte)
            entrada['via'] = vias
            consumidos.update(n.id for n in usadas)
    entradas = [e for e, n in com_no if n.id not in consumidos]
    entradas.sort(key=lambda e: (e['line'], e['type']))
    return entradas


def extrair_por_regex(linhas):
    """O motor antigo, preservado. `linhas` é a lista de linhas de texto.

    Só entra em cena onde não há gramática — ver o cabeçalho do módulo. O campo
    `alvo` aqui continua sendo a primeira coisa entre aspas da linha, com a
    imprecisão que isso tem; é melhor do que devolver nada para as três
    linguagens sem parser.
    """
    entradas = []
    vistos = set()
    for numero, linha in enumerate(linhas, 1):
        limpa = linha.strip()
        if not limpa or limpa.startswith('#') or limpa.startswith('//'):
            continue
        for padrao, tipo in PATTERNS:
            if not padrao.search(linha):
                continue
            if tipo == 'open':
                tipo = 'write_file' if WRITE_MODE.search(linha) else 'read_file'
            chave = (numero, tipo)
            if chave in vistos:
                continue
            vistos.add(chave)
            achado = _PATH_LITERAL.search(linha)
            entradas.append({
                'type': tipo,
                'line': numero,
                'call': linha.strip()[:120],
                'alvo': achado.group(1) if achado else '',
                'chamada': '',
                'destino': '',
                'caminho_direto': None,
                'via': [],
                'trecho': linha.strip()[:200],
            })
            break  # uma entrada por linha
    return entradas
