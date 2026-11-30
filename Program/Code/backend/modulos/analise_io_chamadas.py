"""Como ler uma chamada de disco nas linguagens de forma diferente, e o que liga
um `open` às chamadas que usam o arquivo aberto.

`analise_io.py::extrair_por_arvore` entende o formato comum (campo `function`,
ou `object` + `name`): Python, JavaScript, TypeScript, Go, Rust, Java, C#, C e
C++. Aqui ficam as que têm outra forma de árvore — Ruby, PHP, Lua, Kotlin e
Swift (chamadas) e PowerShell e Shell (comandos, que não são chamadas) — e a
parte do Python que junta `with open(x) as f:` ao `json.load(f)` de baixo.

Os nomes de nó vêm das gramáticas do tree-sitter-language-pack, conferidos com
um trecho de cada linguagem. Nada aqui adivinha: se a forma não é a esperada,
devolve `None` e a chamada não entra.
"""

from modulos.treesitter import SEM_RECEPTOR

# Nós de chamada de cada linguagem com adaptador próprio.
NOS_CHAMADA_DAS_ADAPTADAS = {
    'Ruby': {'call'},
    'PHP': {'function_call_expression', 'member_call_expression'},
    'Lua': {'function_call'},
    'Kotlin': {'call_expression'},
    'Swift': {'call_expression'},
}
LINGUAGENS_DE_COMANDO = ('PowerShell', 'Shell')

# Chamadas que usam um arquivo JÁ ABERTO como argumento: `json.load(f)`.
# (receptor, nome) → o alvo é o argumento (identificador), não um caminho.
CHAMADAS_DE_ARQUIVO_ABERTO = {
    ('json', 'load'), ('json', 'dump'), ('yaml', 'safe_load'), ('yaml', 'dump'),
    ('csv', 'reader'), ('csv', 'writer'),
}

# Operações que copiam: lê a origem E escreve o destino (`destino` = 2º argumento).
COPIAS = {
    ('shutil', 'copy'), ('shutil', 'copy2'), ('shutil', 'move'), ('shutil', 'copytree'),
    ('shutil', 'copyfile'), ('os', 'rename'), ('os', 'replace'),
    ('File', 'Copy'), ('File', 'Move'),
}


def texto(no, fonte):
    return fonte[no.start_byte:no.end_byte].decode('utf-8', errors='replace')


def _sem_embrulho(arg):
    """`argument` (PHP) e `value_argument` (Kotlin, Swift) embrulham o valor."""
    while (arg is not None and arg.named_children and
           (arg.type in ('argument', 'value_argument')
            or (arg.type in ('array_literal_expression', 'unary_expression')
                and len(arg.named_children) == 1))):
        arg = arg.named_children[-1]
    return arg


def _lista_de_argumentos(no_args):
    if no_args is None:
        return []
    return [_sem_embrulho(a) for a in no_args.named_children if a.type != 'comment']


def _filho_de_tipo(no, tipo):
    for filho in no.children:
        if filho.type == tipo:
            return filho
    return None


def _partir(inteiro):
    """`io.open` → ('io', 'open'); `f:read` → ('f', 'read'); sem ponto → SEM_RECEPTOR."""
    for sep in ('.', ':', '->'):
        if sep in inteiro:
            receptor, _, nome = inteiro.rpartition(sep)
            return receptor.strip(), nome.strip()
    return SEM_RECEPTOR, inteiro.strip()


