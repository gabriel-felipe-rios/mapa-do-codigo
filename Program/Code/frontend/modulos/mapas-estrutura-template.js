// ══════════════════════════════════════════════ TEMPLATE: Mapas › Estrutura
// Markup da aba "Estrutura" de Mapas: a árvore do projeto, em duas variantes
// (indexada / completa) trocadas por um alternador. Era o par de sub-abas
// "Resumo indexado" e "Resumo completo" de Projeto.
// Carrega logo depois de mapas-template.js, que cria o #mapa-estrutura.
//
// As duas variantes são a MESMA tela, byte a byte — o que muda é só o conjunto
// de dados que as alimenta (ver resumo.js). Por isso o markup delas sai de uma
// função só: duas cópias divergiriam na primeira manutenção.
//
// ⚠️ Os ids de dentro do painel (stat-folders-indexado, resumo-depth-completo,
// btn-resumo-indexado-expand-all…) são os de sempre: resumo.js e
// resumo-extensoes.js os procuram por nome. A classe do painel é
// `estrutura-painel` e NÃO `subtab-content`, porque `_resetSubAbas()`
// (navegacao.js) mexe em todo `.subtab-content` do documento.
function _resumoPainel(chave, titulo) {
  const ativo = chave === 'indexado';
  return `
  <div class="estrutura-painel ${ativo ? 'active' : 'hidden'}" id="subtab-resumo-${chave}">
    <div class="stats-strip">
      <div class="stat-cell">
        <span class="stat-label">${t('comum.pastas')}</span>
        <span class="stat-value" id="stat-folders-${chave}">—</span>
      </div>
      <div class="stat-cell">
        <span class="stat-label">${t('comum.arquivos')}</span>
        <span class="stat-value" id="stat-files-${chave}">—</span>
      </div>
      <div class="stat-cell">
        <span class="stat-label">${t('mapas.estrutura.linhas_de_codigo')}</span>
        <span class="stat-value" id="stat-lines-${chave}">—</span>
      </div>
      <div class="stat-cell stat-cell--grow">
        <span class="stat-label">${t('comum.linguagens')}</span>
        <div class="lang-chips" id="stat-langs-${chave}"><span class="stat-vazio">—</span></div>
      </div>
      <!-- Dropdown informativo (ver Padrões de interface → Componentes). A lista
           de extensões é longa demais para a faixa, então fica atrás de um
           clique — mas os números já vêm prontos da mesma varredura. -->
      <div class="stat-cell">
        <div class="ctx-inicial-wrap" id="resumo-ext-wrap-${chave}">
          <button class="btn-ctx-inicial" type="button" id="btn-resumo-ext-${chave}">${t('mapas.estrutura.extensoes')}</button>
          <div class="ctx-inicial-panel ctx-inicial-panel--abaixo ctx-inicial-panel--direita resumo-ext-panel hidden"
               id="resumo-ext-panel-${chave}"></div>
        </div>
      </div>
    </div>

    <div class="resumo-arvore-painel">
      <div class="arvp-barra">
        <div class="mapa-toggle" title="${titulo}">
          <button class="mapa-toggle-btn${ativo ? ' active' : ''}" data-resumo="indexado">${t('mapas.estrutura.estrutura_indexada')}</button>
          <button class="mapa-toggle-btn${ativo ? '' : ' active'}" data-resumo="completo">${t('mapas.estrutura.estrutura_completa')}</button>
        </div>
        <label class="resumo-opcao" for="resumo-colunas-${chave}"
               title="${t('mapas.estrutura.preenche_a_largura_da_tela')}">
          <input type="checkbox" id="resumo-colunas-${chave}" checked>
          <span>${t('mapas.estrutura.colunas')}</span>
        </label>
        <label class="resumo-profundidade" for="resumo-depth-${chave}">
          <span class="resumo-profundidade-rotulo">${t('mapas.estrutura.profundidade')}</span>
          <input type="range" class="resumo-depth-slider" id="resumo-depth-${chave}"
                 min="1" max="4" value="4" disabled>
          <span class="resumo-profundidade-valor" id="resumo-depth-val-${chave}">4</span>
        </label>
        <button class="btn-icon" id="btn-resumo-${chave}-expand-all"   title="${t('comum.expandir_tudo')}">⊞</button>
        <button class="btn-icon" id="btn-resumo-${chave}-collapse-all" title="${t('comum.retrair_tudo')}">⊟</button>
      </div>
      <!-- Dois elementos de propósito: quem rola é o de fora, quem se divide em
           colunas é o de dentro. Juntos num elemento só, a altura fixa do
           scroller faria as colunas transbordarem para a direita em vez de o
           conteúdo crescer para baixo. -->
      <div class="resumo-arvore-scroll" id="resumo-arvore-scroll-${chave}">
        <div class="arvore-pastas--colunas" id="resumo-arvore-${chave}"></div>
      </div>
    </div>
  </div>`;
}

document.getElementById('mapa-estrutura').innerHTML = `
  ${_resumoPainel('indexado', t('mapas.estrutura.estrutura_indexada'))}
  ${_resumoPainel('completo', t('mapas.estrutura.estrutura_completa'))}
`;

// Alternador: mostra o painel de uma variante e esconde o da outra. Nenhum dado
// é recarregado — os dois painéis já foram preenchidos por loadSummary().
document.getElementById('mapa-estrutura').addEventListener('click', e => {
  const btn = e.target.closest('[data-resumo]');
  if (!btn) return;
  const alvo = btn.dataset.resumo;
  ['indexado', 'completo'].forEach(chave => {
    const painel = document.getElementById('subtab-resumo-' + chave);
    painel.classList.toggle('active', chave === alvo);
    painel.classList.toggle('hidden', chave !== alvo);
  });
});
