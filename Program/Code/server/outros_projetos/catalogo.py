"""As ferramentas deste servidor: nome, descrição e schema. A lista, e só ela.

⛔ **NÃO IMPORTA O `catalogo_mcp.py` DO PROGRAMA.** Este arquivo é a cópia
consciente dele, e a duplicação é o preço da decisão de o servidor ser
autocontido. O que NÃO se pode fazer é apagar a diferença: veja abaixo.

── Em dia com o MCP Mapa do código em 2026-10 ──
O programa reformulou o MCP Mapa do código: 18 ferramentas, lidas por seção (`ler`),
por parte, por nível. Esta lista acompanha: as MESMAS 18, com os mesmos nomes e
os mesmos parâmetros, mais `projetos` — a porta de entrada daqui, que não existe
lá. Saíram `duplicados` e o `espelho` da `busca_semantica` (saíram do programa).
Quando o catálogo do programa mudar de novo, esta lista envelhece SEM ERRO: o
sintoma é o assistente chamar uma ferramenta com um parâmetro que o programa já
não entende. Conferir contra `backend/modulos/catalogo_mcp.py`.

── O nome é o mesmo, a descrição é que muda ──
As ferramentas têm **os mesmos nomes** das do MCP Mapa do código. A separação é pelo
endereço: `mcp__outros-projetos__ler_arquivo` × `mcp__mapa-do-codigo__ler_arquivo`.

⚠️ **TODA DESCRIÇÃO COMEÇA COM "No projeto consultado, …", e isso não é
decoração.** É a descrição que o modelo lê para escolher entre duas ferramentas
de mesmo nome — o nome sozinho não desempata. Uma descrição idêntica à do
Assistente faria o modelo perguntar sobre o projeto errado, e a resposta pareceria
certa: mesmo formato, mesmo tipo de conteúdo, projeto errado.

⚠️ **TODA FERRAMENTA PEDE `projeto`, e o valor é um NOME CADASTRADO — nunca um
caminho de pasta.** É a cerca deste servidor: o caminho sai do `Workspace.json`
daquele projeto, e é isso que faz o escopo do usuário ser respeitado. Chame
`projetos` para ver os nomes liberados.

── As três que justificam este MCP existir ──
`me_usam`, `eu_uso` e `bibliotecas`. Elas dizem **o que mais tem de vir junto**
para uma peça funcionar no projeto de destino — que é a pergunta real de quem
está reaproveitando código, e a que um `grep` não responde.
"""

# ⚠️ O `projeto` é o mesmo em todas: escrito uma vez, para as entradas não
# divergirem no texto. Uma delas com a redação de antes ensinaria o modelo a
# mandar caminho de pasta.
_PROJETO = {'type': 'string',
            'description': 'o NOME do projeto cadastrado a consultar (não um '
                           'caminho de pasta). Veja os nomes com a ferramenta '
                           '`projetos`.'}


def _schema(props=None, obrigatorios=()):
    campos = {'projeto': _PROJETO}
    campos.update(props or {})
    return {'type': 'object', 'properties': campos,
            'required': ['projeto'] + list(obrigatorios)}


