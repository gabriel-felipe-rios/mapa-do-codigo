"""As tabelas por linguagem da lista à parte do Índice do código (`extra`).

Os nomes de nó vêm das gramáticas do tree-sitter-language-pack. Só entra o que a
sintaxe da própria linguagem garante (D73): cada tabela abaixo foi conferida com
um arquivo de teste de cada linguagem, e quem usa (`indice_codigo_extra.py`,
`indice_codigo_html.py`) só lê — nada aqui decide nada.

Linguagem que não está numa tabela não tem aquela parte da lista: o arquivo sai
com a lista vazia, nunca com palpite.
"""

import re

LINGUAGENS_COM_EXTRA = ('Python', 'JavaScript', 'TypeScript', 'Go', 'Rust', 'Java',
                        'C#', 'C', 'C++', 'HTML')

# ── Variáveis e constantes ───────────────────────────────────────────────
# Python não tem palavra `const`: constante é o nome em MAIÚSCULAS atribuído no
# nível do arquivo — convenção, e é a única que a linguagem permite (D29, D131).
CONSTANTE_PYTHON = re.compile(r'^[A-Z][A-Z0-9_]*$')

# O nó que declara UMA variável, nas linguagens em que há um nó por nome.
NO_DECLARADOR = {'JavaScript': 'variable_declarator', 'TypeScript': 'variable_declarator',
                 'Java': 'variable_declarator', 'C#': 'variable_declarator'}

# Quem é do lado esquerdo de um `=` (e `+=` etc.): o nó e o campo do alvo.
NOS_ATRIBUICAO = {
    'Python': {'assignment', 'augmented_assignment'},
    'JavaScript': {'assignment_expression', 'augmented_assignment_expression'},
    'TypeScript': {'assignment_expression', 'augmented_assignment_expression'},
    'Go': {'assignment_statement'},
    'Rust': {'assignment_expression', 'compound_assignment_expr'},
    'Java': {'assignment_expression'},
    'C#': {'assignment_expression'},
    'C': {'assignment_expression'},
    'C++': {'assignment_expression'},
}

# A lista de parâmetros de uma função: dentro dela o nome é parâmetro, não uso.
NOS_PARAMETROS = {'parameters', 'parameter_list', 'formal_parameters', 'lambda_parameters'}

# Nós onde um nome é só o nome de um pacote/módulo: não são leitura de variável.
NOS_SEM_LEITURA = {'import_statement', 'import_from_statement', 'import_declaration',
                   'using_directive', 'use_declaration', 'preproc_include',
                   'future_import_statement'}

NO_RETORNO = {'Python': 'return_statement', 'JavaScript': 'return_statement',
              'TypeScript': 'return_statement', 'Java': 'return_statement',
              'C#': 'return_statement', 'C': 'return_statement', 'C++': 'return_statement',
              'Go': 'return_statement', 'Rust': 'return_expression'}

# ── Classes e classe-pai ─────────────────────────────────────────────────
# `class Carro(Veiculo)`: Veiculo é a pai. Go, Rust e C não herdam por nome.
NOS_CLASSE = {'Python': 'class_definition', 'JavaScript': 'class_declaration',
              'TypeScript': 'class_declaration', 'Java': 'class_declaration',
              'C#': 'class_declaration', 'C++': 'class_specifier',
              'Rust': 'struct_item', 'C': 'struct_specifier'}
# (nó que guarda os pais, tipos de nó que são o nome do pai)
PAIS_DA_CLASSE = {
    'Python': [('argument_list', ('identifier', 'attribute'))],
    'JavaScript': [('class_heritage', ('identifier', 'member_expression'))],
    'TypeScript': [('class_heritage', ('identifier', 'member_expression', 'type_identifier'))],
    'Java': [('superclass', ('type_identifier',)), ('super_interfaces', ('type_identifier',))],
    'C#': [('base_list', ('identifier',))],
    'C++': [('base_class_clause', ('type_identifier',))],
}

# ── Chamadas e campos de objeto ──────────────────────────────────────────
NOS_CHAMADA = {'Python': 'call', 'JavaScript': 'call_expression', 'TypeScript': 'call_expression',
               'Go': 'call_expression', 'Rust': 'call_expression', 'C': 'call_expression',
               'C++': 'call_expression', 'Java': 'method_invocation',
               'C#': 'invocation_expression'}
# A chamada é «escrita direto» só se o texto da função for nomes ligados por
# ponto (ou `::`, do Rust). `a[i]()`, `f()()`, `a?.b()` e `"x".y()` são montadas.
CHAMADA_DIRETA = re.compile(r'^[A-Za-z_$][\w$]*((\.|::)[A-Za-z_$][\w$]*)*$')

# (nó, campo do objeto, campo do nome)
NOS_CAMPO = {'Python': ('attribute', 'object', 'attribute'),
             'JavaScript': ('member_expression', 'object', 'property'),
             'TypeScript': ('member_expression', 'object', 'property'),
             'Java': ('field_access', 'object', 'field'),
             'C#': ('member_access_expression', 'expression', 'name'),
             'Go': ('selector_expression', 'operand', 'field'),
             'Rust': ('field_expression', 'value', 'field'),
             'C': ('field_expression', 'argument', 'field'),
             'C++': ('field_expression', 'argument', 'field')}
NOMES_DE_CAMPO = {'identifier', 'property_identifier', 'field_identifier'}

# ── Textos e eventos (os achados: `indice_codigo_achados.py`) ──────────────────────────────────────────
NOS_TEXTO = {'Python': ('string',), 'JavaScript': ('string', 'template_string'),
             'TypeScript': ('string', 'template_string'),
             'Go': ('interpreted_string_literal', 'raw_string_literal'),
             'Rust': ('string_literal', 'raw_string_literal'), 'Java': ('string_literal',),
             'C#': ('string_literal', 'verbatim_string_literal'),
             'C': ('string_literal',), 'C++': ('string_literal',)}
NOS_DE_INTERPOLACAO = {'interpolation', 'template_substitution'}

# O que a pessoa faz com a tela, em português; o resto fica com o nome do evento.
EVENTO_EM_PORTUGUES = {
    'click': 'clique', 'change': 'mudar', 'submit': 'enviar', 'input': 'digitar',
    'keydown': 'tecla pressionada', 'keyup': 'tecla solta', 'focus': 'entrar no campo',
    'blur': 'sair do campo', 'load': 'carregar', 'dblclick': 'duplo clique',
}
ATRIBUTO_DE_EVENTO = re.compile(r'^on([a-z]+)$')
# Função anônima escrita no lugar do nome, em `addEventListener('x', function(){})`.
NOS_FUNCAO_ANONIMA = {'arrow_function', 'function_expression', 'function', 'generator_function'}

TIPOS_DE_SCRIPT_JS = ('', 'text/javascript', 'application/javascript', 'module')
LIMITE_DO_TRECHO = 200
