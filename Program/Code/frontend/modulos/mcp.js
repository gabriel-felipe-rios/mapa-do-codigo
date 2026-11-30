// ════════════════════════════════════════════════════ ABA: MCP ══
// A última aba da tela principal: o que o assistente externo pediu ao servidor MCP
// deste programa e o que o servidor respondeu (D21, D23, D130). Só leitura. O
// servidor grava cada pedido em `Program/Internal/logs/mcp/AAAA-MM-DD.jsonl`
// (`mcp_log.py`) e esta aba lê o mesmo arquivo — o servidor é outro processo.
//
// Enquanto a aba está à vista, repinta a cada 5 s só a faixa de números e a lista
// (a barra de filtros não é refeita, senão a caixa de busca perderia o foco).
//
// Quatro sub-abas: Pedidos (o log, aqui) e Como funciona · Ferramentas · Partes
// (a explicação, em `mcp-explica.js` e `mcp-ferramentas.js`).

let _mcpGrupos = null;           // {grupos: [[nome, [ferramentas]]], funcoes: {ferramenta: [[chave, rótulo]]}}
let _mcpTimer = null;
let _mcpAbertos = new Set();     // pedidos abertos, por «dia hora índice»
let _mcpProjetos = [];
let _mcpConfig = { guardar: true, dias: 7 };
const _mcpFiltros = { busca: '', grupo: '', ferramenta: '', funcao: '', projeto: '', so_erros: false, so_vazios: false };

function _mcpEsc(tt) {
  return escapeHtml(tt == null ? '' : String(tt));
}

async function initMcpTab() {
  const raiz = document.getElementById('ptab-mcp');
  if (!raiz) return;
  if (!raiz.dataset.mcpLigado) {
    raiz.dataset.mcpLigado = '1';
    raiz.addEventListener('click', _mcpClique);
    raiz.addEventListener('change', _mcpMudou);
    raiz.addEventListener('input', ev => {
      if (ev.target.id === 'mcp-busca') { _mcpFiltros.busca = ev.target.value; _mcpAtualizarLista(); }
    });
  }
  if (!_mcpGrupos) {
    const g = await window.pywebview.api.get_mcp_grupos();
    if (g && g.success) _mcpGrupos = g;
    else _mcpGrupos = { grupos: [], funcoes: {} };
  }
  await _mcpAtualizar(true);
  clearInterval(_mcpTimer);
  _mcpTimer = setInterval(() => {
    // Para sozinho quando a aba deixa de estar à vista.
    if (!raiz.classList.contains('active')) { clearInterval(_mcpTimer); _mcpTimer = null; return; }
    _mcpAtualizar(false);
  }, 5000);
}

// Faixa de números + pastilha + (re)desenho. `refazerBarra`: a barra de filtros também.
async function _mcpAtualizar(refazerBarra) {
  const r = await window.pywebview.api.get_mcp_resumo();
  if (r && r.success) {
    _mcpConfig = r.config || _mcpConfig;
    document.getElementById('mcp-n-pedidos').textContent = r.pedidos_hoje;
    document.getElementById('mcp-n-erros').textContent = r.erros_hoje;
    document.getElementById('mcp-n-ms').textContent = `${r.tempo_medio_ms} ms`;
    document.getElementById('mcp-n-tokens').textContent = (r.tokens_enviados_hoje || 0).toLocaleString(LINGUA_DA_TELA);
    document.getElementById('mcp-n-usada').textContent = r.mais_usada;
    document.getElementById('mcp-n-projeto').textContent = r.projeto_atual;
    const est = document.getElementById('mcp-estado');
    est.className = `mcpx-estado${r.conectado ? ' ok' : ''}`;
    est.textContent = r.conectado ? t('mcp.servidor_ligado_assistente_externo_c') : t('mcp.nenhum_pedido_nos_ultimos_5');
  }
  await _mcpAtualizarLista(refazerBarra);
}

