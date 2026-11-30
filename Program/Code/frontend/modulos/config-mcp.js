// ═════════════════════════════ ABA: CONFIGURAÇÕES — Servidor MCP ══
// Lê e grava os campos que `config-mcp-template.js` desenha. O markup mora lá,
// o comportamento mora aqui — o mesmo par dos outros `config-*`.
//
// Gêmeo de `config-ferramentas.js`, e de propósito: os valores vivem em
// `settings.json` (não entre os limites, cujo `save_limites` faz
// `max(1, int(valor))` e destruiria qualquer coisa que não fosse número), e a
// gravação passa por `save_settings_parcial`.
//
// ⚠️ O processo do servidor MCP instancia a `Api` inteira
// (`servidor.py::_bootstrap_api`) e lê o `settings.json` sozinho. Estes limites
// NÃO precisam viajar por argumento de linha de comando como o `--enabled` dos
// toggles — e o processo relê o `settings.json` a cada chamada (`_mcp_limite` →
// `load_settings`), então um limite salvo aqui vale na próxima ferramenta
// chamada, na mesma sessão. O que só muda na sessão seguinte é a lista de
// ferramentas ligadas (o `--enabled`), que mora em Arquivos → MCPs.

// O padrão de fábrica vem do backend, nunca digitado aqui.
let _cmcpPadroes = null;

function _cmcpCampos() {
  return CONFIG_MCP_GRUPOS.flatMap(g => g.campos);
}

function _cmcpGrampear(campo, valor) {
  const v = parseInt(valor, 10);
  if (isNaN(v)) return _cmcpPadroes[campo.chave];
  return Math.max(campo.min, Math.min(v, campo.max));
}

async function initMcpConfig() {
  if (!_cmcpPadroes) {
    const p = await window.pywebview.api.padroes_do_mcp();
    if (!p || !p.success) return;
    _cmcpPadroes = p.padroes;
  }

  const r = await window.pywebview.api.load_settings();
  const s = (r && r.settings) || {};

  _cmcpCampos().forEach(campo => {
    const el = document.getElementById(`cmcp-${campo.chave}`);
    if (!el) return;
    el.value = _cmcpGrampear(campo, s[campo.chave] ?? _cmcpPadroes[campo.chave]);
  });

  const selFrescor = document.getElementById('cmcp-mcp_aviso_frescor');
  if (selFrescor) selFrescor.value = s.mcp_aviso_frescor ?? _cmcpPadroes.mcp_aviso_frescor;
  const chkGlossario = document.getElementById('cmcp-mcp_glossario_topicos_vazios');
  if (chkGlossario) chkGlossario.checked = s.mcp_glossario_topicos_vazios ?? _cmcpPadroes.mcp_glossario_topicos_vazios;

  // O log de pedidos: as mesmas três chaves que a aba MCP grava.
  const lr = await window.pywebview.api.get_mcp_resumo();
  const lc = (lr && lr.config) || { guardar: true, dias: 7 };
  const g = document.getElementById('cmcp-log-guardar');
  if (g) g.checked = lc.guardar;
  const d = document.getElementById('cmcp-log-dias');
  if (d) d.value = String(lc.dias || 0);

  const btn = document.getElementById('btn-save-mcp');
  if (btn && !btn._wired) {
    btn._wired = true;
    btn.addEventListener('click', salvarMcpConfig);
  }
}

async function salvarMcpConfig() {
  const patch = {};
  for (const campo of _cmcpCampos()) {
    const el = document.getElementById(`cmcp-${campo.chave}`);
    if (!el) continue;
    const v = _cmcpGrampear(campo, el.value);
    el.value = v;                   // devolve o valor grampeado para a tela
    patch[campo.chave] = v;
  }
  const selFrescor = document.getElementById('cmcp-mcp_aviso_frescor');
  if (selFrescor) patch.mcp_aviso_frescor = selFrescor.value;
  const chkGlossario = document.getElementById('cmcp-mcp_glossario_topicos_vazios');
  if (chkGlossario) patch.mcp_glossario_topicos_vazios = chkGlossario.checked;
  const logGuardar = document.getElementById('cmcp-log-guardar');
  if (logGuardar) {
    patch.mcp_log_guardar = logGuardar.checked;
    patch.mcp_log_dias = parseInt(document.getElementById('cmcp-log-dias').value, 10) || 0;
  }
  const r = await window.pywebview.api.save_settings_parcial(patch);
  if (r && r.success) {
    // O `appSettings` em memória é atualizado JUNTO — sem isto a próxima tela
    // que gravasse reverteria a mudança em silêncio.
    appSettings = Object.assign({}, appSettings, patch);
    showToast(t('config.mcp.servidores_mcp_salvos_os_limites'));
  } else {
    showToast(t('config.mcp.erro_ao_salvar_os_servidores'), true);
  }
}
