// ══════════════════════════════════════════════ TEMPLATE: Card "Espera"
// Markup estático do card da Espera (sub-aba Rotinas). Inserido em
// #agente-grupo-ind — rotinas.js (`_agruparCards`) o realoca para o grupo
// correto (ind/dep) lendo o atributo data-grupo do próprio card.
//
// ⚠️ Ela NÃO é o gatilho, e o texto desta tela é o lugar onde isso fica claro:
// quem vê o que mudou é o Detector. A Espera só segura.
document.getElementById('agente-grupo-ind').insertAdjacentHTML('beforeend', `
  <div class="agente-card" data-agente="espera" data-tipo="det" data-destino="interno" data-grupo="freio" id="agente-espera">
    <button class="agente-card-header agente-card-toggle" id="espera-toggle">
      <div class="agente-title-row">
        <span class="agente-icon">⏱️</span>
        <span class="agente-name">${t('comum.espera')}</span>
        <span class="agente-selos"><span class="agente-selo" title="${t('comum.deterministico_nao_usa_llm')}">⚡</span><span class="agente-selo" title="${t('comum.encanamento_consumido_pelo_proprio_p')}">⚙️</span></span>
        <span class="agente-badge agente-badge-idle" id="espera-badge">${t('espera.desativada')}</span>
        <span class="agente-summary" id="espera-summary"></span>
        <span class="agente-dep-chain">${t('espera.o_freio')}</span>
      </div>
      <p class="agente-desc">${explicacaoDoCard('espera')}</p>
      <span class="agente-chevron" id="espera-chevron">▸</span>
    </button>
    <div class="agente-card-body hidden" id="espera-body">
      <div class="agente-tabs">
        <button class="agente-tab active" id="espera-tab-processar" data-tab="processar">${t('comum.estado')}</button>
      </div>
      <div class="agente-tab-content" id="espera-pane-processar">
        <div class="agente-result-area" id="espera-result-area">
          <div class="agente-result-summary" id="espera-result-summary"></div>
        </div>
        <p class="agente-desc" style="margin-top:10px">
          ${t('espera.nao_roda_sob_demanda_nao')}
        </p>
        <div class="agente-actions">
          <button class="btn btn-muted btn-sm" id="btn-espera-ir-acionamentos" type="button">${t('espera.ver_em_acionamentos')}</button>
        </div>
      </div>
    </div>
  </div>
`);
