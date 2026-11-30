"""Onde cada coisa do usuário é salva — o ponto ÚNICO que decide isso.

A regra que organiza esta pasta inteira: **cada arquivo mora sob a aba que o
escreve**, com o nome que essa aba tem na tela. Abrir
`Files/projects/{Projeto}/Automação/Rotinas/` e saber que aquilo é a aba
Automação › as rotinas não exige traduzir nada.

Antes daqui existir, 75 montagens de caminho espalhadas por 30 arquivos
repetiam as strings na mão (`os.path.join(PROJECTS_DIR, project_name,
'agentes', 'espelho')` e parentes). Trocar um nome era trocar em 40 lugares e
esquecer um. Agora é trocar uma linha.

⚠️ NOME DE PASTA ≠ ID DE AGENTE. O id (`resumo-pastas`, `doc-tecnica`,
`grafo-imports`…) viaja como parâmetro entre a tela, o backend e o servidor
MCP, e não muda nunca. Quem muda é só o nome da pasta, e a tradução acontece
aqui — em `PASTAS_DAS_ROTINAS` — e em lugar nenhum mais.

⚠️ INVARIANTE: nenhum arquivo de controle mora DENTRO de uma pasta de rotina
sem o prefixo `_`, e ele mora sempre na RAIZ dela. É por isso que
`Configuração.json` e `Pendências.json` ficam na raiz de `Rotinas/`, em vez de
dentro das pastas das rotinas.
`arquivos_rotinas.py::_is_agent_content_file` lista todo `.json`/`.md` da
pasta de uma rotina como conteúdo do agente, menos o que começa com `_` na
raiz — um arquivo de controle solto lá dentro apareceria na tela como se
fosse artefato gerado. Mais fundo, o `_` não esconde nada (D33):
`__init__.py.md` é a Documentação Técnica de um `__init__.py`.

⚠️ CAMINHO LONGO NO WINDOWS. A Documentação Técnica espelha a
árvore de código inteira do usuário dentro da pasta dela, então é o pior
caso de comprimento. Na medição feita em 2026-08-20, o pior caminho tinha 242
caracteres com os nomes antigos e passa a ter ~252 com estes, contra o
MAX_PATH de 260. A margem é de 8 caracteres, e quem segura acima disso é o
`LongPathsEnabled` do registro do Windows mais o manifesto `longPathAware` do
Python 3.6+. Se um dia entrar no workspace um código com pastas bem mais
fundas, é aqui que se resolve — encurtando um nome de pasta, não espalhando
gambiarra pelos consumidores.
"""

import json
import os

# A raiz de todos os dados de projeto. Mora aqui, e não em `constantes.py`,
# porque tudo neste módulo é derivado dela — e `constantes.py` reexporta o
# módulo inteiro, então quem faz `from .constantes import *` continua
# recebendo `PROJECTS_DIR` exatamente como antes.
PROJECTS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'Files', 'projects')
)

# ── Nomes de pasta: identificador sem acento, VALOR igual ao rótulo da tela ──
# A convenção de nomenclatura do projeto proíbe acento em identificador de
# código, mas o valor é texto de interface — e aí acento é obrigatório.
PASTA_PROJETO    = 'Projeto'
PASTA_AUTOMACAO  = 'Automação'
PASTA_ANALISE    = 'Análise'

PASTA_ROTINAS  = 'Rotinas'

ARQUIVO_WORKSPACE          = 'Workspace.json'
ARQUIVO_INDICE_DE_SIMBOLOS = 'Índice de Símbolos.json'
ARQUIVO_ACIONAMENTOS       = 'Acionamentos.json'
ARQUIVO_CONFIGURACAO_DAS_ROTINAS = 'Configuração.json'
ARQUIVO_PENDENCIAS_DAS_ROTINAS   = 'Pendências.json'
ARQUIVO_HISTORICO_DAS_ROTINAS    = 'Histórico.jsonl'
ARQUIVO_COBERTURA_DAS_ROTINAS    = 'Cobertura.json'

