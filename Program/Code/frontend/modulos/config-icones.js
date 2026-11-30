// ══════════════════════════════════════ Configurações → Ícones de arquivo ══
// Três abas — «Linguagens e extensões», «Pastas», «Genéricos» (D2) — sobre o
// pacote de fábrica (`Program/Assets/icons/mapa.json`, só lido). O estado é uma
// cópia do que está gravado; só «Salvar ícones» grava.
//
// O formato (D17, D19, D24): `icones_trocas` = {padrao, extensoes, pastas}, cada
// valor `{icone, origem: 'fabrica' | 'usuario'}` ou `null` (linha de fábrica
// retirada: cai no genérico). Retirar o que o usuário acrescentou apaga a linha.
// Os arquivos de imagem do usuário são copiados para `User data/Assets/` pelo
// backend (`icones_copiar_arquivo`); nunca se usa o original (D18).
//
// Sem filtro «só as que eu mudei» e sem bloco «Suas mudanças» (D6).
// Excluir é em dois cliques em 3 s, sem diálogo, como em Achados (D8, D19).

let _icTrocas = { padrao: {}, extensoes: {}, pastas: {} };
let _icMai = true;
let _icAce = true;
let _icAba = 'ling';
let _icBusca = { ling: '', pastas: '' };
let _icVista = null;
let _icFabrica = null;
let _icApagando = null;
let _icApagandoTimer = null;
let _icLote = 60;
let _icObservador = null;
const _icPacote = {};

const _icEsc = s => (typeof escapeHtml === 'function' ? escapeHtml(String(s ?? '')) : String(s ?? ''));
const _icSemPonto = e => String(e || '').trim().replace(/^\.+/, '').toLowerCase();

async function initConfigIcones() {
  const s = (typeof appSettings === 'object' && appSettings) || {};
  const tr = s.icones_trocas || {};
  _icTrocas = { padrao: Object.assign({}, tr.padrao), extensoes: Object.assign({}, tr.extensoes), pastas: Object.assign({}, tr.pastas) };
  _icMai = s.icones_ignorar_maiusculas !== false;
  _icAce = s.icones_ignorar_acentos !== false;
  _icApagando = null;
  const corpo = document.getElementById('config-icones-corpo');
  if (corpo && !corpo._wired) {
    corpo._wired = true;
    corpo.addEventListener('click', _icClique);
    corpo.addEventListener('input', _icDigitou);
    corpo.addEventListener('keydown', _icTecla);
  }
  const btn = document.getElementById('btn-save-icones');
  if (btn && !btn._wired) { btn._wired = true; btn.addEventListener('click', salvarConfigIcones); }
  if (!_icVista) {
    try {
      const r = await window.pywebview.api.icones_o_que_e_codigo();
      if (r && r.success) { _icVista = r.vista; _icFabrica = r.mapa_fabrica; }
    } catch (e) { console.error(e); }
  }
  _icDesenhar();
}

async function _icRecarregarMapa() {
  try {
    const r = await window.pywebview.api.load_mapa_icones();
    if (r && r.success && r.mapa) { mapaIcones = r.mapa; repintarIconesNaTela(); }
  } catch (e) { console.error(e); }
}

async function salvarConfigIcones() {
  const patch = { icones_trocas: _icTrocas, icones_ignorar_maiusculas: _icMai, icones_ignorar_acentos: _icAce };
  const r = await window.pywebview.api.save_settings_parcial(patch);
  if (r && r.success) {
    appSettings = Object.assign({}, appSettings, JSON.parse(JSON.stringify(patch)));
    await _icRecarregarMapa();
    showToast(t('config.icones.salvos'));
  } else {
    showToast(t('config.icones.nao_deu_para_salvar') + ' ' + ((r && r.error) || t('comum.erro_desconhecido_min')), true);
  }
}

