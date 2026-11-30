// ════════════════════════════════════════════ ORIGENS DAS NOTIFICAÇÕES ══
//
// Só dado. Duas tabelas, e nenhuma lógica:
//
//   NOTIFICACAO_ORIGENS            — as sete origens, na ordem em que a
//                                    categoria "Notificações" as desenha.
//   NOTIFICACAO_ORIGEM_POR_ARQUIVO — de que origem é cada módulo do frontend.
//
// ⚠️ Este arquivo é separado do `notificacoes.js` de propósito: ele muda
// quando um módulo NASCE ou TROCA DE ABA, e o outro muda quando a regra de
// mostrar ou calar muda. São duas vidas diferentes, e juntá-las faria quem
// acrescenta um módulo novo ter de ler a lógica do filtro para achar a linha.
//
// A chave é o caminho a partir de `modulos/`, não o nome do arquivo: existem
// dois `duplicados.js` no projeto (`duplicados.js` e
// `agentes/indexacao/duplicados.js`), e o nome sozinho os confundiria.

// A ordem daqui é a ordem na tela. `tela` vira o subtítulo que agrupa as
// linhas — sem ele, sete linhas seguidas viram uma parede.
const NOTIFICACAO_ORIGENS = [
  { chave: 'projetos',      rotulo: t('comum.projetos'),            tela: t('notificacoes.origens.fora_do_projeto') },
  { chave: 'arquivos',      rotulo: t('comum.arquivos'),            tela: t('notificacoes.origens.fora_do_projeto') },
  { chave: 'configuracoes', rotulo: t('comum.configuracoes'),       tela: t('notificacoes.origens.fora_do_projeto') },


  { chave: 'automacao',     rotulo: t('comum.automacao'),           tela: t('notificacoes.origens.abas_do_projeto') },
  { chave: 'documentacao',  rotulo: t('notificacoes.origens.documentacao'),        tela: t('notificacoes.origens.abas_do_projeto') },
  { chave: 'mapas',         rotulo: t('notificacoes.origens.mapas_e_workspace'),   tela: t('notificacoes.origens.abas_do_projeto') },
  { chave: 'pipeline',      rotulo: t('notificacoes.origens.mapas_pipeline'),    tela: t('notificacoes.origens.abas_do_projeto') },
];