# ── O ÚNICO ponto de tradução id da rotina → nome da pasta ───────────────────
# São 16 chaves para 15 pastas: a Documentação Técnica tem DOIS ids em uso no
# código — `doc-tecnica` (nos acionamentos e na configuração de rotinas) e
# `documentacao-tecnica` (na aba Documentação, no embedding, na sincronia e no
# servidor MCP). Nenhum dos dois pode ser renomeado, porque o id é gravado em
# disco e trafega entre processos. Os dois apontam para a mesma pasta.
#
# `set(PASTAS_DAS_ROTINAS.values())` dá 15 — é o que o
# "Limpar dados gerados" usa para saber o que apagar. É por isso que o
# `mudanças.json` do Detector mora DENTRO da pasta dele: o botão o leva junto,
# sem regra especial.
PASTAS_DAS_ROTINAS = {
    'detector':             'Detector',
    'doc-tecnica':          'Documentação Técnica',
    'documentacao-tecnica': 'Documentação Técnica',
    'resumo-pastas':        'Resumo de Pastas',
    'glossario':            'Glossário',
    'indice-navegacao':     'Índice de Navegação',
    'identificadores':      'Índice de Identificadores',
    'grafo-imports':        'Grafo de Imports',
    'bibliotecas':          'Bibliotecas',
    'comentarios':          'Comentários',
    'pipeline':             'Pipeline',
    'hashes':               'Hashes',
    'embedding':            'Embedding Semântico',
    'sincronia':            'Sincronia',
    'indice-codigo':       'Índice de Símbolos',
}

# Os catorze ids canônicos, um por pasta — o mapa acima tem quinze chaves
# porque carrega o apelido `documentacao-tecnica`. Quem precisa percorrer "as
# rotinas", e não "os ids aceitos", itera por aqui: a aba Automação escreve um
# estado por id no `Acionamentos.json`, e percorrer o mapa gravaria a
# Documentação Técnica duas vezes, com dois nomes.
#
# A ordem é a de dependência do ciclo, e não é decorativa: o **Detector**
# primeiro, porque é ele que vê o que mudou e decide quem isso merece; o Hashes
# logo atrás, porque a Documentação Técnica o consulta para pular
# arquivo que não mudou.
#
# ⚠️ Detector, Hashes e Sincronia são **a base**: as três rodam sempre que
# qualquer outra estiver ligada e NUNCA ganham chave ligada em
# `Acionamentos.json` (ver `_AC_LIGAR_FORA`, em `acionamentos_config.py`).
# Estarem aqui é o que lhes dá pasta de saída e `_resumo.json` — não um
# interruptor.
IDS_DAS_ROTINAS = (
    'detector', 'hashes', 'indice-codigo', 'identificadores', 'grafo-imports',
    'doc-tecnica', 'resumo-pastas', 'indice-navegacao', 'glossario', 'pipeline',
    'embedding', 'bibliotecas', 'comentarios', 'sincronia',
)

# ── Os arquivos do Detector ──────────────────────────────────────────────────
# O `mudanças.json` é o único arquivo de rotina que SOBREVIVE ao programa
# fechar sendo lido por outra rotina depois — é o que conserta o "ele nasce
# cego". Mora dentro da pasta da rotina, e não solto ao lado do
# `Pendências.json`, para o botão "Limpar dados gerados" o levar junto.
#
# ⚠️ Ele NÃO viola a invariante do topo deste arquivo (nada sem `_` dentro da
# pasta de uma rotina): `arquivos.py::_is_agent_content_file` lista `.json`/`.md`
# sem `_` como conteúdo do agente, e é exatamente isso que o `mudanças.json` é —
# a saída da rotina Detector, que a aba mostra.
ARQUIVO_DE_MUDANCAS_DO_DETECTOR = 'mudanças.json'


# ── O que muda com a língua: `Program/Idiomas/` ─────────────────────────────
# Tudo que muda com a língua mora em `Program/Idiomas/` (discussão «Melhorias gerais
# do programa», D54, D57): `Textos/` (a tela) e `Esquemas e prompts/` (o que vai ao modelo),
# uma pasta por língua. Falta o arquivo na língua escolhida → vale o de `pt-BR`.
#
# ⚠️ EXCEÇÃO DE ARQUITETURA REGISTRADA. Os nomes dentro de `Program/` são em
# inglês; esta pasta é em português, com maiúscula e espaço, porque quem mexe nos
# textos e nos prompts tem de achar rápido (`Saída das skills/Arquitetura
# modular/Exceções.md`). A árvore:
#
#     Idiomas/
#       Textos/
#         pt-BR.json, en.json …     ← o que aparece na tela, um arquivo por língua
#         pt-BR/Como adicionar/     ← textos longos (<Categoria>.md)
#       Esquemas e prompts/
#         pt-BR/Rotinas/            ← prompts (.txt) e esquemas (.json) das rotinas
#         pt-BR/Como adicionar/     ← categoria.json e prompts de cada categoria
IDIOMAS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..', 'Idiomas')
)
LINGUA_PADRAO = 'pt-BR'
ARQUIVO_DO_IDIOMA = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..', 'Internal', 'config', 'idioma.json')
)

