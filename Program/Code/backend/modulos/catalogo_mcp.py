"""O catálogo das ferramentas do servidor MCP — a fonte ÚNICA da lista.

A mesma lista era escrita à mão em QUATRO lugares: o `TOOLS` do servidor, o
`_MCP_FN_INFO` da aba Arquivos, o `_MCP_TOOLS` de `arquivos.py` (que monta o
`--enabled` do `.mcp.json`) e a tabela do README. As cópias divergiram — a tela
listava uma ferramenta com a descrição errada, e ninguém tinha como notar.

Agora existe só esta. Acrescentar uma ferramenta aqui a faz aparecer sozinha na
tabela da aba Arquivos → MCPs, na lista de ligar/desligar e no servidor, sem
editar mais nada. O que este módulo NÃO tem é o handler: a função que responde
mora em `Program/Code/server/mapa_do_codigo/ferramentas.py`, e o campo `fn_name`
abaixo casa uma coisa na outra.

⚠️ Este módulo mora no `backend/` de propósito, e não em `server/`. O servidor
já importa o backend (`servidor.py::_bootstrap_api`); o backend não teria como
importar o `server/` sem mexer no `sys.path`. A dependência anda num sentido só.

⚠️ Nada aqui pode importar módulo do programa: o servidor MCP carrega este
arquivo antes de a `Api` existir.

Os campos de cada entrada:

    name          o id, gravado no `.mcp.json` e no `Workspace.json` — não muda
    servidor      'mapa do código' — o servidor que expõe esta ferramenta (ver
                  `Program/Code/server/`); existe um só
    fn_name       o nome do handler em `ferramentas.py` do servidor correspondente
    description   o que o assistente externo lê para decidir se chama
    schema        o JSON Schema dos parâmetros
    layer         a família, para a cor da bolinha da tabela (ver `FAMILIAS_DAS_FERRAMENTAS_MCP`)
    base          de onde o dado sai — coluna da tabela da tela
    retorna       o que ela devolve — coluna da tabela da tela
    usar          quando o assistente deve chamar — coluna da tabela da tela
    nao           quando NÃO usar, com a alternativa — coluna da tabela da tela
    (os textos moram em `catalogo_mcp_textos.py`, e são juntados aqui ao importar)
    comando       a assinatura, como a tela mostra
    grupo         um de Achar, Entender, Relações, Ler, Medir ou Mapear
    faz           uma frase; vai na lista que a IA recebe
    sintese       a linha da síntese da inicialização
    exemplo       uma chamada certa, usada na mensagem de «chamada errada»
    fonte         'artefato' ou 'vivo' — ver abaixo

⚠️ `fonte` é o campo que decide o CARIMBO DE FRESCOR, e é a TERCEIRA coisa
chamada "fonte" no projeto (ver `Vocabulário.md`). Aqui ela responde a uma
pergunta só: **o dado que a ferramenta devolve pode estar velho?**

    'artefato'  lê um arquivo que uma rotina gerou antes → pode estar velho,
                então a resposta carrega o carimbo quando não estiver em dia
    'vivo'      varre o disco na hora → nunca está velho, NUNCA carimba

⚠️ A classificação não é intuição, foi conferida ferramenta por ferramenta.
`onde_esta` é 'artefato' embora pareça viva: `get_symbol_index` só ABRE o
`indice_de_simbolos.json`, não varre nada. `arquivos_grandes` é 'vivo' embora pareça
artefato: `get_arquivos_grandes` varre o disco a cada chamada. `io` era 'vivo' e
virou 'artefato' na Fase 04: `scan_file_io` passou a ler as operações que a rotina
Índice do código gravou, e só calcula na hora o arquivo que ela não tem.
"""

from modulos.catalogo_mcp_textos import GRUPOS_DAS_FERRAMENTAS_MCP, ORDEM_DAS_FERRAMENTAS_MCP, TEXTOS_MCP

# As famílias, na ordem em que aparecem na legenda da tela.
FAMILIAS_DAS_FERRAMENTAS_MCP = {
    'det': 'Determinística',
    'hib': 'Documentação',
    'ctx': 'Contexto',
    'ana': 'Análise',
    'nat': 'Nativa com escopo',
}

# O que cada família quer dizer, para a legenda da tela Arquivos → MCP.
DESCRICAO_DAS_FAMILIAS_MCP = {
    'det': 'a resposta sai do código e do índice, sem texto escrito por IA',
    'hib': 'usa o que uma rotina de IA já escreveu sobre o projeto (documentação, resumos, busca)',
    'ctx': 'o glossário do projeto: termos e definições',
    'ana': 'mede o código: tamanho dos arquivos e operações de disco',
    'nat': 'o que as ferramentas nativas fazem, mas só nas pastas que você marcou',
}

