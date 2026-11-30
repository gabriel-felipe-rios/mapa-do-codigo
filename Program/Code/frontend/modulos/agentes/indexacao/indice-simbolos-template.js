// ═══════════════════════════════════════════ TEMPLATE: Card "Índice do código"
// Markup estático do card da rotina Índice do código (sub-aba Rotinas).
// Inserido em #agente-grupo-ind — rotinas.js (`_agruparCards`) o realoca para
// o grupo correto (ind/dep) lendo o atributo data-grupo do próprio card.
document.getElementById('agente-grupo-ind').insertAdjacentHTML('beforeend', `
  <div class="agente-card" data-agente="indice-codigo" data-tipo="det" data-grupo="ind" id="agente-indice-codigo">
    <button class="agente-card-header agente-card-toggle" id="indice-codigo-toggle">
      <div class="agente-title-row">
        <span class="agente-icon">🏷️</span>
        <span class="agente-name">${t('comum.indice_do_codigo')}</span>
        <span class="agente-selos"><span class="agente-selo" title="${t('comum.deterministico_nao_usa_llm')}">⚡</span></span>
        <span class="agente-badge agente-badge-idle" id="indice-codigo-badge">${t('comum.pronto')}</span>
        <span class="agente-summary" id="indice-codigo-summary"></span>
        <span class="agente-dep-chain">${t('comum.independente')}</span>
      </div>
      <p class="agente-desc">${explicacaoDoCard('indice-codigo')}</p>
      <span class="agente-chevron" id="indice-codigo-chevron">▸</span>
    </button>
    <div class="agente-card-body hidden" id="indice-codigo-body">
      <div class="agente-actions">
        <button class="btn btn-positive btn-sm" id="btn-run-indice-codigo" data-trava-ia="rotinas" data-trava-ia-qualquer-dono>${t('indice.simbolos.atualizar_indice')}</button>
      </div>
      <div id="indice-codigo-progress-area" class="agente-progress-area hidden">
        <span id="indice-codigo-progress-label" class="agente-progress-label">${t('indice.simbolos.lendo_os_simbolos')}</span>
      </div>
      <div id="indice-codigo-result-area" class="agente-result-area hidden">
        <div class="agente-result-summary" id="indice-codigo-result-summary"></div>
      </div>
    </div>
  </div>
`);
