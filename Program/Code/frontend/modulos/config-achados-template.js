// ══════════════════════════ Configurações → Achados no código (markup) ══
// Só a casca da categoria. Os cartões são desenhados pelo JS a partir das regras
// gravadas (`config-achados.js`): a lista muda a cada «+ Nova regra».
//
// O que a Análise procura escrito no código: cada regra vira um filtro em Análise
// › Achados no código (discussão «Melhorias gerais do programa», D10). Grava em
// `Internal/config/achados-no-codigo.json` (chave `achados_regras`).
//
// A posição da tag <script> no index.html é a posição no trilho: logo depois de
// «Arquivos que o programa lê», como no preview aceito.

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'achados',
    rotulo: t('comum.achados_no_codigo'),
    // Glifo, nunca emoji (acende e apaga com os vizinhos do trilho).
    icone: '⌖',
    resumo: t('config.achados.o_que_a_analise_procura'),
    conteudo: '<div id="config-achados-corpo"></div>',
    acoes: ('<button class="btn btn-positive" id="btn-save-achados">' + t('config.achados.salvar_achados') + '</button>'),
  });
})();