# ⚠️ A ordem que vale é a de `ORDEM_DAS_FERRAMENTAS_MCP`, aplicada logo abaixo
# desta lista: é ela a ordem da tabela na tela, da síntese e da lista da IA.
# Esta lista só está agrupada por família, para leitura.
CATALOGO_MCP = [
    # ── Determinísticas: saem de índice, sem LLM no meio ─────────────────────
    {'name': 'onde_esta', 'servidor': 'mapa do código', 'fn_name': 'tool_onde_esta', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Onde um símbolo (função/classe/método/seletor) é definido: arquivo + linha.',
     'schema': {'type': 'object', 'properties': {
         'nome': {'type': 'string', 'description': 'nome do símbolo'}}, 'required': ['nome']}},

    {'name': 'eu_uso', 'servidor': 'mapa do código', 'fn_name': 'tool_eu_uso', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Quem este arquivo usa (dependências diretas, inclusive pontes que não são import).',
     'schema': {'type': 'object', 'properties': {'arquivo': {'type': 'string'}}, 'required': ['arquivo']}},

    {'name': 'me_usam', 'servidor': 'mapa do código', 'fn_name': 'tool_me_usam', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Quem usa este arquivo (quem quebra se você mudar a interface dele).',
     'schema': {'type': 'object', 'properties': {'arquivo': {'type': 'string'}}, 'required': ['arquivo']}},

    {'name': 'relacoes_uso', 'servidor': 'mapa do código', 'fn_name': 'tool_relacoes_uso', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Cascata de impacto transitiva: só o que quebra ao mudar este arquivo. '
                    'O nível da cascata é configurável em Configurações → Servidor MCP. A resposta '
                    'traz no topo a contagem por nível e lista em páginas; passando do teto, vem só a '
                    'contagem e você pede um "nivel" menor ou uma "pagina".',
     'schema': {'type': 'object', 'properties': {
         'arquivo': {'type': 'string'},
         'nivel': {'type': 'integer', 'description': 'opcional — lista só este nível da cascata (2 em diante; o 1 é o que me_usam lista)'},
         'pagina': {'type': 'integer', 'description': 'opcional — a página da lista, a partir de 1'}},
         'required': ['arquivo']}},

    {'name': 'indice_navegacao', 'servidor': 'mapa do código', 'fn_name': 'tool_indice_navegacao', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Mapa do projeto: a árvore de pastas e arquivos, com UMA LINHA POR ARQUIVO '
                    '(o nome e uma frase sobre ele), em partes — uma parte por pasta. Por onde '
                    'começar: chame SEM o parâmetro "parte" — a resposta é só a lista das '
                    'pastas do projeto, cada uma com o tamanho em tokens (poucas centenas de '
                    'tokens no total); depois peça em "parte" a pasta que interessa. Se o '
                    'índice inteiro couber no teto, ele vem inteiro já na primeira chamada.',
     'schema': {'type': 'object', 'properties': {
         'parte': {'type': 'string', 'description': 'a pasta a abrir; sem ela vem a lista das pastas'}}}},

    {'name': 'grafo_imports', 'servidor': 'mapa do código', 'fn_name': 'tool_grafo_imports', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Quem importa quem, em partes por pasta. Sem o parâmetro "parte" devolve o '
                    'índice das partes disponíveis, para você escolher uma.',
     'schema': {'type': 'object', 'properties': {
         'parte': {'type': 'string', 'description': 'a parte a abrir; sem ela vem o índice das partes'}}}},

    {'name': 'comentarios', 'servidor': 'mapa do código', 'fn_name': 'tool_comentarios', 'layer': 'det', 'fonte': 'artefato',
     'description': 'Os comentários e docstrings que O AUTOR escreveu dentro de um arquivo, '
                    'extraídos por gramática (tree-sitter). É a prosa humana do código — nunca '
                    'texto gerado por IA. Para a descrição que o modelo escreveu sobre o código, '
                    'a ferramenta é doc_tecnica.',
     'schema': {'type': 'object', 'properties': {
         'arquivo': {'type': 'string'}}, 'required': ['arquivo']}},

    {'name': 'bibliotecas', 'servidor': 'mapa do código', 'fn_name': 'tool_bibliotecas', 'layer': 'det', 'fonte': 'artefato',
     'description': 'As bibliotecas que o projeto usa. Sem parâmetro, lista as de terceiros; '
                    'com "nome", abre a ficha daquela.',
     'schema': {'type': 'object', 'properties': {
         'nome': {'type': 'string', 'description': 'a biblioteca a abrir; sem ela vem a lista'}}}},

    # ── Documentação: o artefato passou por um modelo ─────────────────────────
    {'name': 'doc_tecnica', 'servidor': 'mapa do código', 'fn_name': 'tool_doc_tecnica', 'layer': 'hib', 'fonte': 'artefato',
     'description': 'Documentação técnica de arquivos, lida POR SEÇÃO, de vários arquivos numa '
                    'chamada. O parâmetro "ler" liga cada arquivo — ou pasta, que vale por todos '
                    'os arquivos dela — às seções que você quer, separadas por vírgula: sintese '
                    '(o que o arquivo é e por quê — a mais curta), atribuicoes, metadados, termos '
                    '(os termos do projeto que aparecem nele), simbolos (cada símbolo com '
                    'assinatura, linha e frase), conexoes (quem ele usa e quem o usa); "tudo" = '
                    'o arquivo inteiro. A seção é obrigatória. Por onde começar: a "sintese" dos '
                    'arquivos que interessam (ou da pasta inteira); "simbolos" e "tudo" só dos '
                    'poucos que você vai editar. Exemplo com 15 arquivos — 10 só com a síntese, 1 '
                    'inteiro e 4 com síntese e conexões: {"ler": {"a1.py": "sintese", "a2.py": '
                    '"sintese", "a3.py": "sintese", "a4.py": "sintese", "a5.py": "sintese", '
                    '"a6.py": "sintese", "a7.py": "sintese", "a8.py": "sintese", "a9.py": '
                    '"sintese", "a10.py": "sintese", "b.py": "tudo", "c1.js": "sintese,conexoes", '
                    '"c2.js": "sintese,conexoes", "c3.js": "sintese,conexoes", "c4.js": '
                    '"sintese,conexoes"}}. Seção que um arquivo não tem vem marcada como '
                    'inexistente. Se a resposta passar do teto, vem o que coube, na ordem '
                    'pedida, e no fim o "ler" exato do resto — copie como está.',
     'schema': {'type': 'object', 'properties': {
         'ler': {'type': 'object', 'additionalProperties': {'type': 'string'},
                 'description': 'caminho do arquivo ou da pasta (ex.: Program/Code/backend/modulos/chat.py) '
                                '→ as seções, separadas por vírgula: sintese, atribuicoes, '
                                'metadados, termos, simbolos, conexoes, ou tudo'}},
         'required': ['ler']}},

    {'name': 'resumo_pastas', 'servidor': 'mapa do código', 'fn_name': 'tool_resumo_pastas', 'layer': 'hib', 'fonte': 'artefato',
     'description': 'O que cada pasta faz, lido POR SEÇÃO, de várias pastas numa chamada. O '
                    'parâmetro "ler" liga cada pasta às seções que você quer, separadas por '
                    'vírgula: papel (o papel da pasta, numa frase — a mais curta), arquivos (uma '
                    'linha por arquivo, com a responsabilidade dele), simbolos (os principais '
                    'que ela exporta), internas (como os arquivos dela se ligam), externas (como '
                    'ela se liga ao resto); "tudo" = o resumo inteiro. A seção é obrigatória. Por '
                    'onde começar: {"ler": {".": "papel"}} traz o papel de TODAS as pastas numa '
                    'chamada — daí desça com "arquivos" ou "tudo" só nas pastas que importam. Uma '
                    'pasta é o resumo DELA (as de dentro têm o seu); "." é o projeto inteiro. '
                    'Pasta que não tem uma seção vem com ela marcada como inexistente. Se a '
                    'resposta passar do teto, vem o que coube e no fim o "ler" exato do resto — '
                    'copie como está.',
     'schema': {'type': 'object', 'properties': {
         'ler': {'type': 'object', 'additionalProperties': {'type': 'string'},
                 'description': 'caminho da pasta, ou "." para todas (ex.: Program/Code/backend/modulos) '
                                '→ as seções, separadas por vírgula: papel, arquivos, simbolos, '
                                'internas, externas, ou tudo'}},
         'required': ['ler']}},

    {'name': 'pipeline', 'servidor': 'mapa do código', 'fn_name': 'tool_pipeline', 'layer': 'hib', 'fonte': 'artefato',
     'description': 'A ordem em que o projeto roda, em quatro níveis: Visão geral → área → bloco → '
                    'cadeia. Leia de cima para baixo: sem "parte" vem a Visão geral (as áreas, cada '
                    'uma com a sua frase, e os blocos de cada área); peça uma área ("A1") ou vá '
                    'direto a um bloco ("B3"), e então a cadeia ("C12"), que traz os passos '
                    'origem → destino via função. Cada nível cita os ids do nível de baixo. Já sabe '
                    'o arquivo? Use "filtro" com o caminho dele e receba as cadeias que passam por ali.',
     'schema': {'type': 'object', 'properties': {
         'parte': {'type': 'string', 'description': 'o id de um nível: "A1" (área), "B1" (bloco; '
                                                    '"B0" = sem ponto de entrada) ou "C1" (cadeia). '
                                                    'Sem ele vem a Visão geral. Nível grande vem em '
                                                    'páginas: "C1:2" é a página 2'},
         'filtro': {'type': 'string', 'description': 'opcional — um caminho de arquivo, inteiro ou '
                                                     'um pedaço (ex.: "chat.py"): devolve as cadeias '
                                                     'que passam por ele, com o bloco e a área. Com '
                                                     '"parte", procura só dentro daquele nível'}}}},

    {'name': 'busca_semantica', 'servidor': 'mapa do código', 'fn_name': 'tool_busca_semantica', 'layer': 'hib', 'fonte': 'artefato',
     'description': 'Acha candidatos por descrição (quando não se sabe o nome). É um achador, não '
                    'a resposta final. O parâmetro "tipo" escolhe onde procurar.',
     'schema': {'type': 'object', 'properties': {
         'descricao': {'type': 'string'},
         'tipo': {'type': 'string', 'description': 'onde procurar: documentacao-tecnica (padrão, por arquivo) '
                                                   'ou resumo-pastas (por pasta)'}},
         'required': ['descricao']}},

    # ── Contexto: o que o projeto decidiu, em palavras ────────────────────────
    {'name': 'glossario', 'servidor': 'mapa do código', 'fn_name': 'tool_glossario', 'layer': 'ctx', 'fonte': 'artefato',
     'description': 'Os termos próprios deste projeto e o que cada um quer dizer aqui. Por onde '
                    'começar: sem parâmetro vem a lista dos tópicos, com quantos termos cada um '
                    'tem; depois peça um "topico" inteiro, ou vá direto a um "termo" — maiúscula '
                    'e acento não importam.',
     'schema': {'type': 'object', 'properties': {'termo': {'type': 'string', 'description': 'o termo a definir'}, 'topico': {'type': 'string', 'enum': ['Tela', 'Processo', 'Peça do código', 'Dado', 'Estado', 'Configuração', 'Integração', 'Conceito'], 'description': 'um tópico inteiro'}}}},

    # ── Análise: o que está torto no código ───────────────────────────────────
    {'name': 'arquivos_grandes', 'servidor': 'mapa do código', 'fn_name': 'tool_arquivos_grandes', 'layer': 'ana', 'fonte': 'vivo',
     'description': 'O teto de tokens de um arquivo (janela do modelo − resposta reservada − margem) e os '
                    'arquivos que mais pesam, em tokens e % do teto; um arquivo acima do teto não cabe numa '
                    'chamada de agente do programa. O parâmetro "parte" escolhe: margem (a conta do teto) ou '
                    'maiores (o ranking); sem ele vêm as duas. Varre o disco na hora, então o dado nunca está velho.',
     'schema': {'type': 'object', 'properties': {
         'parte': {'type': 'string', 'enum': ['margem', 'maiores'], 'description': 'opcional — margem: a conta do teto; maiores: os arquivos que mais pesam, em tokens. Sem ela vêm as duas'}}}},

    {'name': 'io', 'servidor': 'mapa do código', 'fn_name': 'tool_io', 'layer': 'ana', 'fonte': 'artefato',
     'description': 'O que um arquivo lê e escreve em disco (arquivos e pastas), por linha. O parâmetro '
                    '"parte" escolhe: le (só consulta o disco: ler, listar, verificar) ou grava (muda o disco: '
                    'escrever, criar, deletar); sem ele vêm as duas.',
     'schema': {'type': 'object', 'properties': {
         'arquivo': {'type': 'string'},
         'parte': {'type': 'string', 'enum': ['le', 'grava'], 'description': 'opcional — le ou grava; sem ela vêm as duas'}},
         'required': ['arquivo']}},

    # ── Nativas com escopo: o que o Read/Grep/Glob faria, mas filtrado ────────
    # ⚠️ A descrição de cada uma PRECISA dizer que a nativa do assistente é mais
    # rápida. Sem isso ele escolhe a lenta só por ela estar listada aqui.
    {'name': 'grep', 'servidor': 'mapa do código', 'fn_name': 'tool_grep', 'layer': 'nat', 'fonte': 'vivo',
     'description': 'Busca um termo no código. A SUA ferramenta Grep é mais rápida — use esta só '
                    'quando quiser respeitar o recorte do projeto: ela busca apenas nas pastas de '
                    'trabalho marcadas pelo usuário e pula o que ele removeu ou marcou como fora '
                    'do seu alcance. Os dois interruptores existem porque o código deste projeto '
                    'é escrito em português, e "todo/toda/todos/todas" colide com o marcador '
                    'TODO: medido sobre Program/Code (.py e .js), 409 linhas casam com "todo" e '
                    'há 0 marcadores reais. Use | para buscar mais de um termo de uma vez ("a|b" acha a ou b; '
                    'um | literal não é buscável). A busca NÃO dobra acento — "funcao" não acha "função"; '
                    'se não achar, a resposta sugere a outra grafia. Com "contagem": true vem só o número '
                    'de ocorrências por arquivo, sem as linhas.',
     'schema': {'type': 'object', 'properties': {
         'termo': {'type': 'string', 'description': 'o texto a buscar; "a|b" busca a ou b'},
         'pasta': {'type': 'string', 'description': 'opcional — restringe a busca a esta pasta'},
         'palavra_inteira': {'type': 'boolean',
                             'description': 'opcional, padrão falso. Casa só a palavra sozinha: '
                                            '"todo" deixa de achar "todos" e "metodo"'},
         'diferenciar_maiusculas': {'type': 'boolean',
                                    'description': 'opcional, padrão falso. Respeita '
                                                   'maiúscula/minúscula: "TODO" deixa de achar '
                                                   '"todo"'},
         'contagem': {'type': 'boolean',
                      'description': 'opcional, padrão falso. Devolve só quantas vezes o termo '
                                     'aparece, por arquivo, sem as linhas. Use antes de mexer num '
                                     'nome, para saber o tamanho do impacto'}},
         'required': ['termo']}},

    {'name': 'ler_arquivo', 'servidor': 'mapa do código', 'fn_name': 'tool_ler_arquivo', 'layer': 'nat', 'fonte': 'vivo',
     'description': 'Lê um arquivo, numerado por linha. A SUA ferramenta Read é mais rápida — use '
                    'esta só quando quiser respeitar o recorte do projeto: ela recusa o que o '
                    'usuário removeu ou marcou como fora do seu alcance.',
     'schema': {'type': 'object', 'properties': {
         'caminho': {'type': 'string'},
         'linhas': {'type': 'string', 'description': 'opcional — faixa de linhas, ex.: "40-120"'}},
         'required': ['caminho']}},

    {'name': 'listar_pasta', 'servidor': 'mapa do código', 'fn_name': 'tool_listar_pasta', 'layer': 'nat', 'fonte': 'vivo',
     'description': 'Lista o que existe numa pasta, sem recursão. A SUA ferramenta Glob é mais '
                    'rápida — use esta só quando quiser respeitar o recorte do projeto: ela omite '
                    'o que o usuário removeu ou marcou como fora do seu alcance.',
     'schema': {'type': 'object', 'properties': {
         'caminho': {'type': 'string'}}, 'required': ['caminho']}},
]