PASTA_COMO_ADICIONAR = 'Como adicionar'


def lingua_escolhida():
    """O código da língua de `Internal/config/idioma.json` (`{"idioma": "en"}`), ou `pt-BR`.

    Nunca levanta: arquivo ausente, corrompido ou sem a chave vale `pt-BR`.
    """
    try:
        with open(ARQUIVO_DO_IDIOMA, 'r', encoding='utf-8') as f:
            dado = json.load(f)
        lingua = dado.get('idioma') if isinstance(dado, dict) else None
        if isinstance(lingua, str) and lingua and '/' not in lingua and '\\' not in lingua and '..' not in lingua:
            return lingua
    except (OSError, ValueError):
        pass
    return LINGUA_PADRAO


def _na_lingua(pasta, *partes):
    """`Idiomas/<pasta>/<língua>/<partes>`, ou o de `pt-BR` se não existir na língua."""
    caminho = os.path.join(IDIOMAS_DIR, pasta, lingua_escolhida(), *partes)
    return caminho if os.path.exists(caminho) else os.path.join(IDIOMAS_DIR, pasta, LINGUA_PADRAO, *partes)


class RotinaDesconhecida(ValueError):
    """Id de rotina que não existe em `PASTAS_DAS_ROTINAS`.

    Levantada de propósito, e nunca engolida aqui. Um id inventado tem duas
    origens possíveis: erro de digitação numa chamada interna — e aí tem que
    estourar no console na hora — ou string arbitrária vinda da tela, e aí
    quem recebe (as fronteiras pywebview em `arquivos.py` e `documentacao.py`)
    converte em `{'success': False, 'error': ...}` para não derrubar a ponte.

    O que NÃO se faz é cair de volta num nome padrão: era assim que uma busca
    numa fonte não reconhecida devolvia o resultado do Espelho (retirado em
    2026-09) sem avisar.
    """



# ── Raiz do projeto ──────────────────────────────────────────────────────────

def obter_pasta_de_dados(project_name, *partes):
    """`Files/projects/{Projeto}/...` — a base de todo o resto."""
    return os.path.join(PROJECTS_DIR, project_name, *partes)


# ── Aba Projeto ──────────────────────────────────────────────────────────────

def obter_arquivo_de_workspace(project_name):
    return obter_pasta_de_dados(project_name, PASTA_PROJETO, ARQUIVO_WORKSPACE)


# ── Aba Análise ──────────────────────────────────────────────────────────────

def obter_arquivo_de_indice_de_simbolos(project_name):
    return obter_pasta_de_dados(project_name, PASTA_ANALISE, ARQUIVO_INDICE_DE_SIMBOLOS)


# O mapa Pipeline (Mapas) NÃO tem pasta, e isso é de propósito: ele só LÊ o
# `pipeline.md` e o `_niveis.json` que a rotina Pipeline grava em Automação ›
# Rotinas («aqui se gera, lá desenha»). Se alguém for criar uma pasta para
# ele, o que está faltando é entender que ele não gera artefato nenhum.


# ── Aba Automação ────────────────────────────────────────────────────────────

def obter_pasta_de_automacao(project_name):
    return obter_pasta_de_dados(project_name, PASTA_AUTOMACAO)


def obter_arquivo_de_acionamentos(project_name):
    return os.path.join(obter_pasta_de_automacao(project_name), ARQUIVO_ACIONAMENTOS)


def obter_pasta_das_rotinas(project_name):
    """A pasta-mãe das rotinas. Não é a saída de nenhuma delas."""
    return os.path.join(obter_pasta_de_automacao(project_name), PASTA_ROTINAS)


def obter_arquivo_de_configuracao_das_rotinas(project_name):
    return os.path.join(obter_pasta_das_rotinas(project_name),
                        ARQUIVO_CONFIGURACAO_DAS_ROTINAS)


