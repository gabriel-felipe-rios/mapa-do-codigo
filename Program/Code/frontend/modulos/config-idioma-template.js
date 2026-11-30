// ═══════════════════════════════════ Configurações → Idioma (markup) ══
// Só o markup da categoria. Comportamento em `config-idioma.js`.
//
// A posição da tag <script> deste arquivo no index.html é a posição da
// categoria no trilho: logo depois de Temas, como no preview aceito
// (discussão «Melhorias gerais do programa», D26).
//
// A grade de línguas é DESENHADA PELO JS: lê o que existe em
// `Program/Idiomas/Textos/` — uma língua nova é um `.json` novo, sem tocar em
// código. Sem amostra e sem árvore de onde ficam as traduções: o usuário
// pediu a categoria só com a escolha da língua.
(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'idioma',
    rotulo: t('config.idioma.rotulo'),
    // ⚠️ Glifo, nunca emoji: acende e apaga junto com os vizinhos do trilho.
    icone: '⌘',
    resumo: t('config.idioma.resumo'),
    conteudo: `
      <div class="config-cartao" data-config-busca="idioma lingua lingua traducao language">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.idioma.titulo')}</div>
          <p class="config-cartao-dica">${t('config.idioma.dica')}</p>
        </div>
        <div class="idi-grade" id="idi-grade"></div>
      </div>
`,
    acoes: `<button class="btn btn-positive" id="btn-save-idioma">${t('config.idioma.salvar')}</button>`,
  });
})();