// ── Valores ──
function _icSrc(subpasta, valor) {
  if (!valor) return '';
  if (valor.startsWith('@')) return `${iconesDoUsuario}/${encodeURIComponent(valor.slice(1))}`;
  return `${iconesBase}/${subpasta}/${encodeURIComponent(valor)}.svg`;
}
const _icValorDaTroca = tr => (tr ? (tr.origem === 'usuario' ? '@' : '') + tr.icone : null);
function _icValor(parte, chave) {
  const tr = _icTrocas[parte];
  if (Object.prototype.hasOwnProperty.call(tr, chave)) return _icValorDaTroca(tr[chave]);
  return ((_icFabrica || {})[parte] || {})[chave] || null;
}
const _icDeFabrica = (parte, chave) => Object.prototype.hasOwnProperty.call(((_icFabrica || {})[parte] || {}), chave);
const _icRetirada = (parte, chave) => Object.prototype.hasOwnProperty.call(_icTrocas[parte], chave) && _icTrocas[parte][chave] === null;
const _icImg = (sub, valor) => `<span class="ic-icone">${valor ? `<img src="${_icEsc(_icSrc(sub, valor))}" alt="" onerror="this.style.visibility='hidden'">` : ''}</span>`;

// ── Desenho ──
function _icDesenhar() {
  const corpo = document.getElementById('config-icones-corpo');
  if (!corpo) return;
  if (_icObservador) { _icObservador.disconnect(); _icObservador = null; }
  const abas = [['ling', t('config.icones.aba_linguagens')], ['pastas', t('config.icones.aba_pastas')], ['gen', t('config.icones.aba_genericos')]]
    .map(([k, r]) => `<button type="button" class="mapa-toggle-btn${_icAba === k ? ' active' : ''}" data-ic-aba="${k}">${r}</button>`).join('');
  let html = `<div class="mapa-toggle ic-abas">${abas}</div>`;
  if (_icAba === 'ling') html += _icAbaLinguagens();
  else if (_icAba === 'pastas') html += _icAbaPastas();
  else html += _icAbaGenericos();
  corpo.innerHTML = html;
  if (_icAba === 'pastas') _icObservarFim();
}

function _icChip(parte, chave, rotulo, removivel) {
  const retirada = _icRetirada(parte, chave);
  const apagando = _icApagando === parte + ':' + chave;
  const botao = !removivel ? ''
    : retirada ? `<button type="button" class="ic-chip-x" title="${t('config.icones.devolver')}" data-ic-devolver="${_icEsc(chave)}" data-ic-parte="${parte}">↺</button>`
    : `<button type="button" class="ic-chip-x${apagando ? ' confirmar' : ''}" title="${apagando ? t('config.icones.confirmar_retirar') : t('config.icones.retirar')}" data-ic-retirar="${_icEsc(chave)}" data-ic-parte="${parte}">✕</button>`;
  return `<span class="ic-chip${retirada ? ' retirada' : ''}">${_icEsc(rotulo)}${botao}</span>`;
}

/** Os grupos da aba de extensões: as linguagens e, embaixo, os outros formatos
 *  (agrupados pelo ícone de fábrica). Extensão acrescentada pelo usuário entra
 *  no cartão cujo ícone é o mesmo; sem cartão, num cartão próprio. */
function _icGrupos() {
  const v = _icVista || { linguagens: [], formatos_especiais: [] };
  const ling = (v.linguagens || []).map(l => ({ nome: l.nome, exts: (l.extensoes || []).map(_icSemPonto) }));
  const usadas = new Set(ling.flatMap(g => g.exts));
  const outros = [];
  const porIcone = {};
  const juntar = (ext) => {
    if (usadas.has(ext)) return;
    usadas.add(ext);
    const ic = _icValor('extensoes', ext) || ext;
    if (!porIcone[ic]) { porIcone[ic] = { nome: ext.toUpperCase(), exts: [] }; outros.push(porIcone[ic]); }
    porIcone[ic].exts.push(ext);
  };
  (v.formatos_especiais || []).map(_icSemPonto).forEach(juntar);
  for (const [ext, tr] of Object.entries(_icTrocas.extensoes)) {
    if (!tr || _icDeFabrica('extensoes', ext) || usadas.has(ext)) continue;
    const valor = _icValorDaTroca(tr);
    const dono = ling.find(g => _icValor('extensoes', g.exts[0]) === valor);
    if (dono) { dono.exts.push(ext); usadas.add(ext); } else juntar(ext);
  }
  return { ling, outros };
}

