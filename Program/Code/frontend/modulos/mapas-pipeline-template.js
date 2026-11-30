// ══════════════════════════════════════ TEMPLATE: Mapas › Pipeline
// Markup estático do mapa "Pipeline" (aba Mapas): as sub-abas "Leituras" e
// "Mapa em níveis", e as 5 leituras dentro da primeira. Até 2026-09 era a
// sub-aba Assistente › Visualizar pipeline; saiu de lá porque só desenha —
// não conversa com modelo nenhum (D57, D58).
//
// As 5 leituras são cinco desenhos do que a rotina Pipeline já gravou
// (`_niveis.json`), montados pelo programa. NENHUM controle desta tela chama o
// modelo: quem roda a rotina Pipeline é o card dela na aba Automação › Rotinas,
// e só. Ver a nota em `mapas-pipeline.js`.

// Os pictogramas dos botões de leitura. Ficam aqui, e não no módulo de ajuda,
// porque são markup: o template precisa deles no instante em que carrega, e o
// módulo de comportamento só existe depois.
const VP_PICTOGRAMAS = {
  trilho: `<svg width="15" height="12" aria-hidden="true"><circle cx="3" cy="2" r="2" fill="currentColor"/><circle cx="3" cy="10" r="2" fill="currentColor"/><line x1="3" y1="2" x2="3" y2="10" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="1" width="7" height="2" rx="1" fill="currentColor" opacity=".7"/><rect x="8" y="9" width="7" height="2" rx="1" fill="currentColor" opacity=".7"/></svg>`,
  sequencia: `<svg width="15" height="12" aria-hidden="true"><line x1="2" y1="0" x2="2" y2="12" stroke="currentColor" stroke-dasharray="2 2"/><line x1="13" y1="0" x2="13" y2="12" stroke="currentColor" stroke-dasharray="2 2"/><path d="M2 4 H11" stroke="currentColor" stroke-width="1.4"/><path d="M11 2 l3 2 -3 2z" fill="currentColor"/><path d="M13 9 H4" stroke="currentColor" stroke-width="1.4"/><path d="M4 7 l-3 2 3 2z" fill="currentColor"/></svg>`,
  cadeias: `<svg width="15" height="12" aria-hidden="true"><circle cx="2.5" cy="2.5" r="2" fill="currentColor"/><line x1="5" y1="2.5" x2="10" y2="2.5" stroke="currentColor" stroke-width="1.3"/><circle cx="12.5" cy="2.5" r="2" fill="currentColor"/><circle cx="2.5" cy="9.5" r="2" fill="currentColor" opacity=".6"/><line x1="5" y1="9.5" x2="10" y2="9.5" stroke="currentColor" stroke-width="1.3" opacity=".6"/><circle cx="12.5" cy="9.5" r="2" fill="currentColor" opacity=".6"/></svg>`,
  quadro: `<svg width="15" height="12" aria-hidden="true"><rect x="0" y="0" width="4" height="12" rx="1" fill="currentColor" opacity=".85"/><rect x="5.5" y="0" width="4" height="8" rx="1" fill="currentColor" opacity=".6"/><rect x="11" y="0" width="4" height="10" rx="1" fill="currentColor" opacity=".75"/></svg>`,
  markdown: `<svg width="15" height="12" aria-hidden="true"><rect x="0" y="0" width="15" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M3 9 V4 l2.3 3 L7.6 4 v5" stroke="currentColor" fill="none" stroke-width="1.2"/><path d="M10.6 4 v4 M9.2 6.6 L10.6 8.4 L12 6.6" stroke="currentColor" fill="none" stroke-width="1.2"/></svg>`,
};

