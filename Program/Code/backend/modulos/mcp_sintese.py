"""Os textos que o servidor MCP manda à IA, e os que a tela MCP mostra.

A síntese da inicialização, a lista do `tools/list`, a descrição de cada
ferramenta e a mensagem de «ferramenta desconhecida» saem todas daqui. A tela
chama `para_tela` e recebe o mesmo texto que o servidor manda: as duas nunca
divergem.

Importa só o catálogo (para os grupos) e o `difflib` (para o «o mais próximo»).
"""
import difflib

from modulos.catalogo_mcp import GRUPOS_DAS_FERRAMENTAS_MCP

# A mesma de PROTOCOL_VERSION em server/mapa_do_codigo/servidor.py — mudar nos dois.
PROTOCOLO_MCP = '2024-11-05'

# As frases de «Para achar» e «Para entender» só citam o que está ligado.
_PARA_ACHAR = (
    ('onde_esta', 'onde_esta se sabe o nome'),
    ('busca_semantica', 'busca_semantica se só sabe descrever'),
    ('grep', 'grep para o texto da tela'),
)
_PARA_ENTENDER = (
    ('doc_tecnica', 'Para entender: doc_tecnica'),
    ('relacoes_uso', 'Antes de mudar: relacoes_uso'),
)


def _plural(n, singular, plural):
    return singular if n == 1 else plural


def grupos_ligados(tools):
    """Os grupos com ao menos uma ferramenta ligada, na ordem do catálogo.

    Cada item é `(nome, pergunta, aviso, [ferramentas])`; as ferramentas saem
    na ordem em que chegaram.
    """
    grupos = []
    for nome, pergunta, aviso in GRUPOS_DAS_FERRAMENTAS_MCP:
        do_grupo = [t for t in tools if t['grupo'] == nome]
        if do_grupo:
            grupos.append((nome, pergunta, aviso, do_grupo))
    return grupos


def _regras(tools):
    nomes = {t['name'] for t in tools}
    achar = [texto for ferramenta, texto in _PARA_ACHAR if ferramenta in nomes]
    entender = [texto for ferramenta, texto in _PARA_ENTENDER if ferramenta in nomes]
    linhas = [
        'Regras:',
        '- Caminhos sempre começam em Program/Code/.',
        '- Se um caminho não existir, eu pergunto qual é o certo. Não troco sozinho.',
    ]
    if achar:
        linhas.append('- Para achar: %s.' % '; '.join(achar))
    if entender:
        linhas.append('- %s.' % '. '.join(entender))
    linhas.append('- Para ver a lista de novo, peça tools/list.')
    return linhas


def sintese(tools, protocolo):
    """O texto do `initialize`, no campo `instructions`."""
    grupos = grupos_ligados(tools)
    linhas = [
        'assistente · protocolo %s' % protocolo,
        '',
        'Você tem %d %s, em %d %s. Use nesta ordem:' % (
            len(tools), _plural(len(tools), 'ferramenta', 'ferramentas'),
            len(grupos), _plural(len(grupos), 'grupo', 'grupos')),
        '',
    ]
    for numero, (nome, pergunta, aviso, do_grupo) in enumerate(grupos, 1):
        cabecalho = '%d · %s — %s' % (numero, nome, pergunta)
        if aviso:
            cabecalho += ' (%s)' % aviso
        linhas.append(cabecalho)
        linhas += ['  %s — %s' % (t['name'], t['sintese']) for t in do_grupo]
    linhas += [''] + _regras(tools)
    return '\n'.join(linhas)


def lista_texto(tools):
    """A lista de ferramentas: o que faz, quando usar e quando não usar."""
    blocos = ['Ferramentas ligadas: %d' % len(tools)]
    for t in tools:
        blocos.append('\n'.join([
            t['name'],
            '  o que faz: %s' % t['faz'],
            '  quando usar: %s' % t['usar'],
            '  quando não usar: %s' % t['nao'],
        ]))
    return '\n\n'.join(blocos)


def descricao_para_ia(tool):
    """O `description` que a IA recebe no `tools/list`.

    A descrição original vai inteira; o quando usar e o quando não usar vêm
    depois dela.
    """
    return '%s\n\nQuando usar: %s.\nQuando não usar: %s.' % (
        tool['description'], tool['usar'], tool['nao'])


def erro_ferramenta(nome, ligadas, todas):
    """A resposta a um `tools/call` com nome fora da lista que a IA recebeu.

    Separa a ferramenta que o usuário desligou da que nunca existiu. Nesse
    segundo caso, sugere a ligada mais parecida.
    """
    if any(t['name'] == nome for t in todas):
        return ('Ferramenta %s: ferramenta desligada nas configurações do app. '
                'Ela não está na lista (tools/list). Use outra, ou peça ao usuário para ligá-la.' % nome)
    nomes_ligados = [t['name'] for t in ligadas]
    texto = 'Ferramenta desconhecida: %s.' % nome
    proximo = difflib.get_close_matches(nome, nomes_ligados, 1, 0.5)
    if proximo:
        texto += ' O mais próximo é %s. É esse que você quer?' % proximo[0]
    return texto + ' Ferramentas ligadas: %s.' % ', '.join(nomes_ligados)


def erro_de_chamada(nome, faltam, exemplo):
    """A resposta a uma chamada sem parâmetro obrigatório. A ferramenta não roda."""
    if len(faltam) == 1:
        falta = 'falta o parâmetro %s.' % faltam[0]
    else:
        falta = 'faltam os parâmetros {%s}.' % ', '.join(faltam)
    return 'Erro na chamada de %s: %s\nExemplo de chamada certa: %s.' % (nome, falta, exemplo)


def erro_na_ferramenta(nome, excecao, exemplo):
    """A resposta a uma falha dentro da ferramenta, com o próximo passo junto."""
    return ('Erro na ferramenta %s: %s\n'
            'O erro foi dentro da ferramenta, não na sua chamada. Tente de novo com outros '
            'parâmetros (exemplo: %s); se persistir, avise o usuário.' % (nome, excecao, exemplo))


def para_tela(tools, protocolo):
    """O que a tela MCP mostra, gerado pelas mesmas funções que o servidor usa."""
    return {
        'sintese': sintese(tools, protocolo),
        'lista': lista_texto(tools),
        'grupos': [{'nome': nome, 'pergunta': pergunta, 'aviso': aviso,
                    'ferramentas': [t['name'] for t in do_grupo]}
                   for nome, pergunta, aviso, do_grupo in grupos_ligados(tools)],
    }