function _icCartaoExt(g, i) {
  const viva = g.exts.find(e => !_icRetirada('extensoes', e)) || g.exts[0];
  const n = g.exts.length;
  return `<div class="ic-cartao" data-ic-grupo="${i}">
    <div class="ic-cartao-topo">${_icImg('arquivos', _icValor('extensoes', viva) || (_icValor('padrao', 'arquivo')))}
      <div class="ic-cartao-nome"><b>${_icEsc(g.nome)}</b><small>${t('config.icones.n_extensoes', { n })}</small></div>
      <button type="button" class="btn btn-muted btn-sm" data-ic-trocar-grupo="${i}">${t('config.icones.trocar_icone')}</button></div>
    <div class="ic-chips">${g.exts.map(e => _icChip('extensoes', e, '.' + e, true)).join('')}</div>
    <div class="ic-acrescentar"><input type="text" placeholder="${_icEsc(t('config.icones.campo_extensao'))}" data-ic-campo-grupo="${i}">
      <button type="button" class="btn btn-muted btn-sm" data-ic-mais-grupo="${i}">＋</button></div></div>`;
}

function _icFiltrar(grupos, busca) {
  const b = busca.trim().toLowerCase().replace(/^\./, '');
  if (!b) return grupos.map((g, i) => [g, i]);
  return grupos.map((g, i) => [g, i]).filter(([g]) => g.nome.toLowerCase().includes(b) || g.exts.some(e => e.includes(b)));
}

function _icAbaLinguagens() {
  const { ling, outros } = _icGrupos();
  _icGruposAtuais = ling.concat(outros);
  const fl = _icFiltrar(ling, _icBusca.ling);
  const fo = _icFiltrar(outros, _icBusca.ling).map(([g, i]) => [g, i + ling.length]);
  return `<div class="ic-barra"><input type="text" class="ic-busca" data-ic-busca="ling" value="${_icEsc(_icBusca.ling)}" placeholder="${_icEsc(t('config.icones.buscar_linguagem'))}">
      <button type="button" class="btn btn-muted" data-ic-nova-ext>${t('config.icones.acrescentar_extensao')}</button></div>
    <div class="ic-secao"><b>${t('config.icones.linguagens_de_programacao')}</b> <small>${t('config.icones.n_linguagens', { n: ling.length })}</small></div>
    <div class="ic-grade">${fl.map(([g, i]) => _icCartaoExt(g, i)).join('') || `<p class="config-nota">${t('config.icones.nada_encontrado')}</p>`}</div>
    <div class="ic-secao"><b>${t('config.icones.outros_formatos')}</b> <small>${t('config.icones.outros_formatos_dica')}</small></div>
    <div class="ic-grade">${fo.map(([g, i]) => _icCartaoExt(g, i)).join('')}</div>`;
}
let _icGruposAtuais = [];

// ── Pastas ──
/** Um cartão por SVG de pasta: o nome principal é o primeiro que aponta para ele
 *  na ordem do `mapa.json`; os outros são equivalentes. O nome acrescentado pelo
 *  usuário entra no cartão cujo ícone é o mesmo; sem cartão, num cartão próprio. */