# Os textos de cada ferramenta entram no catálogo, e a lista ganha a ordem que
# a IA recebe. Acontece na importação: quem lê o catálogo já recebe tudo pronto.
for ferramenta in CATALOGO_MCP:
    ferramenta.update(TEXTOS_MCP[ferramenta['name']])
CATALOGO_MCP.sort(key=lambda ferramenta: ORDEM_DAS_FERRAMENTAS_MCP.index(ferramenta['name']))


# Os ids canônicos, na mesma ordem. Quem precisa só da lista de nomes — o
# `--enabled` do `.mcp.json`, os toggles por projeto — itera por aqui.
IDS_DAS_FERRAMENTAS_MCP = tuple(f['name'] for f in CATALOGO_MCP)

# Os que carimbam frescor. Derivado, nunca escrito à mão: uma ferramenta nova
# entra ou não entra pelo `fonte` que ela declara, e não por alguém lembrar.
IDS_QUE_CARIMBAM = tuple(f['name'] for f in CATALOGO_MCP if f['fonte'] == 'artefato')


def catalogo_para_tela():
    """O catálogo sem o `schema` nem o `fn_name` — o que a aba Arquivos precisa.

    O `schema` é JSON Schema e não tem nada que dizer ao usuário; o `fn_name` é
    detalhe de ligação interna. Mandar os dois para a tela só engordaria a
    resposta que atravessa a ponte do pywebview.
    """
    return [{chave: valor for chave, valor in ferramenta.items()
             if chave not in ('schema', 'fn_name')}
            for ferramenta in CATALOGO_MCP]