async function _mcpAtualizarLista(refazerBarra) {
  const r = await window.pywebview.api.get_mcp_log({ ..._mcpFiltros });
  const alvo = document.getElementById('mcp-pedidos');
  if (!r || !r.success) {
    alvo.innerHTML = ('<div class="tree-error">' + t('mcp.nao_foi_possivel_ler_o') + '</div>');
    return;
  }
  _mcpConfig = r.config || _mcpConfig;
  const mudouProjetos = JSON.stringify(r.projetos) !== JSON.stringify(_mcpProjetos);
  _mcpProjetos = r.projetos;
  if (refazerBarra || mudouProjetos || !document.getElementById('mcp-barra')) {
    alvo.innerHTML = `<div id="mcp-barra"></div><div class="mcpx-cabec"><div></div><div>${t('mcp.data_e_hora')}</div><div>${t('comum.projeto')}</div><div>${t('mcp.pedido')}</div><div class="dir">${t('mcp.tempo')}</div><div class="dir">${t('mcp.tokens_enviados')}</div><div class="dir">${t('comum.estado')}</div></div><div class="mcp-log" id="mcp-lista"></div>`;
    document.getElementById('mcp-barra').outerHTML = _mcpBarra();
  }
  document.getElementById('mcp-lista').innerHTML = r.linhas.length
    ? r.linhas.map(_mcpLinha).join('')
    : ('<div class="tree-loading">' + t('mcp.nenhum_pedido_com_essa_combinacao') + '</div>');
  _mcpLinhasAtuais = r.linhas;
}
let _mcpLinhasAtuais = [];

