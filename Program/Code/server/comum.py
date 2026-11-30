"""O que o servidor MCP (Mapa do código) usa.

Só duas coisas atravessam a divisão: o embrulho de erro dos handlers que
chamam método `_ferr_*`/`_trab_*` da `Api`, e a montagem da lista `TOOLS` a
partir do catálogo. Tudo o mais (`_limite`, `_cortar`, os helpers de match de
arquivo) é específico do lado Mapa do código — ver `mapa_do_codigo/ferramentas.py`.
"""


class SemResultado(str):
    """A chamada funcionou e voltou vazia: não achou, não existe. Não é erro."""


class ErroDeUso(str):
    """A chamada falhou por causa de como foi feita: escopo, parâmetro, seção."""


# Frases que, numa mensagem de `ValueError`, dizem que a chamada estava errada.
# O resto ("não encontrado", "não existe"…) é sem resultado.
FRASES_DE_ERRO = ('fora do escopo', 'lista de removidos', 'removidos deste projeto',
                  'parâmetro', 'seção', 'obrigatóri', 'inválid')


def classificar_mensagem(texto):
    """Diz se a frase de um `ValueError` é erro de uso ou sem resultado.

    Os `_ferr_*` são compartilhados com os subagentes do LM Studio, que não podem
    mudar de texto. Por isso a classe é decidida aqui, do lado do servidor.
    """
    minusculas = texto.lower()
    if any(frase in minusculas for frase in FRASES_DE_ERRO):
        return ErroDeUso(texto)
    return SemResultado(texto)


def erro_util(fn):
    """Roda `fn()` e devolve a frase do `ValueError` em vez de deixá-la escapar.

    As mensagens dos `_ferr_*`/`_trab_*` são escritas para o modelo saber o que
    fazer a seguir — "não é que o caminho não exista, ele não faz parte do que
    o usuário marcou como projeto". Deixá-las virar `Erro na ferramenta X: …`
    no `servidor.py` troca uma instrução por um rótulo.
    """
    try:
        return fn()
    except ValueError as e:
        return classificar_mensagem(str(e))


def montar_tools(catalogo, namespace):
    """Monta a lista `TOOLS` a partir de um catálogo já filtrado para um servidor.

    `catalogo` é a fatia de `CATALOGO_MCP` deste servidor (filtrada pelo campo
    `servidor`). `namespace` é o `globals()` do módulo `ferramentas.py` que tem
    os handlers `tool_*`. Uma entrada cujo `fn_name` não exista aí estoura NA
    IMPORTAÇÃO, com o nome da ferramenta na mensagem — e não depois, na
    primeira chamada, com um `KeyError` mudo.
    """
    tools = []
    for f in catalogo:
        fn = namespace.get(f['fn_name'])
        if fn is None:
            raise RuntimeError(
                'A ferramenta "%s" está no catálogo (catalogo_mcp.py) mas o handler '
                '"%s" não existe.' % (f['name'], f['fn_name']))
        tools.append({'name': f['name'], 'fn': fn,
                      'description': f['description'], 'schema': f['schema'],
                      'layer': f['layer'], 'fonte': f['fonte'],
                      'retorna': f['retorna'], 'usar': f['usar'],
                      'base': f['base'], 'nao': f['nao'],
                      'comando': f['comando'], 'grupo': f['grupo'], 'faz': f['faz'],
                      'sintese': f['sintese'], 'exemplo': f['exemplo']})
    return tools
