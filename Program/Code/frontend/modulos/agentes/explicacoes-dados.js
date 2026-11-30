// ═══════════════════════════════════════ AGENTES: O QUE CADA ROTINA É ══
// O que cada rotina é, num lugar só: a tabela de Automação › Explicações e a
// frase de cada card de Automação › Rotinas saem daqui (D29 — "um lugar só
// para manter").
//
// ⚠️ Mudar um texto aqui muda os dois lugares, e é de propósito. Antes a frase
// do card e a explicação da Referência eram escritas duas vezes, e as duas
// cópias divergiam na primeira rotina que mudava de comportamento.
//
// O Visualizar também lê daqui: os grupos (`grupo`), a ordem dos cards dentro
// de cada grupo (a ordem deste arquivo) e o selo de etapas (`etapas`).
//
// Carregado antes dos templates de card e de `referencia-template.js` — os
// dois chamam `explicacaoDoCard` / leem as constantes na hora em que montam.

// Os cinco grupos, na ordem do Visualizar e da tabela de Explicações.
const EXPLICACOES_GRUPOS = [
  { id: 'base',  titulo: t('explicacoes.dados.a_base') },
  { id: 'freio', titulo: t('explicacoes.dados.o_freio_e_a_vez') },
  { id: 't1',    titulo: t('explicacoes.dados.t1_rapido_sem_ia') },
  { id: 't2',    titulo: t('explicacoes.dados.t2_com_ia_para_o') },
  { id: 't3',    titulo: t('explicacoes.dados.t3_com_ia_lento_para') },
];

