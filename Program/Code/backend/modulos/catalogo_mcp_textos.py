"""Os textos que o assistente externo e a tela leem sobre cada ferramenta do MCP.

Uma fonte só para três leituras: a síntese da inicialização, a lista do
`tools/list` e a tela MCP. Por isso os textos moram aqui, e não espalhados pelo
catálogo. `catalogo_mcp.py` junta estes textos às entradas dele ao ser importado.

⚠️ Este módulo não importa nada do programa, pela mesma razão do catálogo: o
servidor MCP o carrega antes de a `Api` existir.

Cada entrada de `TEXTOS_MCP` tem:

    comando     a assinatura, como a tela mostra
    grupo       um dos seis de `GRUPOS_DAS_FERRAMENTAS_MCP`
    faz         uma frase; vai na lista que a IA recebe
    sintese     a linha da síntese da inicialização
    base        de onde o dado sai; só a tela mostra, a IA não recebe
    retorna     o que ela devolve; coluna da tabela da tela
    usar        quando a IA deve chamar
    nao         quando NÃO usar, com a alternativa
    exemplo     uma chamada certa, usada na mensagem de «chamada errada»
"""

# Os seis grupos, na ordem em que a síntese os lista: (nome, pergunta, aviso).
# O aviso sai entre parênteses no cabeçalho do grupo; vazio = sem aviso.
GRUPOS_DAS_FERRAMENTAS_MCP = [
    ('Achar', 'onde está?', ''),
    ('Entender', 'o que isto faz?', ''),
    ('Relações', 'quem usa quem, e o que quebra?', ''),
    ('Ler', 'qual é o texto?', ''),
    ('Medir', 'o que é grande demais?', ''),
    ('Mapear', 'qual é a forma do projeto?', 'resposta grande: peça uma parte por vez'),
]

# A ordem das ferramentas na lista que a IA recebe. A síntese agrupa por grupo,
# mas mantém esta ordem dentro de cada um.
ORDEM_DAS_FERRAMENTAS_MCP = (
    'onde_esta', 'busca_semantica', 'glossario', 'doc_tecnica', 'comentarios', 'io',
    'resumo_pastas', 'me_usam', 'eu_uso', 'relacoes_uso', 'grafo_imports', 'grep',
    'ler_arquivo', 'listar_pasta', 'arquivos_grandes', 'indice_navegacao', 'pipeline',
    'bibliotecas',
)