function _icCartoesPastas() {
  const cartoes = [];
  const porSvg = {};
  for (const [nome, svg] of Object.entries((_icFabrica || {}).pastas || {})) {
    if (!porSvg[svg]) { porSvg[svg] = { nomes: [] }; cartoes.push(porSvg[svg]); }
    porSvg[svg].nomes.push(nome);
  }
  for (const [nome, tr] of Object.entries(_icTrocas.pastas)) {
    if (!tr || _icDeFabrica('pastas', nome)) continue;
    const valor = _icValorDaTroca(tr);
    const dono = cartoes.find(c => _icValor('pastas', c.nomes[0]) === valor);
    if (dono) dono.nomes.push(nome); else cartoes.push({ nomes: [nome] });
  }
  return cartoes;
}

function _icAbaPastas() {
  const todos = _icCartoesPastas();
  _icCartoesAtuais = todos;
  const b = _icBusca.pastas.trim().toLowerCase();
  const filtrados = todos.map((c, i) => [c, i]).filter(([c]) => !b || c.nomes.some(n => n.toLowerCase().includes(b)));
  const totalNomes = filtrados.reduce((s, [c]) => s + c.nomes.length, 0);
  const visiveis = filtrados.slice(0, _icLote);
  const nomesVisiveis = visiveis.reduce((s, [c]) => s + c.nomes.length, 0);
  const tg = (chave, ligado, rotulo) => `<label class="toggle-pill" data-ic-tg="${chave}"><div class="toggle-track${ligado ? ' on' : ''}"><div class="toggle-knob"></div></div>`
    + `<span class="toggle-label${ligado ? ' on' : ''}">${rotulo}</span></label>`;
  const cartao = ([c, i]) => {
    const principal = c.nomes[0];
    return `<div class="ic-cartao">
      <div class="ic-cartao-topo">${_icImg('pastas', _icValor('pastas', principal) || _icValor('padrao', 'pasta'))}
        <div class="ic-cartao-nome"><b>${_icEsc(principal)}</b><small>${t('config.icones.nome_principal')}</small></div>
        <button type="button" class="btn btn-muted btn-sm" data-ic-trocar-cartao="${i}">${t('config.icones.trocar_icone')}</button></div>
      <div class="ic-chips">${c.nomes.map((n, k) => _icChip('pastas', n, n, k > 0)).join('')}</div>
      <div class="ic-acrescentar"><input type="text" placeholder="${_icEsc(t('config.icones.campo_pasta'))}" data-ic-campo-cartao="${i}">
        <button type="button" class="btn btn-muted btn-sm" data-ic-mais-cartao="${i}">＋</button></div></div>`;
  };
  return `<div class="ic-opcoes">${tg('mai', _icMai, t('config.icones.ignorar_maiusculas'))}${tg('ace', _icAce, t('config.icones.ignorar_acentos'))}</div>
    <p class="config-nota">${t('config.icones.nota_pastas')}</p>
    <div class="ic-barra"><input type="text" class="ic-busca" data-ic-busca="pastas" value="${_icEsc(_icBusca.pastas)}" placeholder="${_icEsc(t('config.icones.buscar_pasta'))}">
      <button type="button" class="btn btn-muted" data-ic-nova-pasta>${t('config.icones.acrescentar_pasta')}</button></div>
    <div class="ic-grade">${visiveis.map(cartao).join('') || `<p class="config-nota">${t('config.icones.nada_encontrado')}</p>`}</div>
    <p class="config-nota ic-rodape" id="ic-fim">${t('config.icones.mostrando', { n: nomesVisiveis, m: totalNomes })}</p>`;
}
let _icCartoesAtuais = [];

/** Desenha mais um lote quando o rodapé aparece (são 4.627 nomes). */
function _icObservarFim() {
  const fim = document.getElementById('ic-fim');
  if (!fim || typeof IntersectionObserver !== 'function') return;
  _icObservador = new IntersectionObserver((entradas) => {
    if (!entradas.some(e => e.isIntersecting)) return;
    if (_icLote >= _icCartoesAtuais.length) return;
    _icLote += 60;
    _icDesenharMantendoRolagem();
  });
  _icObservador.observe(fim);
}