def obter_arquivo_de_pendencias_das_rotinas(project_name):
    return os.path.join(obter_pasta_das_rotinas(project_name),
                        ARQUIVO_PENDENCIAS_DAS_ROTINAS)


def obter_arquivo_de_historico_das_rotinas(project_name):
    """`Automação/Rotinas/Histórico.jsonl` — o que aconteceu, na ordem.

    ⚠️ **FORA das dezesseis pastas de rotina, de propósito.** "Limpar dados
    gerados" apaga `set(PASTAS_DAS_ROTINAS.values())`, e o histórico é
    justamente o que se quer ter em mãos DEPOIS de limpar e regerar: ele é o
    registro de que a limpeza aconteceu, não uma saída de rotina. Fica ao lado
    do `Pendências.json`, que é irmão dele em prazo — aquele guarda o que ficou
    faltando do último ciclo, este guarda o que aconteceu nos últimos.

    `.jsonl` e não `.json`: o arquivo é escrito por acréscimo, de várias threads,
    enquanto as rotinas rodam. Reler e reescrever um array inteiro a cada arquivo
    processado perderia linha na primeira corrida entre duas threads da
    Doc. Técnica.
    """
    return os.path.join(obter_pasta_das_rotinas(project_name),
                        ARQUIVO_HISTORICO_DAS_ROTINAS)


def obter_arquivo_de_cobertura_das_rotinas(project_name):
    """`Automação/Rotinas/Cobertura.json` — os seis medidores do Painel da Automação.

    ⚠️ FORA das pastas de rotina, como o `Histórico.jsonl`: é de TODAS elas, e
    não saída de uma. "Limpar dados gerados" não o apaga — REGRAVA, no fim da
    limpeza, para o Painel mostrar o que sobrou. Quem grava é
    `CoberturaMixin.gravar_cobertura_agentes`; quem lê, o Painel, por
    `ler_cobertura_agentes`.
    """
    return os.path.join(obter_pasta_das_rotinas(project_name),
                        ARQUIVO_COBERTURA_DAS_ROTINAS)


def obter_arquivo_de_mudancas(project_name):
    """`Automação/Rotinas/Detector/mudanças.json` — a saída do Detector."""
    return obter_pasta_da_rotina(project_name, 'detector',
                                 ARQUIVO_DE_MUDANCAS_DO_DETECTOR)


def obter_pasta_da_rotina(project_name, id_rotina, *partes):
    """A pasta de saída de UMA rotina, pelo id dela.

    Levanta `RotinaDesconhecida` para id que não está no mapa — ver a
    docstring da exceção para saber quem trata e quem deixa estourar.

    Efeito colateral bem-vindo: como o id passa pelo mapa em vez de ser
    concatenado cru no caminho, uma string arbitrária vinda da tela não
    produz caminho nenhum. A contenção contra `..` deixa de depender de cada
    consumidor lembrar de fazê-la.
    """
    pasta = PASTAS_DAS_ROTINAS.get(id_rotina)
    if pasta is None:
        raise RotinaDesconhecida(f'Rotina desconhecida: {id_rotina}')
    return os.path.join(obter_pasta_das_rotinas(project_name), pasta, *partes)


# ── Os prompts ───────────────────────────────────────────────────────────────
# Um caminho de prompt nunca se monta na mão fora daqui — é a mesma regra que
# vale para as pastas de dados. Quem lê o arquivo é o consumidor; quem sabe
# ONDE ele está é este módulo.

def obter_prompt_de_rotina(nome_do_arquivo):
    """`Idiomas/Esquemas e prompts/<língua>/Rotinas/{nome}` — o `.txt` do prompt ou o `.json` do esquema."""
    return _na_lingua('Esquemas e prompts', PASTA_ROTINAS, nome_do_arquivo)


def obter_prompt_do_como_adicionar(*partes):
    """`Idiomas/Esquemas e prompts/<língua>/Como adicionar/...` — o `categoria.json` e os prompts."""
    return _na_lingua('Esquemas e prompts', PASTA_COMO_ADICIONAR, *partes)


def obter_texto_longo(*partes):
    """`Idiomas/Textos/<língua>/...` — os textos longos da tela (`Como adicionar/<Categoria>.md`)."""
    return _na_lingua('Textos', *partes)