TEXTOS_MCP = {
    'onde_esta': {
        'comando': 'onde_esta(nome)',
        'grupo': 'Achar',
        'faz': 'acha onde um nome é definido',
        'sintese': 'acha onde um nome é definido. Use quando sabe o nome exato.',
        'base': 'índice de símbolos do projeto',
        'retorna': 'arquivo e linha onde o símbolo é definido',
        'usar': 'o nome exato do símbolo é conhecido',
        'nao': 'só se sabe a descrição: use busca_semantica',
        'exemplo': 'onde_esta(nome: "carregar_dados")',
    },
    'busca_semantica': {
        'comando': 'busca_semantica(descricao, tipo)',
        'grupo': 'Achar',
        'faz': 'acha pela descrição',
        'sintese': 'acha pela descrição. Devolve candidatos: confirme com onde_esta.',
        'base': 'o que as rotinas já geraram: documentação e resumos',
        'retorna': 'candidatos, com nota de semelhança',
        'usar': 'não sabe o nome, só sabe descrever',
        'nao': 'já sabe o nome exato: use onde_esta',
        'exemplo': 'busca_semantica(descricao: "dicionário de tokens por arquivo", tipo: "resumo-pastas")',
    },
    'glossario': {
        'comando': 'glossario(termo, topico)',
        'grupo': 'Achar',
        'faz': 'diz o que um termo do projeto quer dizer',
        'sintese': 'diz o que um termo do projeto quer dizer.',
        'base': 'os termos próprios do projeto, com a definição',
        'retorna': 'a definição do termo',
        'usar': 'a palavra é um termo do projeto, como pipeline',
        'nao': 'é palavra comum da língua',
        'exemplo': 'glossario(termo: "pipeline")',
    },
    'doc_tecnica': {
        'comando': 'doc_tecnica(ler)',
        'grupo': 'Entender',
        'faz': 'documenta um arquivo, por partes',
        'sintese': 'documenta um arquivo, por partes: síntese, atribuições, símbolos…',
        'base': 'a documentação técnica de cada arquivo, gerada pelas rotinas',
        'retorna': 'a parte pedida do arquivo',
        'usar': 'quer saber o que um arquivo faz, sem ler o código inteiro',
        'nao': 'quer o código em si: use ler_arquivo',
        'exemplo': 'doc_tecnica(ler: {"Program/Code/frontend/modulos/mapas-hotspots.js": "sintese"})',
    },
    'comentarios': {
        'comando': 'comentarios(arquivo)',
        'grupo': 'Entender',
        'faz': 'mostra o que está escrito no próprio arquivo',
        'sintese': 'o que está escrito no próprio arquivo, com a linha.',
        'base': 'comentários e docstrings escritos no arquivo',
        'retorna': 'a prosa do arquivo, na ordem, com a linha',
        'usar': 'quer o porquê de um trecho que o código não mostra',
        'nao': 'quer saber o que o código faz: use doc_tecnica',
        'exemplo': 'comentarios(arquivo: "Program/Code/frontend/modulos/mapas-hotspots.js")',
    },
    'io': {
        'comando': 'io(arquivo, parte)',
        'grupo': 'Entender',
        'faz': 'mostra o que o arquivo lê e grava no disco',
        'sintese': 'o que o arquivo lê e grava no disco.',
        'base': 'leitura e escrita em disco, linha a linha',
        'retorna': 'as linhas que leem e gravam arquivos',
        'usar': 'quer saber o que um arquivo grava ou lê',
        'nao': 'quer a lógica do arquivo: use doc_tecnica',
        'exemplo': 'io(arquivo: "Program/Code/backend/modulos/mcp_log.py")',
    },
    'resumo_pastas': {
        'comando': 'resumo_pastas(ler)',
        'grupo': 'Entender',
        'faz': 'diz o que cada pasta faz, por partes',
        'sintese': 'o que cada pasta faz, por partes.',
        'base': 'o resumo de cada pasta, gerado pelas rotinas',
        'retorna': 'a parte pedida da pasta',
        'usar': 'quer saber o que uma pasta faz, ou onde uma coisa moraria',
        'nao': 'quer um arquivo só: use doc_tecnica',
        'exemplo': 'resumo_pastas(ler: {".": "papel"})',
    },
    'me_usam': {
        'comando': 'me_usam(arquivo)',
        'grupo': 'Relações',
        'faz': 'diz quem depende deste arquivo',
        'sintese': 'quem depende deste arquivo. Use antes de mudar a interface.',
        'base': 'índice de identificadores: um arquivo que menciona o nome de outro',
        'retorna': 'quem depende deste arquivo',
        'usar': 'antes de mudar a interface de um arquivo',
        'nao': 'quer saber do que o arquivo depende: use eu_uso',
        'exemplo': 'me_usam(arquivo: "Program/Code/frontend/modulos/mapas-hotspots.js")',
    },
    'eu_uso': {
        'comando': 'eu_uso(arquivo)',
        'grupo': 'Relações',
        'faz': 'diz do que este arquivo depende',
        'sintese': 'do que este arquivo depende.',
        'base': 'índice de identificadores, lido no sentido contrário',
        'retorna': 'do que este arquivo depende',
        'usar': 'quer entender um arquivo antes de mexer nele',
        'nao': 'quer quem depende dele: use me_usam',
        'exemplo': 'eu_uso(arquivo: "Program/Code/frontend/modulos/mapas-hotspots.js")',
    },
    'relacoes_uso': {
        'comando': 'relacoes_uso(arquivo)',
        'grupo': 'Relações',
        'faz': 'mostra o que quebra em cascata se mudar',
        'sintese': 'o que quebra em cascata se eu mudar.',
        'base': 'as dependências nos dois sentidos, em cascata',
        'retorna': 'só o que quebra de fato, em níveis',
        'usar': 'antes de mudar assinatura, mover ou apagar',
        'nao': 'quer só quem usa direto: use me_usam',
        'exemplo': 'relacoes_uso(arquivo: "Program/Code/frontend/modulos/mapas-hotspots.js")',
    },
    'grafo_imports': {
        'comando': 'grafo_imports(parte)',
        'grupo': 'Relações',
        'faz': 'mostra de onde para onde vão os imports',
        'sintese': 'de onde para onde vão os imports, pasta por pasta.',
        'base': 'os imports de cada pasta, lidos do código',
        'retorna': 'o desenho de dependências entre pastas',
        'usar': 'quer a forma geral do projeto, pasta por pasta',
        'nao': 'quer quem usa uma função: use me_usam, porque import não pega isso',
        'exemplo': 'grafo_imports(parte: "Program/Code/frontend")',
    },
    'grep': {
        'comando': 'grep(termo, pasta, palavra_inteira, diferenciar_maiusculas)',
        'grupo': 'Ler',
        'faz': 'acha as linhas com um texto exato',
        'sintese': 'acha as linhas com um texto exato, com arquivo e linha. Use para o texto da tela e para variável.',
        'base': 'o texto dos arquivos, sem índice: busca literal',
        'retorna': 'as linhas com o termo, com arquivo e linha',
        'usar': 'quer achar um texto exato, ou o nome de uma variável',
        'nao': 'quer o significado de um termo: use glossario',
        'exemplo': 'grep(termo: "matriz-busca", pasta: "Program/Code/frontend/modulos")',
    },
    'ler_arquivo': {
        'comando': 'ler_arquivo(caminho, linhas)',
        'grupo': 'Ler',
        'faz': 'lê o código de um arquivo, numerado por linha',
        'sintese': 'lê o código de um arquivo, numerado, ou só um trecho de linhas.',
        'base': 'o arquivo, direto do disco',
        'retorna': 'o texto do arquivo, ou um trecho',
        'usar': 'precisa ver o código para mudar',
        'nao': 'quer só saber o que o arquivo faz: use doc_tecnica, que custa menos',
        'exemplo': 'ler_arquivo(caminho: "Program/Code/frontend/modulos/mapas-hotspots.js", linhas: "40-120")',
    },
    'listar_pasta': {
        'comando': 'listar_pasta(caminho)',
        'grupo': 'Ler',
        'faz': 'lista o que existe numa pasta',
        'sintese': 'lista o que existe numa pasta.',
        'base': 'a pasta, direto do disco',
        'retorna': 'os nomes de arquivos e subpastas',
        'usar': 'quer ver o que tem numa pasta',
        'nao': 'quer saber o que a pasta faz: use resumo_pastas',
        'exemplo': 'listar_pasta(caminho: "Program/Code/frontend/modulos")',
    },
    'arquivos_grandes': {
        'comando': 'arquivos_grandes(parte)',
        'grupo': 'Medir',
        'faz': 'diz quais arquivos são grandes demais, em tokens',
        'sintese': 'quais arquivos são grandes demais, em tokens, e a margem usada.',
        'base': 'o tamanho de cada arquivo, em tokens e linhas',
        'retorna': 'a margem usada e os maiores, com % do teto',
        'usar': 'quer saber o que dividir antes de gerar documentação',
        'nao': 'quer o conteúdo do arquivo: use ler_arquivo',
        'exemplo': 'arquivos_grandes()',
    },
    'indice_navegacao': {
        'comando': 'indice_navegacao(parte)',
        'grupo': 'Mapear',
        'faz': 'dá o mapa do projeto, uma frase por arquivo',
        'sintese': 'mapa do projeto, uma frase por arquivo. Resposta grande: peça uma pasta por vez.',
        'base': 'a árvore do projeto, com uma frase por arquivo',
        'retorna': 'as pastas de topo, e depois uma pasta por vez',
        'usar': 'quer a forma do projeto, ou o conteúdo de uma pasta',
        'nao': 'quer uma pasta só: prefira listar_pasta ou resumo_pastas',
        'exemplo': 'indice_navegacao(parte: "Program/Code/frontend")',
    },
    'pipeline': {
        'comando': 'pipeline(parte, filtro)',
        'grupo': 'Mapear',
        'faz': 'mostra a ordem em que o programa roda, em níveis',
        'sintese': 'a ordem em que o programa roda, em níveis. Resposta grande: um nível por vez.',
        'base': 'a ordem em que as coisas rodam, em áreas, blocos e cadeias',
        'retorna': 'um nível por vez: visão geral, área, bloco ou cadeia',
        'usar': 'quer entender o fluxo de uma parte do programa',
        'nao': 'quer o código: use doc_tecnica ou ler_arquivo',
        'exemplo': 'pipeline(parte: "A1")',
    },
    'bibliotecas': {
        'comando': 'bibliotecas(nome)',
        'grupo': 'Mapear',
        'faz': 'lista as bibliotecas de terceiros que o projeto usa',
        'sintese': 'lista as bibliotecas de terceiros que o projeto já usa.',
        'base': 'as dependências de terceiros do projeto',
        'retorna': 'a lista de bibliotecas, ou a ficha de uma',
        'usar': 'antes de propor uma biblioteca nova',
        'nao': 'quer o import de um arquivo: use eu_uso',
        'exemplo': 'bibliotecas()',
    },
}