// ⚠️ Módulo que não está aqui NÃO é erro: a notificação dele simplesmente
// aparece sempre, que é o comportamento que o programa sempre teve. Só entra
// nesta tabela o módulo cuja aba é certa — chutar a aba de um arquivo ambíguo
// calaria o aviso errado, e o usuário não teria como descobrir onde.
const NOTIFICACAO_ORIGEM_POR_ARQUIVO = {
  // ── Fora do projeto ─────────────────────────────────────────────────────
  'projetos.js':                                  'projetos',
  'projeto-template.js':                          'projetos',
  'preparar.js':                                  'projetos',
  'preparar-template.js':                         'projetos',
  'drag-drop.js':                                 'projetos',
  'modais.js':                                    'projetos',

  'arquivos.js':                                  'arquivos',
  'arquivos-crud.js':                             'arquivos',
  'arquivos-preview.js':                          'arquivos',
  'arquivos-template.js':                         'arquivos',
  'arquivos-hooks.js':                            'arquivos',

  // `limites.js` e `tab-order.js` são telas DA aba
  // Configurações, mesmo sem o prefixo `config-`.
  'config-arquivos-lidos-codigo.js':              'configuracoes',
  'config-arquivos-lidos-nunca.js':               'configuracoes',
  'config-arquivos-lidos-quem.js':                'configuracoes',
  'config-busca.js':                              'configuracoes',
  'config-categorias.js':                         'configuracoes',
  'config-extensoes.js':                          'configuracoes',
  'config-mcp.js':                                'configuracoes',
  'config-notificacoes.js':                       'configuracoes',
  'config-preparar.js':                           'configuracoes',
  'config-arquivos.js':                           'configuracoes',
  'config-render.js':                             'configuracoes',
  'config-tema.js':                               'configuracoes',
  'config-template.js':                           'configuracoes',
  'limites.js':                                   'configuracoes',
  'tab-order.js':                                 'configuracoes',

  'mapas-pipeline.js':                            'pipeline',
  'mapas-pipeline-ajuda.js':                      'pipeline',
  'mapas-pipeline-dados.js':                      'pipeline',
  'mapas-pipeline-listas.js':                     'pipeline',
  'mapas-pipeline-markdown.js':                   'pipeline',
  'mapas-pipeline-pecas.js':                      'pipeline',
  'mapas-pipeline-sequencia.js':                  'pipeline',
  'mapas-pipeline-template.js':                   'pipeline',
  'mapas-pipeline-trilha.js':                     'pipeline',
  'mapas-pipeline-niveis.js':                     'pipeline',
  'mapas-pipeline-niveis-arvore.js':              'pipeline',
  'mapas-pipeline-niveis-camera.js':              'pipeline',
  'mapas-pipeline-niveis-desenho.js':             'pipeline',
  'mapas-pipeline-niveis-geometria.js':           'pipeline',
  'mapas-pipeline-niveis-paineis.js':             'pipeline',
  'mapas-pipeline-niveis-template.js':            'pipeline',

  // ── Abas do projeto ─────────────────────────────────────────────────────
  // A Automação é a aba que mais avisa sozinha: além dos acionamentos, toda
  // rotina de documentação e de indexação termina avisando por aqui.
  'agentes/automacao/acionamentos.js':                     'automacao',
  'agentes/automacao/acionamentos-template.js':            'automacao',
  'agentes/automacao/detector.js':                         'automacao',
  'agentes/automacao/detector-template.js':                'automacao',
  'agentes/automacao/painel.js':                           'automacao',
  'agentes/automacao/painel-template.js':                  'automacao',
  'agentes/automacao/espera.js':                           'automacao',
  'agentes/automacao/espera-template.js':                  'automacao',
  'agentes/automacao/revezamento-template.js':             'automacao',
  'agentes/automacao/revezamento.js':                      'automacao',
  'agentes/automacao/visualizar-acionamentos.js':          'automacao',
  'agentes/automacao/visualizar-acionamentos-desenho.js':  'automacao',
  'agentes/automacao/visualizar-template.js':              'automacao',
  'agentes/documentacao/documentacao-tecnica.js':          'automacao',
  'agentes/documentacao/documentacao-tecnica-template.js': 'automacao',
  'agentes/documentacao/rotinas-comum.js':                 'automacao',
  'agentes/documentacao/resumo-pastas.js':                 'automacao',
  'agentes/documentacao/resumo-pastas-template.js':        'automacao',
  'agentes/indexacao/bibliotecas.js':                      'automacao',
  'agentes/indexacao/comentarios.js':                      'automacao',
  'agentes/indexacao/glossario.js':                        'automacao',
  'agentes/indexacao/grafo-imports.js':                    'automacao',
  'agentes/indexacao/hashes.js':                           'automacao',
  'agentes/indexacao/identificadores.js':                  'automacao',
  'agentes/indexacao/indice-simbolos.js':                  'automacao',
  'agentes/indexacao/indice-navegacao.js':                 'automacao',
  'agentes/indexacao/pipeline.js':                         'automacao',
  'agentes/sincronia/sincronia.js':                        'automacao',
  'agentes/embedding.js':                                  'automacao',
  'agentes/execucao/rotinas.js':                           'automacao',


  'documentacao.js':                              'documentacao',
  'documentacao-template.js':                     'documentacao',

  'mapas.js':                                     'mapas',
  'mapas-dispersao.js':                           'mapas',
  'mapas-hierarquia.js':                          'mapas',
  'mapas-hotspots.js':                            'mapas',
  'mapas-matriz.js':                              'mapas',
  'mapas-matriz-io.js':                           'mapas',
  'mapas-proporcao.js':                           'mapas',
  'mapas-template.js':                            'mapas',
  'navegacao.js':                                 'mapas',
  'workspace.js':                                 'mapas',
  'contexto.js':                                  'mapas',
  'relacoes.js':                                  'mapas',
  'resumo.js':                                    'mapas',
  'resumo-extensoes.js':                          'mapas',
  'arvore-pastas.js':                             'mapas',
  'busca-arvore.js':                              'mapas',
};