// `comoRoda` é uma lista porque a Documentação Técnica tem dois jeitos: direto
// no arquivo que cabe, partes + costura no que não cabe.
//   tipo ∈ 'sem-ia' · 'embedding-local' · 'direto' · 'partes-costura'
// `etapas` = número de prompts: 1 roda de uma vez; 2 em partes, e depois a
// costura (D23, D32 — por isso não há um segundo selo).
// `tipo` e `destino` são LISTAS separadas por espaço (uma rotina pode ser
// determinística e com IA ao mesmo tempo): tipo ∈ det · llm; destino ∈ humano ·
// lmstudio · externo · interno. Quem filtra por eles é Acionamentos (os chips
// de Tipo e Destino). O ícone de cada rotina é um SVG (icones-rotinas.js).
const EXPLICACOES_ROTINAS = {
  'detector': {
    grupo: 'base', nome: t('comum.detector'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.ve_o_que_mudou_em'),
    comoRoda: [{ tipo: 'sem-ia', nota: t('explicacoes.dados.com_embedding_local_so_para') }],
    le: t('explicacoes.dados.o_disco_hashes'), quandoRefaz: t('explicacoes.dados.a_cada_mudanca'), etapas: 1,
  },
  'hashes': {
    grupo: 'base', nome: t('comum.hashes'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.guarda_uma_impressao_de_cada'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('explicacoes.dados.o_disco'), quandoRefaz: t('explicacoes.dados.so_os_arquivos_que_mudaram'), etapas: 1,
  },
  'sincronia': {
    grupo: 'base', nome: t('comum.sincronia'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.arquivo_movido_renomeado_ou_apagado'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('comum.detector'), quandoRefaz: t('explicacoes.dados.so_o_que_mudou_de'), etapas: 1,
  },
  'espera': {
    grupo: 'freio', nome: t('comum.espera'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.segura_cada_grupo_ate_o'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('comum.detector'), quandoRefaz: '—', etapas: 1,
  },
  'revezamento': {
    grupo: 'freio', nome: t('comum.revezamento'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.o_modelo_atende_um_de'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: '—', quandoRefaz: '—', etapas: 1,
  },
  'indice-codigo': {
    grupo: 't1', nome: t('comum.indice_do_codigo'), tipo: 'det',
    oQueFaz: t('explicacoes.dados.le_cada_arquivo_de_codigo'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('explicacoes.dados.o_codigo'), quandoRefaz: t('explicacoes.dados.so_os_arquivos_que_mudaram'), etapas: 1,
  },
  'identificadores': {
    grupo: 't1', nome: t('comum.indice_de_identificadores'), tipo: 'det', destino: 'humano externo',
    oQueFaz: t('explicacoes.dados.todo_nome_que_vive_em'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('explicacoes.dados.indice_do_codigo_codigo'), quandoRefaz: t('explicacoes.dados.tudo_a_cada_volta'), etapas: 1,
  },
  'grafo-imports': {
    grupo: 't1', nome: t('comum.grafo_de_imports'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.quem_importa_quem'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('explicacoes.dados.o_codigo'), quandoRefaz: t('explicacoes.dados.tudo_a_cada_volta'), etapas: 1,
  },
  'bibliotecas': {
    grupo: 't1', nome: t('comum.bibliotecas'), tipo: 'det', destino: 'humano',
    oQueFaz: t('explicacoes.dados.o_que_o_projeto_usa'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('explicacoes.dados.o_codigo'), quandoRefaz: t('explicacoes.dados.le_so_os_arquivos_que'), etapas: 1,
  },
  'comentarios': {
    grupo: 't1', nome: t('comum.comentarios'), tipo: 'det', destino: 'humano',
    oQueFaz: t('explicacoes.dados.a_prosa_que_voce_escreveu'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('explicacoes.dados.o_codigo'), quandoRefaz: t('explicacoes.dados.so_os_arquivos_que_mudaram'), etapas: 1,
  },
  'doc-tecnica': {
    grupo: 't2', nome: t('comum.documentacao_tecnica'), tipo: 'det llm', destino: 'lmstudio externo',
    oQueFaz: t('explicacoes.dados.por_arquivo_a_sintese_o'),
    comoRoda: [{ tipo: 'direto', nota: t('explicacoes.dados.1_chamada_por_arquivo_que') },
               { tipo: 'partes-costura', nota: t('explicacoes.dados.so_no_arquivo_que_nao') }],
    le: t('explicacoes.dados.codigo_simbolos_identificadores'),
    quandoRefaz: t('explicacoes.dados.sintese_atribuicoes_e_termos_a'),
    etapas: 2,
  },
  'indice-navegacao': {
    grupo: 't2', nome: t('comum.indice_de_navegacao'), tipo: 'det', destino: t('explicacoes.dados.humano_lmstudio_externo'),
    oQueFaz: t('explicacoes.dados.uma_linha_por_arquivo_recolhe'),
    comoRoda: [{ tipo: 'sem-ia' }],
    le: t('comum.documentacao_tecnica'), quandoRefaz: t('explicacoes.dados.tudo_a_cada_volta'), etapas: 1,
  },
  'glossario': {
    grupo: 't2', nome: t('comum.glossario'), tipo: 'llm', destino: 'lmstudio externo',
    oQueFaz: t('explicacoes.dados.os_termos_proprios_do_projeto'),
    comoRoda: [{ tipo: 'direto', nota: t('explicacoes.dados.1_chamada_por_termo_novo') }],
    le: t('comum.documentacao_tecnica'), quandoRefaz: t('explicacoes.dados.so_o_termo_que_mudou'), etapas: 1,
  },
  'pipeline': {
    grupo: 't2', nome: t('comum.pipeline'), tipo: 'det llm', destino: 'humano lmstudio',
    oQueFaz: t('explicacoes.dados.narra_o_fluxo_de_execucao'),
    comoRoda: [{ tipo: 'direto', nota: t('explicacoes.dados.1_chamada_por_cadeia_com') }],
    le: t('explicacoes.dados.indice_do_codigo_codigo'), quandoRefaz: t('explicacoes.dados.so_os_passos_cujos_arquivos'), etapas: 1,
  },
  'resumo-pastas': {
    grupo: 't3', nome: t('comum.resumo_de_pastas'), tipo: 'llm', destino: 'humano lmstudio',
    oQueFaz: t('explicacoes.dados.o_papel_de_cada_pasta'),
    comoRoda: [{ tipo: 'partes-costura', nota: t('explicacoes.dados.1_chamada_por_pasta_que') }],
    le: t('comum.documentacao_tecnica'), quandoRefaz: t('explicacoes.dados.so_a_pasta_que_mudou'), etapas: 2,
  },
  'embedding': {
    grupo: 't3', nome: t('comum.embedding_semantico'), tipo: 'det', destino: 'interno',
    oQueFaz: t('explicacoes.dados.transforma_os_textos_em_numeros'),
    comoRoda: [{ tipo: 'embedding-local', nota: t('explicacoes.dados.1_por_pedaco_de_texto') }],
    le: t('explicacoes.dados.doc_tecnica_resumo_de_pastas'), quandoRefaz: t('explicacoes.dados.so_o_pedaco_que_mudou'), etapas: 1,
  },
};

// O rótulo de cada tipo de «Como roda», o mesmo nas duas telas.
const EXPLICACOES_TIPOS = {
  'sem-ia':          t('explicacoes.dados.sem_ia'),
  'embedding-local': t('explicacoes.dados.embedding_local'),
  'direto':          t('explicacoes.dados.direto'),
  'partes-costura':  t('explicacoes.dados.partes_costura'),
};

// A frase do card de Automação › Rotinas: a coluna «O que faz» e o link que
// abre a sub-aba Explicações (o clique é delegado em `execucao/rotinas.js`).
function explicacaoDoCard(id) {
  const r = EXPLICACOES_ROTINAS[id];
  const frase = r ? r.oQueFaz : '';
  return `${frase} <a href="#" class="agente-desc-link" data-ir-explicacoes>${t('explicacoes.dados.detalhes_em_explicacoes')}</a>`;
}
