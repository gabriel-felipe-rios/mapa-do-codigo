// ══════════════════════════════════════════════ TEMPLATE: aba MCP ══
// Markup da aba «MCP», a última da tela principal (depois de Configurações): para
// ver o que o assistente externo pediu ao servidor MCP deste programa, o que o
// servidor respondeu (D21, D23, D130). A explicação (Como funciona · Ferramentas ·
// Partes) mudou para Explicações › MCP (discussão «Ícones de arquivo e de pasta», D15).
// Escreve no `#ptab-mcp` que o `index.html` criou; a lógica está em `mcp.js`.
//
// Só os Pedidos (o log), sem barra de sub-abas.
//
// Não é a aba Trabalhos/Quadro (essa saiu na Fase 01): aqui só há leitura.
document.getElementById('ptab-mcp').innerHTML = `
  <div class="mcp-tela mcpx-escopo">
    <div class="stats-strip" id="mcp-faixa">
      <div class="stat-cell"><span class="stat-label">${t('mcp.pedidos_hoje')}</span><span class="stat-value" id="mcp-n-pedidos">0</span></div>
      <div class="stat-cell"><span class="stat-label">${t('comum.erros')}</span><span class="stat-value" id="mcp-n-erros" style="color:var(--red)">0</span></div>
      <div class="stat-cell"><span class="stat-label">${t('mcp.tempo_medio')}</span><span class="stat-value" id="mcp-n-ms">${t('mcp.0_ms')}</span></div>
      <div class="stat-cell"><span class="stat-label">${t('mcp.tokens_enviados_a_ia_hoje')}</span><span class="stat-value" id="mcp-n-tokens">0</span></div>
      <div class="stat-cell"><span class="stat-label">${t('mcp.mais_usada')}</span><span class="stat-value" id="mcp-n-usada" style="font-size:16px;color:var(--teal)">—</span></div>
      <div class="stat-cell"><span class="stat-label">${t('comum.projeto')}</span><span class="stat-value" id="mcp-n-projeto" style="font-size:16px">—</span></div>
      <span class="mcpx-estado" id="mcp-estado">${t('mcp.nenhum_pedido_nos_ultimos_5')}</span>
    </div>
    <div id="mcp-pedidos"></div>
  </div>
`;