function _icDesenharMantendoRolagem() {
  const corpo = document.getElementById('config-icones-corpo');
  const rolador = corpo && corpo.closest('.config-conteudo, .config-corpo, [data-rolagem]') || document.scrollingElement;
  const y = rolador ? rolador.scrollTop : 0;
  const foco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.icBusca;
  _icDesenhar();
  if (rolador) rolador.scrollTop = y;
  if (foco) {
    const c = document.querySelector(`[data-ic-busca="${foco}"]`);
    if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); }
  }
}

// ── Genéricos ──
function _icAbaGenericos() {
  const cartao = (chave, sub, nome, dica) => `<div class="ic-cartao">
    <div class="ic-cartao-topo">${_icImg(sub, _icValor('padrao', chave))}
      <div class="ic-cartao-nome"><b>${nome}</b><small>${dica}</small></div>
      <button type="button" class="btn btn-muted btn-sm" data-ic-trocar-padrao="${chave}">${t('config.icones.trocar_icone')}</button></div></div>`;
  return `<div class="ic-grade ic-grade-dois">${cartao('arquivo', 'arquivos', t('config.icones.generico_arquivo'), t('config.icones.generico_arquivo_dica'))}`
    + `${cartao('pasta', 'pastas', t('config.icones.generico_pasta'), t('config.icones.generico_pasta_dica'))}</div>`
    + `<p class="config-nota">${t('config.icones.genericos_nota')}</p>`;
}

// ── Ações ──
function _icAcrescentarExt(i, texto) {
  const g = _icGruposAtuais[i];
  const ext = _icSemPonto(texto);
  if (!g || !ext) return;
  if (_icGruposAtuais.some(x => x.exts.includes(ext)) && !_icRetirada('extensoes', ext)) { showToast(t('config.icones.ja_existe'), true); return; }
  const valor = _icValor('extensoes', g.exts.find(e => !_icRetirada('extensoes', e)) || g.exts[0]) || _icValor('padrao', 'arquivo');
  _icTrocas.extensoes[ext] = { icone: valor.replace(/^@/, ''), origem: valor.startsWith('@') ? 'usuario' : 'fabrica' };
  _icDesenharMantendoRolagem();
}

function _icAcrescentarPasta(i, texto) {
  const c = _icCartoesAtuais[i];
  const nome = String(texto || '').trim();
  if (!c || !nome) return;
  if (_icCartoesAtuais.some(x => x.nomes.includes(nome)) && !_icRetirada('pastas', nome)) { showToast(t('config.icones.ja_existe'), true); return; }
  const valor = _icValor('pastas', c.nomes[0]) || _icValor('padrao', 'pasta');
  _icTrocas.pastas[nome] = { icone: valor.replace(/^@/, ''), origem: valor.startsWith('@') ? 'usuario' : 'fabrica' };
  _icDesenharMantendoRolagem();
}

function _icRetirar(parte, chave) {
  // Dois cliques em 3 s, sem diálogo (D8, D19).
  clearTimeout(_icApagandoTimer);
  const k = parte + ':' + chave;
  if (_icApagando !== k) {
    _icApagando = k;
    _icApagandoTimer = setTimeout(() => { _icApagando = null; _icDesenharMantendoRolagem(); }, 3000);
    return;
  }
  _icApagando = null;
  // De fábrica: `null` (cai no genérico, o `mapa.json` fica igual). Do usuário: some.
  if (_icDeFabrica(parte, chave)) _icTrocas[parte][chave] = null;
  else delete _icTrocas[parte][chave];
}