function _mcpBarra() {
  const f = _mcpFiltros;
  const grupos = _mcpGrupos.grupos;
  const grupo = grupos.find(g => g[0] === f.grupo);
  const funcoes = f.ferramenta ? (_mcpGrupos.funcoes[f.ferramenta] || null) : null;
  const opcao = (v, rot, atual) => `<option value="${_mcpEsc(v)}"${atual === v ? ' selected' : ''}>${_mcpEsc(rot)}</option>`;
  const chip = (id, rot, on) => `<button class="mcp-chip${on ? ' on' : ''}" type="button" data-mcp="${id}">${rot}</button>`;
  const nenhum = !f.so_erros && !f.so_vazios;
  return `<div class="mcp-barra" id="mcp-barra">
    <select class="mcp-caixa" id="mcp-projeto"><option value="">${t('mcp.todos_os_projetos')}</option>${_mcpProjetos.map(p => opcao(p, p, f.projeto)).join('')}</select>
    <select class="mcp-caixa" id="mcp-grupo">
      <option value=""${f.grupo ? '' : ' selected'}>${t('mcp.escolha_um_grupo')}</option>${grupos.map(g => opcao(g[0], g[2] || g[0], f.grupo)).join('')}</select>
    <select class="mcp-caixa${grupo ? '' : ' vazia'}" id="mcp-ferramenta"${grupo ? '' : ' disabled'}>
      <option value="">${grupo ? t('mcp.todas_do_grupo') : t('mcp.escolha_um_grupo_antes')}</option>${(grupo ? grupo[1] : []).map(tt => opcao(tt, tt, f.ferramenta)).join('')}</select>
    <select class="mcp-caixa${funcoes ? '' : ' vazia'}" id="mcp-funcao"${funcoes ? '' : ' disabled'}>
      <option value="">${funcoes ? t('mcp.todas_as_funcoes') : t('mcp.sem_funcoes_nesta_ferramenta')}</option>${(funcoes || []).map(p => opcao(p[0], p[1], f.funcao)).join('')}</select>
    <input class="busca" id="mcp-busca" placeholder="${t('mcp.buscar_por_ferramenta_arquivo_ou')}" value="${_mcpEsc(f.busca)}">
    ${chip('todos', t('comum.todos'), nenhum)}${chip('erros', t('comum.so_erros'), f.so_erros)}${chip('vazios', t('mcp.sem_resultado'), f.so_vazios)}
    <span style="flex:1"></span>
    <label class="mcp-sw${_mcpConfig.guardar ? ' on' : ''}" data-mcp="guardar">${t('mcp.guardar_pedidos')}</label>
    <select id="mcp-dias">${[[7, t('mcp.manter_7_dias')], [30, t('mcp.manter_30_dias')], [0, t('mcp.nao_manter')]].map(([v, n]) =>
      `<option value="${v}"${_mcpConfig.dias === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
    <button class="btn btn-negative btn-sm" type="button" data-mcp="limpar">${t('mcp.limpar_historico')}</button>
  </div>`;
}

// O registro guarda o dia (AAAA-MM-DD) e a hora (HH:MM:SS) em campos separados; a tela mostra dia/mês/ano e a hora.
function _mcpDataHora(p) {
  const [ano, mes, dia] = String(p.dia || '').split('-');
  return dia ? `${dia}/${mes}/${ano} ${p.hora}` : p.hora;
}

function _mcpLinha(p, i) {
  const chave = `${p.dia} ${p.hora} ${i}`;
  const aberto = _mcpAbertos.has(chave);
  const nome = p.ferramenta || p.metodo;
  const tokens = p.tokens_resposta == null ? '—' : Number(p.tokens_resposta).toLocaleString(LINGUA_DA_TELA);
  const estado = p.estado === 'erro' ? '<span class="mcp-st erro">' + t('lsp.rotulo.erro') + '</span>'
    : p.estado === 'vazio' ? ('<span class="mcp-st vel">' + t('comum.sem_resultado') + '</span>')
    : '<span class="mcp-st ok">OK</span>';
  const tokensIA = p.tokens_pedido == null ? '' : ` ${t('mcp.tokens', [Number(p.tokens_pedido).toLocaleString(LINGUA_DA_TELA)])}`;
  const tokensMCP = p.tokens_resposta == null ? '' : ` ${t('mcp.tokens', [Number(p.tokens_resposta).toLocaleString(LINGUA_DA_TELA)])}`;
  const cortado = p.cortado ? `<span class="mcp-st vel">${_mcpEsc(p.cortado)}</span><button class="btn btn-muted btn-xs" type="button" data-mcp="tudo|${i}">${t('mcp.ver_tudo')}</button>` : '';
  return `<div class="mcp-grupo${aberto ? ' open' : ''}">
    <div class="mcp-grupo-h" data-mcp="abrir|${_mcpEsc(chave)}"><span class="seta">${aberto ? '▾' : '▸'}</span>
      <span class="hora">${_mcpEsc(_mcpDataHora(p))}</span><span class="mcp-proj">${_mcpEsc(p.projeto)}</span>
      <span class="res"><span class="nome">${_mcpEsc(nome)}</span> · ${_mcpEsc(p.resumo)}</span>
      <span class="ms dir">${p.ms} ms</span><span class="tok dir">${tokens}</span>${estado}</div>
    <div class="mcp-corpo">
      <div class="mcp-col"><div class="rot">${t('mcp.a_ia_mandou', [tokensIA])}</div><pre>${_mcpEsc(p.enviado)}</pre>
        <div class="mcp-acoes"><button class="btn btn-muted btn-xs" type="button" data-mcp="copiar|${i}|enviado">${t('mcp.copiar')}</button></div></div>
      <div class="mcp-col"><div class="rot">${t('mcp.o_mcp_respondeu', [tokensMCP])}</div><pre>${_mcpEsc(p.recebido)}</pre>
        <div class="mcp-acoes">${cortado}<button class="btn btn-muted btn-xs" type="button" data-mcp="copiar|${i}|recebido">${t('mcp.copiar')}</button></div></div>
    </div></div>`;
}

async function _mcpClique(ev) {
  const alvo = ev.target.closest('[data-mcp]');
  if (!alvo) return;
  const [acao, a, b] = alvo.dataset.mcp.split('|');
  if (acao === 'abrir') {
    if (_mcpAbertos.has(a)) _mcpAbertos.delete(a); else _mcpAbertos.add(a);
    alvo.parentElement.classList.toggle('open');
    alvo.querySelector('.seta').textContent = _mcpAbertos.has(a) ? '▾' : '▸';
  } else if (acao === 'copiar') {
    copiarContexto(_mcpLinhasAtuais[+a][b] || '', t('mcp.copiado'));
  } else if (acao === 'tudo') {
    _mcpVerTudo(_mcpLinhasAtuais[+a]);
  } else if (acao === 'todos') {
    _mcpFiltros.so_erros = false; _mcpFiltros.so_vazios = false; _mcpAtualizar(true);
  } else if (acao === 'erros') {
    _mcpFiltros.so_erros = !_mcpFiltros.so_erros; _mcpFiltros.so_vazios = false; _mcpAtualizar(true);
  } else if (acao === 'vazios') {
    _mcpFiltros.so_vazios = !_mcpFiltros.so_vazios; _mcpFiltros.so_erros = false; _mcpAtualizar(true);
  } else if (acao === 'guardar') {
    ev.preventDefault();
    _mcpConfig = { ..._mcpConfig, [acao]: !_mcpConfig[acao] };
    await _mcpSalvarConfig();
  } else if (acao === 'limpar') {
    await _mcpLimpar();
  }
}

// A lixeira do histórico: confirma no modal padrão, dizendo o que se perde. Não usa o `confirm()`
// nativo, que sai como caixa genérica do WebView2. Depois de apagar, a notificação diz o que aconteceu.
async function _mcpLimpar() {
  const ok = await perguntarNaModal({
    title: t('mcp.apagar_o_historico_do_mcp'),
    confirmLabel: t('mcp.apagar_historico'),
    bodyHtml: `<div class="modal-body-text">${t('mcp.isto_apaga_os_pedidos_guardados')}</div>`,
  });
  if (!ok) return;
  const r = await window.pywebview.api.limpar_mcp_log();
  if (!r || !r.success) { showToast((r && r.error) || t('mcp.nao_deu_para_apagar_o'), true); return; }
  _mcpAbertos.clear();
  showToast(t('mcp.historico_do_mcp_apagado'));
  _mcpAtualizar(true);
}

async function _mcpSalvarConfig() {
  const r = await window.pywebview.api.salvar_config_mcp_log(_mcpConfig);
  if (r && r.success) _mcpConfig = r.config;
  _mcpAtualizar(true);
}

async function _mcpMudou(ev) {
  const id = ev.target.id;
  if (id === 'mcp-grupo') { _mcpFiltros.grupo = ev.target.value; _mcpFiltros.ferramenta = ''; _mcpFiltros.funcao = ''; }
  else if (id === 'mcp-ferramenta') { _mcpFiltros.ferramenta = ev.target.value; _mcpFiltros.funcao = ''; }
  else if (id === 'mcp-funcao') _mcpFiltros.funcao = ev.target.value;
  else if (id === 'mcp-projeto') _mcpFiltros.projeto = ev.target.value;
  else if (id === 'mcp-dias') {
    _mcpConfig = { ..._mcpConfig, dias: parseInt(ev.target.value, 10) };
    await _mcpSalvarConfig();
    return;
  } else return;
  _mcpAtualizar(true);
}

// O texto inteiro que está gravado (que já é o texto cortado em 8 KB) num painel simples.
function _mcpVerTudo(p) {
  const fundo = document.createElement('div');
  fundo.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:32px';
  const caixa = document.createElement('div');
  caixa.style.cssText = 'background:var(--surface,#1e2130);border-radius:10px;max-width:900px;width:100%;max-height:100%;display:flex;flex-direction:column;gap:10px;padding:16px';
  caixa.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${t('mcp.resposta', [_mcpEsc(p.ferramenta || p.metodo)])}</b>
      <span class="mcp-st vel">${_mcpEsc(p.cortado)}</span>
      <button class="btn btn-muted btn-xs" type="button" id="mcp-tudo-copiar">${t('mcp.copiar')}</button>
      <button class="btn btn-muted btn-xs" type="button" id="mcp-tudo-fechar">${t('comum.fechar')}</button></div>
    <pre style="overflow:auto;margin:0;white-space:pre-wrap;word-break:break-word;font-size:12px">${_mcpEsc(p.recebido)}</pre>`;
  fundo.appendChild(caixa);
  document.body.appendChild(fundo);
  caixa.querySelector('#mcp-tudo-copiar').addEventListener('click', () => copiarContexto(p.recebido, t('mcp.copiado')));
  const fechar = () => fundo.remove();
  caixa.querySelector('#mcp-tudo-fechar').addEventListener('click', fechar);
  fundo.addEventListener('click', e => { if (e.target === fundo) fechar(); });
}