def chamada_adaptada(no, fonte, lang):
    """`(receptor, nome, [argumentos], nó_do_receptor)` de uma chamada das
    linguagens adaptadas, ou `None` se a forma não é a esperada."""
    if lang == 'Ruby':
        metodo = no.child_by_field_name('method')
        if metodo is None:
            return None
        rec = no.child_by_field_name('receiver')
        return (texto(rec, fonte).strip() if rec is not None else SEM_RECEPTOR,
                texto(metodo, fonte).strip(),
                _lista_de_argumentos(no.child_by_field_name('arguments')), rec)
    if lang == 'PHP':
        args = _lista_de_argumentos(no.child_by_field_name('arguments'))
        objeto = no.child_by_field_name('object')
        nome = no.child_by_field_name('name') or no.child_by_field_name('function')
        if nome is None:
            return None
        if objeto is not None:
            return texto(objeto, fonte).strip(), texto(nome, fonte).strip(), args, objeto
        return SEM_RECEPTOR, texto(nome, fonte).strip(), args, None
    if lang == 'Lua':
        nome = no.child_by_field_name('name')
        if nome is None:
            return None
        receptor, metodo = _partir(texto(nome, fonte))
        return receptor, metodo, _lista_de_argumentos(no.child_by_field_name('arguments')), None
    if lang in ('Kotlin', 'Swift'):
        return _kotlin_ou_swift(no, fonte)
    return None


def _kotlin_ou_swift(no, fonte):
    if not no.named_children:
        return None
    primeiro = no.named_children[0]
    sufixo = _filho_de_tipo(no, 'call_suffix')
    args = []
    if sufixo is not None:
        args = _lista_de_argumentos(_filho_de_tipo(sufixo, 'value_arguments'))
    if primeiro.type == 'simple_identifier':
        return SEM_RECEPTOR, texto(primeiro, fonte).strip(), args, None
    if primeiro.type != 'navigation_expression' or not primeiro.named_children:
        return None
    nav_sufixo = _filho_de_tipo(primeiro, 'navigation_suffix')
    if nav_sufixo is None or not nav_sufixo.named_children:
        return None
    nome = texto(nav_sufixo.named_children[-1], fonte).strip()
    receptor_no = primeiro.named_children[0]
    # `File("a").readText()`: o caminho está na chamada do receptor, não nesta.
    if not args and receptor_no.type == 'call_expression':
        interno = _kotlin_ou_swift(receptor_no, fonte)
        if interno is not None and interno[1] in ('File', 'Path', 'FileReader'):
            args = interno[2]
    return texto(receptor_no, fonte).strip(), nome, args, receptor_no


# ── PowerShell e Shell: comandos ─────────────────────────────────────────

_ARGUMENTOS_DE_COMANDO = {'word', 'string', 'raw_string', 'concatenation', 'number',
                          'simple_expansion', 'expansion'}


def comando(no, fonte, lang):
    """`(nome, [argumentos sem opção], [opções])` de um nó `command`, ou `None`.

    A opção é a palavra que começa em `-`; o argumento é o que sobra. O nome do
    PowerShell sai em minúsculas (ele não distingue caixa).
    """
    if lang == 'Shell':
        nome_no = no.child_by_field_name('name') or _filho_de_tipo(no, 'command_name')
        if nome_no is None:
            return None
        args, opcoes = [], []
        for filho in no.named_children:
            if filho is nome_no or filho.type not in _ARGUMENTOS_DE_COMANDO:
                continue
            if filho.type == 'word' and texto(filho, fonte).startswith('-'):
                opcoes.append(texto(filho, fonte))
            else:
                args.append(filho)
        return texto(nome_no, fonte).strip(), args, opcoes
    if lang == 'PowerShell':
        nome_no = _filho_de_tipo(no, 'command_name')
        elementos = _filho_de_tipo(no, 'command_elements')
        if nome_no is None:
            return None
        args, opcoes = [], []
        for filho in (elementos.named_children if elementos is not None else []):
            if filho.type == 'command_argument_sep':
                continue
            if filho.type == 'command_parameter':
                opcoes.append(texto(filho, fonte))
            else:
                args.append(_sem_embrulho(filho))
        return texto(nome_no, fonte).strip().lower(), args, opcoes
    return None


# `[ -f x ]` e `[[ -d x ]]`; e `test -f x`, que é um `command` comum.
OPERADORES_DE_TESTE = {'-f': 'check_file', '-d': 'check_dir', '-e': 'check_path'}