function _icClique(ev) {
  const el = ev.target;
  const d = (sel) => el.closest(sel);
  let x;
  if ((x = d('[data-ic-aba]'))) { _icAba = x.dataset.icAba; _icLote = 60; _icApagando = null; _icDesenhar(); return; }
  if ((x = d('[data-ic-tg]'))) {
    ev.preventDefault();
    if (x.dataset.icTg === 'mai') _icMai = !_icMai; else _icAce = !_icAce;
  } else if ((x = d('[data-ic-retirar]'))) _icRetirar(x.dataset.icParte, x.dataset.icRetirar);
  else if ((x = d('[data-ic-devolver]'))) delete _icTrocas[x.dataset.icParte][x.dataset.icDevolver];
  else if ((x = d('[data-ic-mais-grupo]'))) {
    const c = document.querySelector(`[data-ic-campo-grupo="${x.dataset.icMaisGrupo}"]`);
    _icAcrescentarExt(+x.dataset.icMaisGrupo, c && c.value); return;
  } else if ((x = d('[data-ic-mais-cartao]'))) {
    const c = document.querySelector(`[data-ic-campo-cartao="${x.dataset.icMaisCartao}"]`);
    _icAcrescentarPasta(+x.dataset.icMaisCartao, c && c.value); return;
  } else if ((x = d('[data-ic-trocar-grupo]'))) {
    const g = _icGruposAtuais[+x.dataset.icTrocarGrupo];
    if (g) _icAbrirModal(g.nome, 'arquivos', (tr) => { g.exts.filter(e => !_icRetirada('extensoes', e)).forEach(e => { _icTrocas.extensoes[e] = tr; }); });
    return;
  } else if ((x = d('[data-ic-trocar-cartao]'))) {
    const c = _icCartoesAtuais[+x.dataset.icTrocarCartao];
    if (c) _icAbrirModal(c.nomes[0], 'pastas', (tr) => { c.nomes.filter(n => !_icRetirada('pastas', n)).forEach(n => { _icTrocas.pastas[n] = tr; }); });
    return;
  } else if ((x = d('[data-ic-trocar-padrao]'))) {
    const k = x.dataset.icTrocarPadrao;
    _icAbrirModal(k === 'arquivo' ? t('config.icones.generico_arquivo') : t('config.icones.generico_pasta'),
      k === 'arquivo' ? 'arquivos' : 'pastas', (tr) => { _icTrocas.padrao[k] = tr; });
    return;
  } else if (d('[data-ic-nova-ext]')) {
    _icPedirNome(t('config.icones.qual_extensao'), '.ipynb', (txt) => {
      const ext = _icSemPonto(txt);
      if (!ext) return;
      _icAbrirModal('.' + ext, 'arquivos', (tr) => { _icTrocas.extensoes[ext] = tr; });
    });
    return;
  } else if (d('[data-ic-nova-pasta]')) {
    _icPedirNome(t('config.icones.qual_pasta'), 'Programa', (txt) => {
      const nome = String(txt || '').trim();
      if (!nome) return;
      _icAbrirModal(nome, 'pastas', (tr) => { _icTrocas.pastas[nome] = tr; });
    });
    return;
  } else return;
  _icDesenharMantendoRolagem();
}

function _icDigitou(ev) {
  const b = ev.target.dataset && ev.target.dataset.icBusca;
  if (!b) return;
  _icBusca[b] = ev.target.value;
  _icLote = 60;
  _icDesenharMantendoRolagem();
}

function _icTecla(ev) {
  if (ev.key !== 'Enter') return;
  const d = ev.target.dataset || {};
  if (d.icCampoGrupo != null) _icAcrescentarExt(+d.icCampoGrupo, ev.target.value);
  else if (d.icCampoCartao != null) _icAcrescentarPasta(+d.icCampoCartao, ev.target.value);
}

function _icPedirNome(titulo, exemplo, depois) {
  abrirModalPadrao({
    title: titulo,
    bodyHtml: `<input type="text" class="ic-busca ic-pedir" placeholder="${_icEsc(exemplo)}">`,
    confirmLabel: t('config.icones.continuar'),
    onConfirm: (ov) => { const v = ov.querySelector('.ic-pedir').value; setTimeout(() => depois(v), 0); },
  });
  setTimeout(() => { const c = document.querySelector('.ic-pedir'); if (c) c.focus(); }, 0);
}

