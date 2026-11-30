"""O catálogo do MCP na língua da tela.

`catalogo_mcp_textos.py` é o que o servidor manda ao assistente externo, e fica
em português: é a fonte da síntese, do `tools/list` e das mensagens de erro, e o
briefing da tradução deixou essas respostas de fora. A TELA, porém, é traduzida
inteira (discussão «Melhorias gerais do programa», D32). Este módulo é a ponte:
devolve os mesmos campos com o texto de `Idiomas/Textos/<língua>.json`.

Chaves (todas no `pt-BR.json`):

    mcp.catalogo.<ferramenta>.<campo>     faz, base, retorna, usar, nao
    mcp.catalogo.grupo.<id>               o nome do grupo (Achar, Entender…)
    mcp.catalogo.grupo.<id>.pergunta      a pergunta do grupo
    mcp.catalogo.grupo.<id>.aviso         o aviso do grupo (só Mapear tem)
    mcp.catalogo.familia.<id>             o nome da família (det, hib…)
    mcp.catalogo.familia.<id>.descricao   a legenda da família
    mcp.catalogo.parte.<chave>            a parte que a ferramenta lê (filtro do log)

⚠️ O NOME DO GRUPO CONTINUA SENDO O IDENTIFICADOR. `Achar`, `Entender`… são
comparados no filtro do log e no campo `grupo` de cada ferramenta; a tela recebe
o rótulo ao lado, em `rotulo`/`grupo_rotulo`, e nunca no lugar.

Chave que falta volta o texto em português do catálogo: um campo novo no
catálogo aparece na tela, em português, até alguém traduzir.
"""

import unicodedata

from .catalogo_mcp import (CATALOGO_MCP, DESCRICAO_DAS_FAMILIAS_MCP,
                           FAMILIAS_DAS_FERRAMENTAS_MCP, GRUPOS_DAS_FERRAMENTAS_MCP)
from .idioma import textos_da_tela

CAMPOS_TRADUZIDOS = ('faz', 'base', 'retorna', 'usar', 'nao')


def id_do_grupo(nome):
    """`Relações` → `relacoes`: o pedaço da chave, sem acento e em minúsculas."""
    sem_acento = unicodedata.normalize('NFKD', nome or '').encode('ascii', 'ignore').decode()
    return sem_acento.lower().replace(' ', '_')


def _t(textos, chave, original):
    valor = textos.get(chave)
    return valor if isinstance(valor, str) and valor else original


def ferramentas_para_tela(ferramentas):
    """As ferramentas com `base`/`retorna`/`usar`/`nao` traduzidos e o `grupo_rotulo`."""
    textos = textos_da_tela()
    saida = []
    for f in ferramentas:
        nova = dict(f)
        for campo in CAMPOS_TRADUZIDOS:
            if campo in nova:
                nova[campo] = _t(textos, 'mcp.catalogo.%s.%s' % (f.get('name'), campo), nova[campo])
        nova['grupo_rotulo'] = rotulo_do_grupo(f.get('grupo'), textos)
        saida.append(nova)
    return saida


def rotulo_do_grupo(nome, textos=None):
    textos = textos if textos is not None else textos_da_tela()
    return _t(textos, 'mcp.catalogo.grupo.%s' % id_do_grupo(nome), nome or '')


def grupos_para_tela():
    """`[[nome, pergunta, rotulo, aviso], …]` — o nome é o identificador; o resto, texto da tela."""
    textos = textos_da_tela()
    saida = []
    for nome, pergunta, aviso in GRUPOS_DAS_FERRAMENTAS_MCP:
        base = 'mcp.catalogo.grupo.%s' % id_do_grupo(nome)
        saida.append([nome, _t(textos, base + '.pergunta', pergunta),
                      _t(textos, base, nome),
                      _t(textos, base + '.aviso', aviso) if aviso else ''])
    return saida


def grupo_da_sintese_para_tela(grupo):
    """Um grupo de `mcp_sintese.para_tela` com `rotulo`, `pergunta` e `aviso` na língua da tela."""
    textos = textos_da_tela()
    base = 'mcp.catalogo.grupo.%s' % id_do_grupo(grupo.get('nome'))
    novo = dict(grupo)
    novo['rotulo'] = _t(textos, base, grupo.get('nome', ''))
    novo['pergunta'] = _t(textos, base + '.pergunta', grupo.get('pergunta', ''))
    if grupo.get('aviso'):
        novo['aviso'] = _t(textos, base + '.aviso', grupo['aviso'])
    return novo


def familias_para_tela():
    """`({id: nome}, {id: descrição})` na língua da tela."""
    textos = textos_da_tela()
    nomes = {k: _t(textos, 'mcp.catalogo.familia.%s' % k, v)
             for k, v in FAMILIAS_DAS_FERRAMENTAS_MCP.items()}
    descricoes = {k: _t(textos, 'mcp.catalogo.familia.%s.descricao' % k, v)
                  for k, v in DESCRICAO_DAS_FAMILIAS_MCP.items()}
    return nomes, descricoes


def partes_para_tela(funcoes):
    """`{ferramenta: [[chave, rótulo], …]}` com o rótulo da parte na língua da tela."""
    textos = textos_da_tela()
    return {ferr: [[chave, _t(textos, 'mcp.catalogo.parte.%s' % chave, rotulo)]
                   for chave, rotulo in partes]
            for ferr, partes in funcoes.items()}


def chaves_em_portugues(funcoes):
    """`{chave: texto}` de todas as chaves deste módulo, com o texto do catálogo — para o `pt-BR.json`."""
    saida = {}
    for f in CATALOGO_MCP:
        for campo in CAMPOS_TRADUZIDOS:
            if f.get(campo):
                saida['mcp.catalogo.%s.%s' % (f['name'], campo)] = f[campo]
    for nome, pergunta, aviso in GRUPOS_DAS_FERRAMENTAS_MCP:
        base = 'mcp.catalogo.grupo.%s' % id_do_grupo(nome)
        saida[base] = nome
        saida[base + '.pergunta'] = pergunta
        if aviso:
            saida[base + '.aviso'] = aviso
    for k, v in FAMILIAS_DAS_FERRAMENTAS_MCP.items():
        saida['mcp.catalogo.familia.%s' % k] = v
    for k, v in DESCRICAO_DAS_FAMILIAS_MCP.items():
        saida['mcp.catalogo.familia.%s.descricao' % k] = v
    for partes in funcoes.values():
        for chave, rotulo in partes:
            saida.setdefault('mcp.catalogo.parte.%s' % chave, rotulo)
    return saida