# `fonte`: 'artefato' pode estar velho e recebe o carimbo de frescor; 'vivo'
# varre o disco na hora e NUNCA carimba.
#
# ⚠️ A classificação não é intuição. `onde_esta` é 'artefato' embora pareça
# viva — ela só ABRE o Índice de Símbolos. `io` virou 'artefato' na Fase 04 do
# programa: lê as operações que a rotina Índice de Símbolos gravou, e só
# calcula na hora o arquivo que ela não tem. `arquivos_grandes` é 'vivo' embora
# pareça artefato — varre o disco a cada chamada.
CATALOGO = [
    {'name': 'projetos', 'fn': 'tool_projetos', 'fonte': 'vivo',
     'description': 'Os projetos que você PODE consultar por este servidor — os que '
                    'o usuário marcou na configuração deste MCP. Chame esta primeiro: '
                    'todas as outras ferramentas pedem um nome desta lista.',
     'schema': {'type': 'object', 'properties': {}}},

    # ── Mapear: a forma do projeto ───────────────────────────────────────────
    {'name': 'indice_navegacao', 'fn': 'tool_indice_navegacao', 'fonte': 'artefato',
     'description': 'No projeto consultado, o mapa dele: a árvore de pastas e arquivos, '
                    'com UMA LINHA POR ARQUIVO (o nome e uma frase sobre ele), em partes — '
                    'uma parte por pasta. Por onde começar: chame SEM o parâmetro "parte" — '
                    'a resposta é só a lista das pastas do projeto, cada uma com o tamanho '
                    'em tokens; depois peça em "parte" a pasta que interessa. Se o índice '
                    'inteiro couber no teto, ele vem inteiro já na primeira chamada.',
     'schema': _schema({'parte': {'type': 'string',
                                  'description': 'a pasta a abrir; sem ela vem a lista '
                                                 'das pastas'}})},

    {'name': 'resumo_pastas', 'fn': 'tool_resumo_pastas', 'fonte': 'artefato',
     'description': 'No projeto consultado, o que cada pasta faz, lido POR SEÇÃO, de várias '
                    'pastas numa chamada. O parâmetro "ler" liga cada pasta às seções que '
                    'você quer, separadas por vírgula: papel (o papel da pasta, numa frase '
                    '— a mais curta), arquivos (uma linha por arquivo, com a '
                    'responsabilidade dele), simbolos (os principais que ela exporta), '
                    'internas (como os arquivos dela se ligam), externas (como ela se liga '
                    'ao resto); "tudo" = o resumo inteiro. A seção é obrigatória. Por onde '
                    'começar: {"ler": {".": "papel"}} traz o papel de TODAS as pastas numa '
                    'chamada — daí desça com "arquivos" ou "tudo" só nas pastas que '
                    'importam. Uma pasta é o resumo DELA (as de dentro têm o seu); "." é o '
                    'projeto inteiro. Se a resposta passar do teto, vem o que coube e no '
                    'fim o "ler" exato do resto — copie como está.',
     'schema': _schema({'ler': {'type': 'object',
                                'additionalProperties': {'type': 'string'},
                                'description': 'caminho da pasta, ou "." para todas '
                                               '(ex.: Program/Code/backend/modulos) → as '
                                               'seções, separadas por vírgula: papel, '
                                               'arquivos, simbolos, internas, externas, '
                                               'ou tudo'}}, ['ler'])},

    {'name': 'pipeline', 'fn': 'tool_pipeline', 'fonte': 'artefato',
     'description': 'No projeto consultado, a ordem em que ele roda, em quatro níveis: '
                    'Visão geral → área → bloco → cadeia. Leia de cima para baixo: sem '
                    '"parte" vem a Visão geral (as áreas, cada uma com a sua frase, e os '
                    'blocos de cada área); peça uma área ("A1") ou vá direto a um bloco '
                    '("B3"), e então a cadeia ("C12"), que traz os passos origem → destino '
                    'via função. Cada nível cita os ids do nível de baixo. Já sabe o '
                    'arquivo? Use "filtro" com o caminho dele e receba as cadeias que '
                    'passam por ali.',
     'schema': _schema({'parte': {'type': 'string',
                                  'description': 'o id de um nível: "A1" (área), "B1" '
                                                 '(bloco; "B0" = sem ponto de entrada) ou '
                                                 '"C1" (cadeia). Sem ele vem a Visão geral. '
                                                 'Nível grande vem em páginas: "C1:2" é a '
                                                 'página 2'},
                        'filtro': {'type': 'string',
                                   'description': 'opcional — um caminho de arquivo, inteiro '
                                                  'ou um pedaço (ex.: "chat.py"): devolve as '
                                                  'cadeias que passam por ele, com o bloco e '
                                                  'a área. Com "parte", procura só dentro '
                                                  'daquele nível'}})},

    # ── Achar ────────────────────────────────────────────────────────────────
    {'name': 'onde_esta', 'fn': 'tool_onde_esta', 'fonte': 'artefato',
     'description': 'No projeto consultado, onde um símbolo (função/classe/método/'
                    'seletor) é definido: arquivo + linha.',
     'schema': _schema({'nome': {'type': 'string', 'description': 'nome do símbolo'}},
                       ['nome'])},

    {'name': 'busca_semantica', 'fn': 'tool_busca_semantica', 'fonte': 'artefato',
     'description': 'No projeto consultado, acha candidatos por descrição (quando não se '
                    'sabe o nome). É um achador, não a resposta final: confirme o '
                    'candidato antes de agir. O parâmetro "tipo" escolhe onde procurar. '
                    '⚠️ Aqui a busca é LITERAL sobre a documentação gerada — a busca por '
                    'embedding exige o modelo local do programa, que este servidor não '
                    'invoca.',
     'schema': _schema({'descricao': {'type': 'string'},
                        'tipo': {'type': 'string',
                                 'description': 'onde procurar: documentacao-tecnica '
                                                '(padrão, por arquivo) ou resumo-pastas '
                                                '(por pasta)'}},
                       ['descricao'])},

    {'name': 'glossario', 'fn': 'tool_glossario', 'fonte': 'artefato',
     'description': 'No projeto consultado, os termos próprios dele e o que cada um quer '
                    'dizer ali. Por onde começar: sem parâmetro vem a lista dos tópicos, '
                    'com quantos termos cada um tem; depois peça um "topico" inteiro, ou '
                    'vá direto a um "termo" — maiúscula e acento não importam.',
     'schema': _schema({'termo': {'type': 'string', 'description': 'o termo a definir'},
                        'topico': {'type': 'string',
                                   'enum': ['Tela', 'Processo', 'Peça do código', 'Dado',
                                            'Estado', 'Configuração', 'Integração',
                                            'Conceito'],
                                   'description': 'um tópico inteiro'}})},

    # ── Entender: o que isto faz ─────────────────────────────────────────────
    {'name': 'doc_tecnica', 'fn': 'tool_doc_tecnica', 'fonte': 'artefato',
     'description': 'No projeto consultado, a documentação técnica de arquivos, lida POR '
                    'SEÇÃO, de vários arquivos numa chamada. O parâmetro "ler" liga cada '
                    'arquivo — ou pasta, que vale por todos os arquivos dela — às seções '
                    'que você quer, separadas por vírgula: sintese (o que o arquivo é e '
                    'por quê — a mais curta), atribuicoes, metadados, termos (os termos do '
                    'projeto que aparecem nele), simbolos (cada símbolo com assinatura, '
                    'linha e frase), conexoes (quem ele usa e quem o usa); "tudo" = o '
                    'arquivo inteiro. A seção é obrigatória. Por onde começar: a "sintese" '
                    'dos arquivos que interessam (ou da pasta inteira); "simbolos" e '
                    '"tudo" só dos poucos que você vai editar. Exemplo — 2 só com a '
                    'síntese, 1 inteiro e 1 com síntese e conexões: {"ler": {"a1.py": '
                    '"sintese", "a2.py": "sintese", "b.py": "tudo", "c1.js": '
                    '"sintese,conexoes"}}. Seção que um arquivo não tem vem marcada como '
                    'inexistente. Se a resposta passar do teto, vem o que coube, na ordem '
                    'pedida, e no fim o "ler" exato do resto — copie como está.',
     'schema': _schema({'ler': {'type': 'object',
                                'additionalProperties': {'type': 'string'},
                                'description': 'caminho do arquivo ou da pasta (ex.: '
                                               'Program/Code/backend/modulos/chat.py) → as '
                                               'seções, separadas por vírgula: sintese, '
                                               'atribuicoes, metadados, termos, simbolos, '
                                               'conexoes, ou tudo'}}, ['ler'])},

    {'name': 'comentarios', 'fn': 'tool_comentarios', 'fonte': 'artefato',
     'description': 'No projeto consultado, os comentários e docstrings que O AUTOR '
                    'escreveu dentro de um arquivo, na ordem em que aparecem, extraídos '
                    'por gramática. É a prosa humana do código — nunca texto gerado por '
                    'IA. Para a descrição que o modelo escreveu, a ferramenta é '
                    'doc_tecnica.',
     'schema': _schema({'arquivo': {'type': 'string'}}, ['arquivo'])},

    {'name': 'io', 'fn': 'tool_io', 'fonte': 'artefato',
     'description': 'No projeto consultado, o que um arquivo lê e escreve em disco '
                    '(arquivos e pastas), por linha. O parâmetro "parte" escolhe: le (só '
                    'consulta o disco: ler, listar, verificar) ou grava (muda o disco: '
                    'escrever, criar, deletar); sem ele vêm as duas. ⚠️ Para o arquivo que '
                    'o índice do projeto não tem, a extração é por expressão regular — '
                    'mais grossa que a gramática do MCP Mapa do código, e o alvo vem marcado '
                    'como aproximado.',
     'schema': _schema({'arquivo': {'type': 'string'},
                        'parte': {'type': 'string', 'enum': ['le', 'grava'],
                                  'description': 'opcional — le ou grava; sem ela vêm as '
                                                 'duas'}}, ['arquivo'])},

    # ── Relações: quem usa quem, e o que quebra ──────────────────────────────
    {'name': 'me_usam', 'fn': 'tool_me_usam', 'fonte': 'artefato',
     'description': 'No projeto consultado, quem usa este arquivo — quem quebra se você '
                    'mudar a interface dele. É uma das três que dizem O QUE MAIS TEM DE '
                    'VIR JUNTO para reaproveitar esta peça em outro projeto.',
     'schema': _schema({'arquivo': {'type': 'string'}}, ['arquivo'])},

    {'name': 'relacoes_uso', 'fn': 'tool_relacoes_uso', 'fonte': 'artefato',
     'description': 'No projeto consultado, a cascata de impacto transitiva: só o que '
                    'quebra ao mudar este arquivo. A resposta traz no topo a contagem por '
                    'nível e lista em páginas; passando do teto, vem só a contagem e você '
                    'pede um "nivel" menor ou uma "pagina".',
     'schema': _schema({'arquivo': {'type': 'string'},
                        'nivel': {'type': 'integer',
                                  'description': 'opcional — lista só este nível da '
                                                 'cascata (2 em diante; o 1 é o que '
                                                 'me_usam lista)'},
                        'pagina': {'type': 'integer',
                                   'description': 'opcional — a página da lista, a partir '
                                                  'de 1'}}, ['arquivo'])},

    {'name': 'eu_uso', 'fn': 'tool_eu_uso', 'fonte': 'artefato',
     'description': 'No projeto consultado, quem este arquivo usa — as dependências '
                    'diretas dele, inclusive as pontes que não são import. É uma das três '
                    'que dizem O QUE MAIS TEM DE VIR JUNTO para reaproveitar esta peça em '
                    'outro projeto.',
     'schema': _schema({'arquivo': {'type': 'string'}}, ['arquivo'])},

    {'name': 'grafo_imports', 'fn': 'tool_grafo_imports', 'fonte': 'artefato',
     'description': 'No projeto consultado, quem importa quem, em partes por pasta. Sem o '
                    'parâmetro "parte" devolve o índice das partes disponíveis, para você '
                    'escolher uma.',
     'schema': _schema({'parte': {'type': 'string',
                                  'description': 'a parte a abrir; sem ela vem o índice '
                                                 'das partes'}})},

    {'name': 'bibliotecas', 'fn': 'tool_bibliotecas', 'fonte': 'artefato',
     'description': 'No projeto consultado, as bibliotecas de terceiros que ele usa; com '
                    '"nome", a ficha de uma. É uma das três que dizem O QUE MAIS TEM DE '
                    'VIR JUNTO: uma peça copiada de lá pode depender de uma biblioteca que '
                    'o projeto de destino não tem.',
     'schema': _schema({'nome': {'type': 'string',
                                 'description': 'a biblioteca a abrir; sem ela vem a '
                                                'lista'}})},

    # ── Medir ────────────────────────────────────────────────────────────────
    {'name': 'arquivos_grandes', 'fn': 'tool_arquivos_grandes', 'fonte': 'vivo',
     'description': 'No projeto consultado, o teto de tokens de um arquivo e os arquivos '
                    'que mais pesam, em tokens e % do teto; um arquivo acima do teto não '
                    'cabe numa leitura só. O parâmetro "parte" escolhe: margem (a conta do '
                    'teto) ou maiores (o ranking); sem ele vêm as duas. Varre o disco na '
                    'hora, então o dado nunca está velho. ⚠️ Aqui o teto vem do parâmetro '
                    '"teto" (padrão 15000), e não da janela configurada no programa.',
     'schema': _schema({'parte': {'type': 'string', 'enum': ['margem', 'maiores'],
                                  'description': 'opcional — margem: a conta do teto; '
                                                 'maiores: os arquivos que mais pesam, em '
                                                 'tokens. Sem ela vêm as duas'},
                        'teto': {'type': 'number',
                                 'description': 'opcional — o teto em tokens (padrão '
                                                '15000)'}})},

    # ── Ler com o recorte do projeto consultado ──────────────────────────────
    # ⚠️ A descrição de cada uma PRECISA dizer que a nativa do assistente NÃO
    # serve aqui. Não é questão de velocidade, como no MCP Mapa do código: as
    # ferramentas nativas do assistente leem a pasta em que ele está aberto, e o
    # projeto consultado é OUTRO. Sem esta frase o modelo tenta o Read e recebe
    # "arquivo não encontrado" sobre um arquivo que existe.
    {'name': 'grep', 'fn': 'tool_grep', 'fonte': 'vivo',
     'description': 'Busca um termo NO CÓDIGO DO PROJETO CONSULTADO. A sua ferramenta Grep '
                    'não serve aqui: ela busca na pasta em que você está aberto, e o '
                    'projeto consultado é outro. Esta respeita o recorte que o usuário '
                    'fez naquele projeto. Use | para buscar mais de um termo de uma vez '
                    '("a|b" acha a ou b). ⚠️ A busca NÃO dobra acento: "funcao" não acha '
                    '"função"; se não achar, a resposta sugere a outra grafia. Com '
                    '"contagem": true vem só o número de ocorrências por arquivo, sem as '
                    'linhas.',
     'schema': _schema({'termo': {'type': 'string',
                                  'description': 'o texto a buscar; "a|b" busca a ou b'},
                        'pasta': {'type': 'string',
                                  'description': 'opcional — restringe a busca a esta pasta'},
                        'palavra_inteira': {'type': 'boolean',
                                            'description': 'opcional, padrão falso. Casa só a '
                                                           'palavra sozinha: "todo" deixa de '
                                                           'achar "todos" e "metodo"'},
                        'diferenciar_maiusculas': {'type': 'boolean',
                                                   'description': 'opcional, padrão falso. '
                                                                  'Respeita maiúscula/'
                                                                  'minúscula: "TODO" deixa '
                                                                  'de achar "todo"'},
                        'contagem': {'type': 'boolean',
                                     'description': 'opcional, padrão falso. Devolve só '
                                                    'quantas vezes o termo aparece, por '
                                                    'arquivo, sem as linhas. Use antes de '
                                                    'mexer num nome, para saber o tamanho '
                                                    'do impacto'}},
                       ['termo'])},

    {'name': 'ler_arquivo', 'fn': 'tool_ler_arquivo', 'fonte': 'vivo',
     'description': 'Lê um arquivo DO PROJETO CONSULTADO, numerado por linha. A sua '
                    'ferramenta Read não serve aqui: ela lê a pasta em que você está '
                    'aberto, e o projeto consultado é outro. Esta recusa o que o usuário '
                    'tirou do escopo naquele projeto.',
     'schema': _schema({'caminho': {'type': 'string'},
                        'linhas': {'type': 'string',
                                   'description': 'opcional — faixa de linhas, ex.: '
                                                  '"40-120"'}},
                       ['caminho'])},

    {'name': 'listar_pasta', 'fn': 'tool_listar_pasta', 'fonte': 'vivo',
     'description': 'Lista o que existe numa pasta DO PROJETO CONSULTADO, sem recursão. A '
                    'sua ferramenta Glob não serve aqui: ela olha a pasta em que você está '
                    'aberto, e o projeto consultado é outro. Passe "." para ver as pastas '
                    'de trabalho daquele projeto.',
     'schema': _schema({'caminho': {'type': 'string'}}, ['caminho'])},
]