// ── Modal de troca (D7, D18, D23) ──
async function _icAbrirModal(nome, tipo, aplicar) {
  if (!_icPacote[tipo]) {
    try {
      const r = await window.pywebview.api.icones_listar_pacote(tipo);
      _icPacote[tipo] = (r && r.icones) || [];
    } catch (e) { _icPacote[tipo] = []; }
  }
  const meus = [];
  let escolhido = null;
  let busca = '';
  const overlay = abrirModalPadrao({
    title: t('config.icones.escolher_para', { nome: _icEsc(nome) }),
    classe: 'ic-modal',
    bodyHtml: `<button type="button" class="btn btn-muted btn-sm ic-fechar">${t('config.icones.fechar')}</button>
      <input type="text" class="ic-busca ic-modal-busca" placeholder="${_icEsc(t('config.icones.buscar_icone'))}">
      <div class="ic-modal-grade"></div>
      <div class="ic-soltar"><button type="button" class="btn btn-muted ic-meu">${t('config.icones.usar_arquivo_meu')}</button>
        <small>${t('config.icones.soltar_dica')}</small></div>`,
    confirmLabel: t('config.icones.usar_este'),
    onConfirm: (_ov, mostrarErro) => {
      if (!escolhido) { mostrarErro(t('config.icones.escolha_um')); return false; }
      aplicar(escolhido.startsWith('@') ? { icone: escolhido.slice(1), origem: 'usuario' } : { icone: escolhido, origem: 'fabrica' });
      _icDesenharMantendoRolagem();
      return true;
    },
  });
  const grade = overlay.querySelector('.ic-modal-grade');
  const erro = (m) => { const e = overlay.querySelector('.modal-error'); e.textContent = m; e.classList.remove('hidden'); };
  const pintar = () => {
    const b = busca.trim().toLowerCase();
    const lista = meus.concat(_icPacote[tipo].filter(n => !b || n.includes(b)).slice(0, 400));
    grade.innerHTML = lista.map(v => `<button type="button" class="ic-opcao${v === escolhido ? ' sel' : ''}" data-ic-opcao="${_icEsc(v)}" title="${_icEsc(v.replace(/^@/, ''))}">`
      + `<img src="${_icEsc(_icSrc(tipo, v))}" alt=""><span>${_icEsc(v.replace(/^@/, ''))}</span></button>`).join('')
      || `<p class="config-nota">${t('config.icones.nada_encontrado')}</p>`;
  };
  const copiar = async (caminho) => {
    if (!caminho) return;
    const r = await window.pywebview.api.icones_copiar_arquivo(caminho);
    if (!r || !r.success) { erro((r && r.error) || t('config.icones.formato_nao_aceito')); return; }
    escolhido = '@' + r.nome;
    if (!meus.includes(escolhido)) meus.unshift(escolhido);
    overlay.querySelector('.modal-error').classList.add('hidden');
    pintar();
  };
  overlay.querySelector('.ic-fechar').addEventListener('click', () => overlay.querySelector('.modal-cancel').click());
  overlay.querySelector('.ic-modal-busca').addEventListener('input', (e) => { busca = e.target.value; pintar(); });
  grade.addEventListener('click', (e) => {
    const o = e.target.closest('[data-ic-opcao]');
    if (o) { escolhido = o.dataset.icOpcao; pintar(); }
  });
  overlay.querySelector('.ic-meu').addEventListener('click', async () => {
    const r = await window.pywebview.api.browse_path('file');
    if (r && r.success) copiar(r.path);
  });
  if (typeof setupDropZone === 'function') setupDropZone(overlay.querySelector('.ic-soltar'), (caminho, ehPasta) => { if (!ehPasta) copiar(caminho); });
  pintar();
}