def teste_de_shell(no, fonte):
    """`(tipo, nó_do_alvo)` de um `test_command` do Shell (`[ -f x ]`), ou `None`."""
    unario = _filho_de_tipo(no, 'unary_expression')
    if unario is None or len(unario.named_children) < 2:
        return None
    tipo = OPERADORES_DE_TESTE.get(texto(unario.named_children[0], fonte).strip())
    if tipo is None:
        return None
    return tipo, unario.named_children[-1]


# ── `with open(x) as f:` + `json.load(f)` ─────────────────────────────────

def _chamada_usa_arquivo(chamada, nome_f, fonte):
    """A chamada (Python) usa o arquivo aberto `nome_f`? `json.load(f)`,
    `json.dump(d, f)`, `yaml.*`, `csv.reader(f)`, `f.read()`, `f.write(...)`."""
    func = chamada.child_by_field_name('function')
    if func is None or func.type != 'attribute':
        return False
    objeto = func.child_by_field_name('object')
    attr = func.child_by_field_name('attribute')
    if objeto is None or attr is None:
        return False
    rec, nome = texto(objeto, fonte).strip(), texto(attr, fonte).strip()
    if rec == nome_f and nome in ('read', 'write', 'readlines', 'writelines'):
        return True
    if (rec, nome) not in CHAMADAS_DE_ARQUIVO_ABERTO:
        return False
    args = chamada.child_by_field_name('arguments')
    if args is None:
        return False
    return any(a.type == 'identifier' and texto(a, fonte).strip() == nome_f
               for a in args.named_children)


def _regiao_do_open(chamada_open, fonte):
    """`(nome_f, [nós onde procurar])` do arquivo que este `open(...)` abre, ou
    `None`. Dois formatos: `with open(x) as f:` (o corpo do `with`) e
    `f = open(x)` (as instruções que vêm depois, no mesmo bloco)."""
    pai = chamada_open.parent
    if pai is not None and pai.type == 'as_pattern':
        alvo = _filho_de_tipo(pai, 'as_pattern_target')
        if alvo is not None and alvo.named_children:
            nome_f = texto(alvo.named_children[0], fonte).strip()
            no = pai
            while no is not None and no.type != 'with_statement':
                no = no.parent
            corpo = no.child_by_field_name('body') if no is not None else None
            return (nome_f, [corpo]) if corpo is not None else None
    if pai is not None and pai.type == 'assignment':
        esq = pai.child_by_field_name('left')
        if esq is not None and esq.type == 'identifier':
            instrucao = pai.parent  # expression_statement? em Python o pai é o bloco
            if instrucao is not None and instrucao.type == 'expression_statement':
                bloco_filho = instrucao
            else:
                bloco_filho = pai
            bloco = bloco_filho.parent
            if bloco is None:
                return None
            seguintes = []
            vi = False
            for irmao in bloco.named_children:
                if vi:
                    seguintes.append(irmao)
                if irmao == bloco_filho:
                    vi = True
            return texto(esq, fonte).strip(), seguintes
    return None


def vias_do_open(chamada_open, fonte):
    """As chamadas Python que usam o arquivo aberto por este `open`: devolve
    `([{linha, chamada}], [nós de chamada consumidos])`."""
    achou = _regiao_do_open(chamada_open, fonte)
    if achou is None:
        return [], []
    nome_f, regioes = achou
    vias, consumidos = [], []
    pilha = list(reversed(regioes))
    while pilha:
        no = pilha.pop()
        if no.type == 'call' and no != chamada_open and _chamada_usa_arquivo(no, nome_f, fonte):
            vias.append({'linha': no.start_point[0] + 1,
                         'chamada': ' '.join(texto(no, fonte).split())[:80]})
            consumidos.append(no)
        pilha.extend(reversed(no.children))
    vias.sort(key=lambda v: v['linha'])
    return vias, consumidos