// Duas sub-abas: "Mapa em níveis" (abre primeiro) e "Leituras" (as 5 de sempre, que
// só leem). O markup do mapa vem de `mapas-pipeline-niveis-template.js`, dentro de
// #vp-sub-niveis. O painel #mapa-pipeline nasce em `mapas-template.js`, que carrega
// antes deste.
document.getElementById('mapa-pipeline').innerHTML = `
  <div class="agentes-subtabs-bar" id="vp-subabas" data-taborder-group="pipeline_subtabs"
       data-taborder-label="${t('tab.order.sub_abas_do_pipeline')}" data-taborder-parent="mapa-pipeline">
    <button class="agentes-subtab-btn active" data-vpsub="vp-sub-niveis">${t('mapas.pipeline.mapa_em_niveis')}</button>
    <button class="agentes-subtab-btn" data-vpsub="vp-sub-leituras">${t('mapas.pipeline.leituras')}</button>
  </div>

  <div class="agentes-subtab-content active" id="vp-sub-niveis"></div>

  <div class="agentes-subtab-content" id="vp-sub-leituras">
  <div class="vp-layout">

    <!-- Os quatro números: Ligações é o que o arquivo não traz pronto. 199 passos
         podem ser 118 pares distintos ou 199, e é isso que diz o tamanho real do
         fluxo. -->
    <div class="vp-titulo" id="vp-titulo"></div>
    <div class="vp-titulo-sub" id="vp-titulo-sub"></div>

    <!-- Barra só de leitura: ↻ Recarregar relê o que a rotina gravou e não gasta
         nada. Quem roda a rotina Pipeline é o card dela em Automação › Rotinas. -->
    <div class="vp-barra">
      <div class="mapa-toggle vp-leituras" id="vp-leitura-toggle">
        <button class="mapa-toggle-btn active" data-leitura="trilho"    title="${t('mapas.pipeline.o_que_acontece_passo_a')}">${t('mapas.pipeline.trilho_numerado', [VP_PICTOGRAMAS.trilho])}</button>
        <button class="mapa-toggle-btn"        data-leitura="sequencia" title="${t('mapas.pipeline.quem_chama_quem_e_em')}">${VP_PICTOGRAMAS.sequencia}${t('mapas.pipeline.leitura.sequencia')}</button>
        <button class="mapa-toggle-btn"        data-leitura="cadeias"   title="${t('mapas.pipeline.o_que_cada_fluxo_faz')}">${VP_PICTOGRAMAS.cadeias}${t('comum.cadeias')}</button>
        <button class="mapa-toggle-btn"        data-leitura="quadro"    title="${t('mapas.pipeline.o_que_acontece_em_cada')}">${VP_PICTOGRAMAS.quadro}${t('mapas.pipeline.leitura.quadro_por_fase')}</button>
        <button class="mapa-toggle-btn"        data-leitura="markdown"  title="${t('mapas.pipeline.o_texto_completo_como_esta')}">${VP_PICTOGRAMAS.markdown}Markdown</button>
      </div>

      <button class="ajuda-btn" type="button" id="vp-ajuda-leitura" data-ajuda="" data-icone-rotina="info" data-icone-tam="20" title="${t('comum.o_que_e_isto')}" aria-label="${t('comum.o_que_e_isto')}"></button>

      <span class="vp-barra-sep"></span>

      <label class="vp-busca">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="5" cy="5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7.8 7.8 L11 11" stroke="currentColor" stroke-width="1.4"/></svg>
        <input id="vp-busca" placeholder="${t('mapas.pipeline.filtrar_arquivo')}" />
      </label>

      <span class="vp-barra-espaco"></span>
      <span class="vp-gerado" id="vp-gerado"></span>
      <div class="vp-metricas" id="vp-metricas"></div>

      <button class="btn btn-muted btn-sm"   id="btn-vp-recarregar" title="${t('mapas.pipeline.rele_o_que_a_rotina')}">${t('mapas.pipeline.recarregar')}</button>
      <button class="btn btn-utility btn-sm" id="btn-vp-ajuda" title="${t('mapas.pipeline.o_que_cada_leitura_mostra')}">${t('mapas.pipeline.como_ler')}</button>
    </div>

    <!-- Texto de tamanho variável não fica ENTRE controles: fica embaixo, com a
         altura já reservada, senão os botões dançam a cada mensagem. -->
    <p id="vp-status" class="vp-status"></p>

    <!-- «Nome — pergunta»: a pergunta que a leitura da vez responde. -->

    <div class="vp-palco" id="vp-palco">
      <aside class="vp-trilha" id="vp-trilha"></aside>
      <div class="vp-viewport" id="vp-viewport">
        <div id="vp-area"></div>
      </div>
    </div>

    <div class="vp-md hidden" id="vp-md">
      <div class="vp-md-barra">
        <span class="vp-md-caminho" id="vp-md-caminho"></span>
        <span class="vp-md-tamanho" id="vp-md-tamanho"></span>
        <button class="btn btn-muted btn-sm" id="btn-vp-copiar">${t('mapas.pipeline.copiar')}</button>
      </div>
      <div class="vp-md-corpo">
        <div class="vp-md-gutter" id="vp-md-gutter"></div>
        <div class="vp-md-texto" id="vp-md-texto"></div>
      </div>
    </div>

  </div>
  </div>
`;

// O modal vai no <body>, como os demais do projeto: `.modal-overlay` é
// `position: fixed`, e deixá-lo dentro da sub-aba o faria sumir junto com ela.
document.body.insertAdjacentHTML('beforeend', `
  <div id="modal-vp-ajuda" class="modal-overlay hidden">
    <div class="modal modal-prompt vp-ajuda">
      <div class="modal-prompt-header">
        <h3>${t('mapas.pipeline.como_ler_cada_leitura')}</h3>
        <button class="btn btn-muted btn-sm" id="btn-vp-ajuda-fechar">${t('comum.fechar')}</button>
      </div>
      <div class="vp-ajuda-corpo" id="vp-ajuda-corpo"></div>
    </div>
  </div>
`);
