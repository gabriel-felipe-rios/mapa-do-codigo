// ═══════════════════════════════════════════ TEMPLATE: Sub-aba Automação › Painel
// A cobertura das rotinas: quanto do projeto cada uma já cobriu. Saiu de Mapas
// (discussão «Melhorias gerais do programa», D60): «vai sair de mapas e vai para
// automação, que é sobre a rotina, não sobre o código». Lógica em `painel.js`.
//
// O cabeçalho é o mesmo de Pendências (info à esquerda, filete embaixo): as
// sub-abas de Automação são lidas em sequência, e cada uma inventar o próprio
// cabeçalho faria trocar de sub-aba parecer trocar de programa.
document.getElementById('asubtab-painel').innerHTML = `
<div class="agentes-layout pend-layout">
  <div class="pend-header">
    <div class="pend-header-info">
      <span class="pend-title">${t('painel.cobertura_das_rotinas')}</span>
      <span class="pend-sub" id="painel-stat">${t('painel.quanto_do_projeto_cada_rotina')}</span>
    </div>
  </div>
  <div class="painel-corpo" id="painel-container">
    <div class="mapa-placeholder">${t('painel.carregando_painel')}</div>
  </div>
</div>
`;
