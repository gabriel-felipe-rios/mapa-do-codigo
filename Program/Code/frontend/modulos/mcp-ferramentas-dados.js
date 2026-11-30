// ══════════════════════════════════════════ DADOS: exemplos das ferramentas MCP ══
// As conversas de exemplo da aba MCP → Ferramentas e → Partes (D41, D45, D46).
// Tudo aqui é teórico: uma simulação do que a IA pediria e do que o servidor
// responderia, só para aquela ferramenta. O que é fixo do catálogo (comando, grupo,
// base, retorna, quando usar, quando não usar) vem de `catalogo_ferramentas_mcp`,
// e não é repetido aqui.
//
// Cada entrada guarda só: `nota`, `passos`, `partes` e `erro`. Quem edita o
// catálogo não precisa mexer neste arquivo.

const MCP_ARQ = 'Program/Code/frontend/modulos/mapas-hotspots.js';
const mcpPasso = (name, args, responde) => ({pede: {name, arguments: args}, responde});

const MCP_EXEMPLOS = {
  onde_esta: {
    passos: [mcpPasso('onde_esta', {nome: 'carregar_dados'}, 'carregar_dados (função)\nProgram/Code/backend/modulos/dados.py:42')],
    erro: {pede: {name: 'onde_esta', arguments: {nome: 'carregarDados'}},
           responde: 'Não existe carregarDados. O mais próximo é carregar_dados (função). É esse que você quer?', log: 'sem resultado'}
  },

  busca_semantica: {
    nota: t('mcp.ferramentas.dados.devolve_candidatos_nao_a_resposta'),
    passos: [mcpPasso('busca_semantica', {descricao: 'dicionário de tokens por arquivo', tipo: 'resumo-pastas'},
      'Candidatos em resumo-pastas:\n- Program/Code/frontend/modulos/mapas-hotspots.js (0,72)\nConfirme o nome com onde_esta.')],
    erro: {pede: {name: 'busca_semantica', arguments: {descricao: 'gráfico de pizza'}},
           responde: 'Nenhum candidato com semelhança suficiente. Tente um termo do código com grep.', log: 'sem resultado'}
  },

  glossario: {
    passos: [mcpPasso('glossario', {termo: 'pipeline'}, 'pipeline · a ordem em que as coisas rodam, em áreas e blocos')],
    erro: {pede: {name: 'glossario', arguments: {termo: 'Histórico de pedidos'}},
           responde: 'Não existe verbete para "Histórico de pedidos".\nO mais próximo é histórico. É esse que você quer?\nTópicos: Tela (16), Processo (16), …', log: 'sem resultado'}
  },

  doc_tecnica: {
    nota: t('mcp.ferramentas.dados.pode_pedir_uma_ou_mais'),
    partes: {
      sintese: {nome: 'Síntese', oque: 'o que o arquivo faz, em uma ou duas frases',
        passos: [mcpPasso('doc_tecnica', {ler: {[MCP_ARQ]: 'sintese'}}, 'Monta o mapa de hotspots da aba Mapas: ranqueia os arquivos por tokens e desenha os mais pesados.')]},
      atribuicoes: {nome: 'Atribuições', oque: 'as tarefas que o arquivo cumpre, uma por linha',
        passos: [mcpPasso('doc_tecnica', {ler: {[MCP_ARQ]: 'atribuicoes'}}, '- ranquear arquivos por tokens\n- desenhar o mapa\n- expor _hotspotsTopo para a aba')]},
      metadados: {nome: 'Metadados', oque: 'tamanho, linhas e data em que foi gerado',
        passos: [mcpPasso('doc_tecnica', {ler: {[MCP_ARQ]: 'metadados'}}, 'linhas: 118 · tokens: 1.240 · gerado em 2026-10-19')]},
      termos: {nome: 'Termos', oque: 'as palavras próprias usadas no arquivo',
        passos: [mcpPasso('doc_tecnica', {ler: {[MCP_ARQ]: 'termos'}}, 'hotspot · arquivo com muitos tokens em relação ao teto')]},
      simbolos: {nome: 'Símbolos', oque: 'funções e variáveis definidas, com a linha',
        passos: [mcpPasso('doc_tecnica', {ler: {[MCP_ARQ]: 'simbolos'}}, '_hotspotsTopo (função) · linha 14\nrenderMapa (função) · linha 40')]},
      conexoes: {nome: 'Conexões', oque: 'com quais arquivos ele conversa',
        passos: [mcpPasso('doc_tecnica', {ler: {[MCP_ARQ]: 'conexoes'}}, 'usa: dados.js, cores.js\nusado por: aba-mapas.js')]}
    },
    erro: {pede: {name: 'doc_tecnica', arguments: {ler: {'Program/Code/frontend/mapas-hotspots.js': 'sintese'}}},
           responde: 'Não existe Program/Code/frontend/mapas-hotspots.js. O mais próximo é Program/Code/frontend/modulos/mapas-hotspots.js. É esse que você quer?', log: 'sem resultado'}
  },

  comentarios: {
    passos: [mcpPasso('comentarios', {arquivo: MCP_ARQ}, 'linha 3 · "Teto de tokens é de propósito: não subir"\nlinha 27 · "Ordenação estável: a aba depende disso"')],
    erro: {pede: {name: 'comentarios', arguments: {arquivo: 'Program/Code/frontend/modulos/cores.js'}},
           responde: 'Nenhum comentário neste arquivo. Ele pode não ter, ou pode não ter sido indexado.', log: 'sem resultado'}
  },

  io: {
    partes: {
      le: {nome: 'Lê', oque: 'as operações que só consultam o disco: ler, listar, verificar',
        passos: [mcpPasso('io', {arquivo: 'Program/Code/backend/logs.py', parte: 'le'}, 'linha 58 · lê Program/Internal/config.json')]},
      grava: {nome: 'Grava', oque: 'as operações que mudam o disco: escrever, criar, deletar',
        passos: [mcpPasso('io', {arquivo: 'Program/Code/backend/logs.py', parte: 'grava'}, 'linha 72 · grava Program/Internal/logs/mcp/')]}
    },
    erro: {pede: {name: 'io', arguments: {arquivo: 'Code/backend/modulos/mcp_log.py'}},
           responde: 'Não existe Code/backend/modulos/mcp_log.py.\nO mais próximo é Program/Code/backend/modulos/mcp_log.py.\nÉ esse que você quer? Se sim, chame de novo com esse caminho.', log: 'sem resultado'}
  },

  resumo_pastas: {
    nota: t('mcp.ferramentas.dados.uma_pasta_e_uma_parte'),
    partes: {
      papel: {nome: 'Papel', oque: 'para que serve a pasta, em uma frase',
        passos: [mcpPasso('resumo_pastas', {ler: {'Program/Code/frontend/modulos': 'papel'}}, 'Guarda os módulos de tela da aba Mapas. Cada um desenha uma vista.')]},
      arquivos: {nome: 'Arquivos', oque: 'os arquivos da pasta',
        passos: [mcpPasso('resumo_pastas', {ler: {'Program/Code/frontend/modulos': 'arquivos'}}, 'mapas-hotspots.js · matriz.js · dispersao.js …')]},
      simbolos: {nome: 'Símbolos', oque: 'os nomes definidos na pasta',
        passos: [mcpPasso('resumo_pastas', {ler: {'Program/Code/frontend/modulos': 'simbolos'}}, 'renderMapa · _hotspotsTopo · desenhaMatriz')]},
      internas: {nome: 'Internas', oque: 'quem conversa só dentro da própria pasta',
        passos: [mcpPasso('resumo_pastas', {ler: {'Program/Code/frontend/modulos': 'internas'}}, 'matriz.js → cores.js (mesma pasta)')]},
      externas: {nome: 'Externas', oque: 'quem conversa com outras pastas',
        passos: [mcpPasso('resumo_pastas', {ler: {'Program/Code/frontend/modulos': 'externas'}}, 'mapas-hotspots.js → backend/api/dados')]},
      tudo: {nome: 'Tudo', oque: 'todas as partes acima, numa resposta só',
        passos: [mcpPasso('resumo_pastas', {ler: {'Program/Code/frontend/modulos': 'tudo'}}, 'papel + arquivos + símbolos + internas + externas')]}
    },
    erro: {pede: {name: 'resumo_pastas', arguments: {ler: {'Program/Code/frontend/modulo': 'papel'}}},
           responde: 'Não existe Program/Code/frontend/modulo. O mais próximo é Program/Code/frontend/modulos. É esse que você quer?', log: 'sem resultado'}
  },

  me_usam: {
    passos: [mcpPasso('me_usam', {arquivo: MCP_ARQ}, 'usado por:\n- Program/Code/frontend/aba-mapas.js (chama renderMapa)\n- Program/Code/frontend/tela-principal.js (usa _hotspotsTopo)')],
    erro: {pede: {name: 'me_usam', arguments: {arquivo: 'Program/Code/frontend/mapas-hotspots.js'}},
           responde: 'Não existe Program/Code/frontend/mapas-hotspots.js. O mais próximo é Program/Code/frontend/modulos/mapas-hotspots.js. É esse que você quer?', log: 'sem resultado'}
  },

  eu_uso: {
    passos: [mcpPasso('eu_uso', {arquivo: 'Program/Code/frontend/aba-mapas.js'}, 'depende de:\n- Program/Code/frontend/modulos/mapas-hotspots.js (chama _hotspotsTopo)\n- Program/Code/frontend/dados.js (lê a matriz)')],
    erro: {pede: {name: 'eu_uso', arguments: {arquivo: 'Program/Code/aba-mapas.js'}},
           responde: 'Não existe Program/Code/aba-mapas.js. O mais próximo é Program/Code/frontend/aba-mapas.js. É esse que você quer?', log: 'sem resultado'}
  },

  relacoes_uso: {
    passos: [mcpPasso('relacoes_uso', {arquivo: MCP_ARQ}, 'Quebra se mudar, em cascata:\n1 · aba-mapas.js (chama renderMapa)\n2 · tela-principal.js (usa aba-mapas.js)')],
    erro: {pede: {name: 'relacoes_uso', arguments: {arquivo: 'mapas-hotspots.js'}},
           responde: 'Não existe mapas-hotspots.js. O mais próximo é Program/Code/frontend/modulos/mapas-hotspots.js. É esse que você quer?', log: 'sem resultado'}
  },

  grafo_imports: {
    nota: t('mcp.ferramentas.dados.uma_pasta_por_vez'),
    partes: {
      lista: {nome: 'Lista das partes', oque: 'as pastas que têm um desenho de imports, para escolher uma',
        passos: [mcpPasso('grafo_imports', {}, 'Partes disponíveis:\n- Program/Code/frontend\n- Program/Code/backend\nPeça uma com parte="Program/Code/frontend".')]},
      frontend: {nome: 'Pasta frontend', oque: 'de onde para onde vão os imports',
        passos: [mcpPasso('grafo_imports', {parte: 'Program/Code/frontend'}, 'frontend/modulos → frontend (12 imports)\nfrontend → backend/api (3 imports)')]},
      backend: {nome: 'Pasta backend', oque: 'de onde para onde vão os imports',
        passos: [mcpPasso('grafo_imports', {parte: 'Program/Code/backend'}, 'backend/api → backend/modulos (7 imports)')]}
    },
    erro: {pede: {name: 'grafo_imports', arguments: {parte: 'Program/Code/fronted'}},
           responde: 'Não existe Program/Code/fronted. O mais próximo é Program/Code/frontend. É esse que você quer?', log: 'sem resultado'}
  },

  grep: {
    passos: [mcpPasso('grep', {termo: 'matriz-busca', pasta: 'Program/Code/frontend/modulos'}, '3 ocorrências em 3 arquivos:\n- matriz.js:12\n- dispersao.js:40\n- aba-mapas.js:8')],
    erro: {pede: {name: 'grep', arguments: {termo: 'histórico'}},
           responde: 'Nenhuma ocorrência de "histórico". O grep é literal: não ignora acento. O mais próximo é "historico", sem acento. É esse que você quer?', log: 'sem resultado'}
  },

  ler_arquivo: {
    passos: [mcpPasso('ler_arquivo', {caminho: MCP_ARQ}, '(118 linhas. Mostrando as primeiras 40)\n1 │ // Hotspots: arquivos com mais tokens que o teto')],
    erro: {pede: {name: 'ler_arquivo', arguments: {caminho: 'Arquivos/mapas-antigo.js'}},
           responde: 'Fora das pastas de trabalho. Use um caminho a partir de Program/Code/.', log: 'erro'}
  },

  listar_pasta: {
    passos: [mcpPasso('listar_pasta', {caminho: 'Program/Code/frontend/modulos'}, '12 itens:\nmapas-hotspots.js\nmatriz.js\ndispersao.js\n…')],
    erro: {pede: {name: 'listar_pasta', arguments: {caminho: 'Program/Code/frontend/modulo'}},
           responde: 'Não existe Program/Code/frontend/modulo. O mais próximo é Program/Code/frontend/modulos. É esse que você quer?', log: 'sem resultado'}
  },

  arquivos_grandes: {
    partes: {
      margem: {nome: 'Margem usada', oque: 'a conta do teto: janela, resposta reservada e margem',
        passos: [mcpPasso('arquivos_grandes', {parte: 'margem'}, 'Margem usada: janela de 65.240 tokens − resposta reservada 8.000 − margem de 20% (13.048) = 44.192 tokens por arquivo.\nUm arquivo passa do teto quando o texto dele não cabe nessa sobra numa só chamada de agente.\nNenhum arquivo passa do teto.')]},
      maiores: {nome: 'Os maiores', oque: 'os arquivos que mais pesam, em tokens, com % do teto',
        passos: [mcpPasso('arquivos_grandes', {parte: 'maiores'}, 'Os 2 maiores, em tokens, com % do teto de 44.192:\n1. Program/Code/frontend/modulos/mapas-hotspots.js · 38.900 tokens · 88% do teto · 841 linhas\n2. Program/Code/frontend/modulos/matriz.js · 21.300 tokens · 48% do teto · 512 linhas')]}
    },
    erro: {pede: {name: 'arquivos_grandes', arguments: {parte: 'maior'}},
           responde: 'Erro na chamada de arquivos_grandes: a parte "maior" não existe. Partes: margem, maiores.\nExemplo de chamada certa: arquivos_grandes(parte: "maiores").', log: 'erro'}
  },

  bibliotecas: {
    passos: [mcpPasso('bibliotecas', {}, 'Já existem no projeto:\n- tiktoken (contar tokens)\n- uma biblioteca de gráficos')],
    erro: {pede: {name: 'bibliotecas', arguments: {nome: 'tiktok'}},
           responde: 'Não existe biblioteca chamada "tiktok". Chame esta ferramenta sem parâmetro para ver a lista.', log: 'sem resultado'}
  },

  indice_navegacao: {
    nota: t('mcp.ferramentas.dados.resposta_grande_a_ia_pede'),
    partes: {
      topo: {nome: 'Pastas de topo', oque: 'as pastas principais, com quantos arquivos',
        passos: [mcpPasso('indice_navegacao', {}, 'Pastas de topo, com quantos arquivos:\n- Program/Code/backend · 31\n- Program/Code/frontend · 58\nPeça uma com parte="Program/Code/frontend".')]},
      pasta: {nome: 'Uma pasta', oque: 'o conteúdo de uma pasta, com uma frase por arquivo',
        passos: [mcpPasso('indice_navegacao', {parte: 'Program/Code/frontend'}, 'Program/Code/frontend\n- modulos/mapas-hotspots.js · monta o mapa de hotspots\n- modulos/matriz.js · desenha a matriz\n… (58 arquivos)')]}
    },
    erro: {pede: {name: 'indice_navegacao', arguments: {parte: 'Program/Code/fronted'}},
           responde: 'Não existe Program/Code/fronted. O mais próximo é Program/Code/frontend. É esse que você quer?', log: 'sem resultado'}
  },

  pipeline: {
    nota: t('mcp.ferramentas.dados.responde_em_niveis_cada_resposta'),
    partes: {
      visao: {nome: 'Visão geral', oque: 'as áreas do programa',
        passos: [mcpPasso('pipeline', {}, 'Áreas:\nA1 · Mapas (4 blocos)\nA2 · Coleta (3 blocos)\nPeça uma com parte="A1".')]},
      area: {nome: 'Área', oque: 'os blocos de uma área',
        passos: [mcpPasso('pipeline', {parte: 'A1'}, 'A1 · Mapas\nB1 · Matriz\nB2 · Hotspots\nPeça um bloco com parte="B2".')]},
      bloco: {nome: 'Bloco', oque: 'as cadeias de um bloco',
        passos: [mcpPasso('pipeline', {parte: 'B2'}, 'B2 · Hotspots\nC1 · ranquear por tokens → mapas-hotspots.js\nPeça uma cadeia com parte="C1".')]},
      cadeia: {nome: 'Cadeia', oque: 'os passos de uma cadeia, em ordem',
        passos: [mcpPasso('pipeline', {parte: 'C1'}, 'C1 · ranquear por tokens\n1. lê resumo_pastas\n2. ordena por tokens\n3. entrega ao mapa')]},
      filtro: {nome: 'Cadeias de um arquivo', oque: 'as cadeias que passam por um arquivo',
        passos: [mcpPasso('pipeline', {filtro: MCP_ARQ}, 'Cadeias que passam por mapas-hotspots.js: C1')]}
    },
    erro: {pede: {name: 'pipeline', arguments: {parte: 'Z9'}},
           responde: 'Não existe a área ou o bloco Z9. Áreas: A1 a A6. Peça a visão geral, sem parte.', log: 'erro'}
  }
};
