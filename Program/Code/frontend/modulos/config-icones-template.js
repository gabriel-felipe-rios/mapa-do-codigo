// ══════════════════════════ Configurações → Ícones de arquivo (markup) ══
// Só a casca da categoria. As três abas são desenhadas por `config-icones.js`.
//
// Discussão «Ícones de arquivo e de pasta» (D13, D17): o que o usuário troca vai
// para `Internal/config/icones-de-arquivos-e-pastas.json`, por cima do pacote de
// fábrica (`Assets/icons/`), que nunca é gravado.
//
// A posição da tag <script> no index.html é a posição no trilho: entre
// Temas/Idioma e «Arquivos que o programa lê».

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'icones',
    rotulo: t('config.icones.icones_de_arquivo'),
    // Glifo, nunca emoji (acende e apaga com os vizinhos do trilho).
    icone: '◈',
    resumo: t('config.icones.resumo'),
    conteudo: '<div id="config-icones-corpo"></div>',
    acoes: ('<button class="btn btn-positive" id="btn-save-icones">' + t('config.icones.salvar') + '</button>'),
  });
})();
