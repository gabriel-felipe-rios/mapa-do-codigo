// ═════════════════════ SUB-ABA: Automação › Log do LM Studio ══
// Lê `get_lm_log` e `get_lm_vez`, desenha, liga os chips e a busca, e repinta
// a cada 4 s enquanto a sub-aba está visível (para ao sair). O markup mora em
// `lm-log-template.js`.
//
// ⚠️ MONTADO POR TEXTO ESCAPADO: o que o programa mandou ao modelo é código do
// usuário, e o que o modelo devolveu é texto de fora — tudo passa por
// `escapeHtml`. Segredo já veio mascarado do backend (`mascara.py`).
//
// A pergunta que a tela responde é «o que foi dito ao modelo, e o que ele
// respondeu?». Quem mostra o que está rodando agora é Visualizar; aqui só a
// linha «Na vez / Esperando» lembra o Revezamento.

let _lmFiltroRotina = 'todas';
let _lmFiltroEstado = 'todos';
let _lmRelogio = null;
let _lmProjeto = null;
let _lmLigado = false;
let _lmAbertas = new Set();     // chave de cada chamada aberta, para sobreviver ao repintar
let _lmLinhas = [];

function _lmVisivel() {
  const aba = document.getElementById('asubtab-lmlog');
  return !!aba && aba.classList.contains('active') && !!aba.offsetParent;
}

function initLmLogTab() {
  if (_lmProjeto !== currentProject) {
    _lmProjeto = currentProject;
    _lmFiltroRotina = 'todas';
    _lmFiltroEstado = 'todos';
    _lmAbertas = new Set();
    const busca = document.getElementById('lm-busca');
    if (busca) busca.value = '';
  }
  if (!_lmLigado) {
    _lmLigado = true;
    document.getElementById('lm-busca').addEventListener('input', () => _lmLer());
    document.querySelector('#asubtab-lmlog .mcp-barra').addEventListener('click', ev => {
      const rot = ev.target.closest('[data-lm-rotina]');
      if (rot) { _lmFiltroRotina = rot.dataset.lmRotina; _lmLer(); return; }
      const est = ev.target.closest('[data-lm-estado]');
      if (est) { _lmFiltroEstado = est.dataset.lmEstado; _lmLer(); }
    });
    document.getElementById('lm-limpar').addEventListener('click', _lmLimpar);
    document.getElementById('lm-lista').addEventListener('click', _lmCliqueNaLista);
  }
  _lmLer();
  _lmAgendar();
}

// Repinta a cada 4 s enquanto a sub-aba está à vista; sai sozinho ao esconder.
function _lmAgendar() {
  if (_lmRelogio) clearTimeout(_lmRelogio);
  _lmRelogio = setTimeout(() => {
    _lmRelogio = null;
    if (!_lmVisivel()) return;
    _lmLer().finally(_lmAgendar);
  }, 4000);
}

const _lmChave = l => `${l.dia}|${l.hora}|${l.rotina}|${l.alvo}`;
const _lmNum = n => (n == null ? '—' : Number(n).toLocaleString(LINGUA_DA_TELA));
const _lmSeg = n => String(n == null ? 0 : n).replace('.', ',');

async function _lmLer() {
  const proj = currentProject;
  const busca = (document.getElementById('lm-busca') || {}).value || '';
  try {
    const [r, vez] = await Promise.all([
      window.pywebview.api.get_lm_log(proj, _lmFiltroRotina, _lmFiltroEstado, busca),
      window.pywebview.api.get_lm_vez(proj),
    ]);
    if (proj !== currentProject) return;
    if (!r || !r.success) { _lmMensagem((r && r.error) || t('lm.log.falha_ao_ler_o_log')); return; }
    _lmLinhas = r.linhas || [];
    _lmDesenharNumeros(r.resumo || {}, vez);
    _lmDesenharChips(r.rotinas || []);
    _lmDesenharLista();
  } catch (e) {
    _lmMensagem((t('lm.log.falha_ao_ler_o_log_2') + ' ') + e);
  }
}

function _lmMensagem(texto) {
  const lista = document.getElementById('lm-lista');
  if (lista) lista.innerHTML = `<div class="mcp-vazio">${escapeHtml(texto)}</div>`;
}

function _lmDesenharNumeros(resumo, vez) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('lm-st-chamadas', _lmNum(resumo.chamadas || 0));
  set('lm-st-erros', _lmNum(resumo.erros || 0));
  set('lm-st-tempo', resumo.chamadas ? _lmSeg(resumo.segundos_medio) + ' s' : '—');
  set('lm-st-tokens', _lmNum(resumo.tokens || 0));
  const naVez = vez && vez.success ? vez.na_vez : null;
  const esperando = vez && vez.success ? (vez.esperando || []) : [];
  set('lm-st-vez', naVez ? (naVez.rotina || '—') : t('comum.ninguem'));
  const caixa = document.getElementById('lm-vez');
  if (caixa) {
    const espera = esperando.length
      ? esperando.map(e => escapeHtml(e.rotina) + (e.itens ? ` (${e.itens})` : '')).join(' · ')
      : t('comum.ninguem');
    caixa.innerHTML = `${t('lm.log.na_vez', [naVez ? escapeHtml(naVez.rotina || '—') : t('comum.ninguem')])} `
      + `${t('lm.log.esperando_o_modelo_atende_uma', [espera])}`;
  }
}

