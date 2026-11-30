// ═════════════════════ TEMPLATE: Sub-aba Automação › Log do LM Studio ══
// O que cada rotina com IA mandou ao modelo local e o que ele devolveu. A
// lógica mora em lm-log.js; a gravação, em backend/modulos/agentes/lm_log.py.
//
// Desenho aprovado no Preview (função R.lmlog): cabeçalho com a bolinha do
// LM Studio, faixa de cinco números, a caixa «Na vez / Esperando», a barra de
// busca e chips, e a lista de chamadas que abre em duas colunas. Os números e
// textos do preview eram exemplo; os da tela vêm de `get_lm_log`.
//
// ⚠️ Este arquivo inteiro é um template literal: sem crases em comentário de
// HTML, ou a string fecha e derruba o programa.
document.getElementById('asubtab-lmlog').innerHTML = `
<div class="agentes-layout">
  <div class="mcp-tela">
    <div class="mcp-cab">
      <div>
        <h2>${t('lm.log.log_do_lm_studio')}</h2>
        <div class="mcp-sub">${t('lm.log.cada_chamada_que_uma_rotina')}</div>
      </div>
      <span class="lm-estado fora" id="lm-conexao">${t('lm.log.lm_studio')}</span>
    </div>

    <div class="stats-strip">
      <div class="stat-cell"><span class="stat-label">${t('lm.log.chamadas_hoje')}</span><span class="stat-value" id="lm-st-chamadas">—</span></div>
      <div class="stat-cell"><span class="stat-label">${t('comum.erros')}</span><span class="stat-value" id="lm-st-erros" style="color:var(--red)">—</span></div>
      <div class="stat-cell"><span class="stat-label">${t('lm.log.tempo_medio')}</span><span class="stat-value" id="lm-st-tempo">—</span></div>
      <div class="stat-cell"><span class="stat-label">${t('comum.tokens')}</span><span class="stat-value" id="lm-st-tokens">—</span></div>
      <div class="stat-cell"><span class="stat-label">${t('lm.log.na_vez_agora')}</span><span class="stat-value" id="lm-st-vez" style="font-size:15px;color:var(--teal)">—</span></div>
    </div>

    <div class="lm-info" id="lm-vez"></div>

    <div class="mcp-barra">
      <input class="busca" id="lm-busca" placeholder="${t('lm.log.buscar_por_arquivo_termo_ou')}">
      <span id="lm-chips-rotina"></span>
      <span class="espaco"></span>
      <button class="mcp-chip on" type="button" data-lm-estado="todos">${t('comum.todos')}</button>
      <button class="mcp-chip" type="button" data-lm-estado="ok">${t('lm.log.so_ok')}</button>
      <button class="mcp-chip" type="button" data-lm-estado="erro">${t('comum.so_erros')}</button>
      <button class="mcp-chip" type="button" data-lm-estado="refeito">${t('lm.log.refeitas_em_partes')}</button>
      <button class="btn btn-muted btn-sm" type="button" id="lm-limpar">${t('lm.log.limpar_historico')}</button>
    </div>

    <div class="mcp-log" id="lm-lista"></div>
  </div>
</div>
`;