function _lmDesenharChips(rotinas) {
  const alvo = document.getElementById('lm-chips-rotina');
  if (alvo) {
    const chip = (v, n) => `<button class="mcp-chip${_lmFiltroRotina === v ? ' on' : ''}" type="button" data-lm-rotina="${escapeHtml(v)}">${escapeHtml(n)}</button> `;
    alvo.innerHTML = chip('todas', t('comum.todas')) + rotinas.map(n => chip(n, n)).join('');
  }
  document.querySelectorAll('#asubtab-lmlog [data-lm-estado]').forEach(b =>
    b.classList.toggle('on', b.dataset.lmEstado === _lmFiltroEstado));
}

function _lmDesenharLista() {
  const lista = document.getElementById('lm-lista');
  if (!lista) return;
  if (!_lmLinhas.length) {
    lista.innerHTML = ('<div class="mcp-vazio">' + t('lm.log.nenhuma_chamada_com_essa_combinacao') + '</div>');
    return;
  }
  lista.innerHTML = _lmLinhas.map((l, i) => {
    const aberta = _lmAbertas.has(_lmChave(l));
    const estado = l.estado === 'refeito' ? t('lm.log.em_partes') : l.estado;
    const cls = l.estado === 'erro' ? 'erro' : (l.estado === 'refeito' ? 'parte' : 'ok');
    return `<div class="mcp-grupo${aberta ? ' open' : ''}" data-i="${i}">
      <div class="mcp-grupo-h" data-abrir="${i}"><span class="seta">${aberta ? '▾' : '▸'}</span>
        <span class="hora">${escapeHtml(l.hora)}</span><span class="nome">${escapeHtml(l.rotina)}</span>
        <span class="res">${escapeHtml(l.alvo)}</span>
        <span class="dim">${t('lm.log.entrada_saida_tokens_tempo_total', [_lmNum(l.tokens_in), _lmNum(l.tokens_out), _lmSeg(l.segundos)])}</span>
        <span class="mcp-st ${cls}">${escapeHtml(estado)}</span></div>
      <div class="mcp-corpo">
        <div class="mcp-col"><div class="rot">${t('lm.log.o_programa_mandou')}</div><pre>${escapeHtml(l.enviado)}</pre>
          <div class="mcp-acoes"><button class="btn btn-muted btn-xs" type="button" data-ver="${i}">${t('lm.log.ver_prompt_completo')}</button><button class="btn btn-muted btn-xs" type="button" data-copiar="enviado" data-i="${i}">${t('lm.log.copiar')}</button></div></div>
        <div class="mcp-col"><div class="rot">${t('lm.log.o_modelo_respondeu')}</div><pre>${escapeHtml(l.recebido)}</pre>
          <div class="mcp-acoes"><button class="btn btn-muted btn-xs" type="button" data-copiar="recebido" data-i="${i}">${t('lm.log.copiar')}</button></div></div>
      </div>
    </div>`;
  }).join('');
}

function _lmCliqueNaLista(ev) {
  const copiar = ev.target.closest('[data-copiar]');
  if (copiar) {
    const l = _lmLinhas[+copiar.dataset.i];
    if (l) {
      navigator.clipboard.writeText(l[copiar.dataset.copiar] || '')
        .then(() => showToast(t('lm.log.copiado')), () => showToast(t('lm.log.nao_deu_para_copiar'), true));
    }
    return;
  }
  const ver = ev.target.closest('[data-ver]');
  if (ver) {
    // «Ver prompt completo»: o texto enviado, sem o limite de altura da caixa.
    const pre = ver.closest('.mcp-col').querySelector('pre');
    const solto = pre.style.maxHeight === 'none';
    pre.style.maxHeight = solto ? '' : 'none';
    ver.textContent = solto ? t('lm.log.ver_prompt_completo') : t('lm.log.recolher_prompt');
    return;
  }
  const cab = ev.target.closest('[data-abrir]');
  if (cab) {
    const l = _lmLinhas[+cab.dataset.abrir];
    if (!l) return;
    const k = _lmChave(l);
    if (_lmAbertas.has(k)) _lmAbertas.delete(k); else _lmAbertas.add(k);
    const grupo = cab.closest('.mcp-grupo');
    grupo.classList.toggle('open', _lmAbertas.has(k));
    cab.querySelector('.seta').textContent = _lmAbertas.has(k) ? '▾' : '▸';
  }
}

async function _lmLimpar() {
  const ok = await perguntarNaModal({
    title: t('lm.log.limpar_o_historico'),
    bodyHtml: ('<p>' + t('lm.log.apaga_todas_as_chamadas_guardadas') + '</p>'),
    confirmLabel: t('comum.limpar'),
  });
  if (!ok) return;
  const r = await window.pywebview.api.limpar_lm_log(currentProject);
  if (!r || !r.success) { showToast((r && r.error) || t('lm.log.nao_deu_para_limpar'), true); return; }
  _lmAbertas = new Set();
  _lmLer();
}
