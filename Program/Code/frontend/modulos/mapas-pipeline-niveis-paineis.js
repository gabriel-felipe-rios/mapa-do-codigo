// ══════════════════════════════════ Mapa em níveis · o que fica em volta do mapa
// Botões de nível, régua, trilha de migalhas, minimapa, linha de status,
// ⚙ Ajustes e o painel da direita com o que o bloco clicado é.

// A dica de cada nível mora no `title` do botão dele, e não num quadro fixo
// no canto do palco.
const MN_EXPLICA = {
  1: t('mapas.pipeline.niveis.paineis.o_programa_inteiro_em_poucas'),
  2: t('mapas.pipeline.niveis.paineis.cada_area_mostra_seus_blocos'),
  3: t('mapas.pipeline.niveis.paineis.cada_bloco_mostra_suas_cadeias'),
  4: t('mapas.pipeline.niveis.paineis.dentro_de_cada_cadeia_os'),
  5: t('mapas.pipeline.niveis.paineis.cada_arquivo_lista_as_funcoes'),
};

// ── barra, régua, migalhas ───────────────────────────────────────────────────

function mnAtualizarBarra() {
  document.getElementById('mn-niveis').innerHTML = MN_NIVEIS.map((v, i) =>
    `<button class="mapa-toggle-btn${i + 1 === _mn.nivel ? ' active' : ''}" data-nivel="${i + 1}" title="${escapeHtml(MN_EXPLICA[i + 1])}"><b>${i + 1}</b>${v.nome}</button>`).join('');
  mnAtualizarMigalhas(); mnAtualizarRegua();
}

function mnAtualizarRegua() {
  const cfg = _mn.cfg, nivel = _mn.nivel;
  const r = _mn.visao.k / _mn.kBase;
  const pos = r >= 1 ? mnClamp(Math.log(r) / Math.log(cfg.passo), 0, 1) : -mnClamp(Math.log(1 / r) / Math.log(cfg.passo), 0, 1);
  const barra = pos >= 0 ? `left:50%;width:${pos * 50}%` : `left:${50 + pos * 50}%;width:${-pos * 50}%`;
  document.getElementById('mn-regua').innerHTML = `<div class="r-tit">${t('mapas.pipeline.niveis.paineis.nivel_de_detalhe')}</div>` +
    MN_NIVEIS.map((v, i) => `<div class="r-nivel${i + 1 === nivel ? ' ativo' : ''}" data-nivel="${i + 1}"><span class="bola">${i + 1}</span><div>${v.nome}<small>${v.sub}</small></div></div>`).join('') +
    `<div class="r-medidor">${t('mapas.pipeline.niveis.paineis.rodinha_so_aproxima')}<div class="r-barra"><i style="${barra}"></i><span class="meio"></span></div><div class="r-legenda"><span>${nivel > 1 ? (t('mapas.pipeline.niveis.paineis.nivel') + ' ') + (nivel - 1) : ''}</span><span>${Math.round(_mn.visao.k * 100)}%</span><span>${nivel < MN_NIVEIS.length ? t('comum.nivel_n', [nivel + 1]) + ' ↓' : ''}</span></div></div>`;
}

function mnAtualizarMigalhas() {
  const el = document.getElementById('mn-migalhas');
  if (_mn.raizAtual === _mn.arv.raiz) { el.style.display = 'none'; return; }
  const trilha = []; for (let p = _mn.raizAtual; p; p = p.pai) trilha.unshift(p);
  const nome = p => escapeHtml(p.id === 'P' ? t('mapas.pipeline.niveis.paineis.programa') : p.nome);
  el.style.display = 'flex';
  el.innerHTML = '⤒ ' + trilha.map((p, i) => i === trilha.length - 1 ? `<span class="atual">${nome(p)}</span>` : `<a data-ir="${escapeHtml(p.id)}">${nome(p)}</a>`).join('<span class="sep-m">›</span>');
  el.querySelectorAll('[data-ir]').forEach(a => a.onclick = () => mnEntrar(_mn.arv.porId.get(a.dataset.ir)));
}

// ── minimapa ─────────────────────────────────────────────────────────────────

const _mnMm = { escala: 1, ox: 0, oy: 0, pedido: false };

// Redesenhar o minimapa a cada evento da rodinha pesava: agora ele se
// redesenha no máximo uma vez por quadro.
function mnPedirMinimapa() {
  if (_mnMm.pedido) return;
  _mnMm.pedido = true;
  requestAnimationFrame(() => { _mnMm.pedido = false; mnDesenharMinimapa(); });
}

function mnDesenharMinimapa() {
  const caixa = document.getElementById('mn-minimapa');
  caixa.style.display = _mn.cfg.minimapa ? '' : 'none';
  if (!_mn.cfg.minimapa) return;
  const mm = _mn.el.mm, ctx = mm.getContext('2d'), W = mm.width, H = mm.height, n = _mn.raizAtual;
  _mnMm.escala = Math.min((W - 10) / n.w, (H - 10) / n.h); _mnMm.ox = (W - n.w * _mnMm.escala) / 2; _mnMm.oy = (H - n.h * _mnMm.escala) / 2;
  ctx.clearRect(0, 0, W, H);
  const r = b => [_mnMm.ox + b.x * _mnMm.escala, _mnMm.oy + b.y * _mnMm.escala, Math.max(1, b.w * _mnMm.escala), Math.max(1, b.h * _mnMm.escala)];
  (_mn.lista || []).forEach(b => {
    const eCaixa = b.aberto && b.tipo !== 'arquivo';
    ctx.globalAlpha = eCaixa ? .9 : .75;
    if (eCaixa) { ctx.strokeStyle = b.cor; ctx.lineWidth = 1; ctx.strokeRect(...r(b)); }
    else { ctx.fillStyle = b.tipo === 'arquivo' ? b.pai.cor : b.cor; ctx.fillRect(...r(b)); }
    if (b === _mn.selecionado) { ctx.globalAlpha = 1; ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2; ctx.strokeRect(...r(b)); }
  });
  const vp = _mn.el.viewport.getBoundingClientRect(), v = _mn.visao;
  const vis = { x: -v.x / v.k, y: -v.y / v.k, w: vp.width / v.k, h: vp.height / v.k };
  ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(...r(vis));
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(...r(vis));
  if (_mn.cfg.nomesMinimapa) mnNomesNoMinimapa(ctx, r);
  document.getElementById('mn-mm-zoom').textContent = t('comum.nivel_n', [_mn.nivel]);
}

// O nome dos cartões de primeiro plano (os filhos de quem está na raiz: as
// áreas, no Programa) em cima do minimapa. Pode poluir — por isso é um
// interruptor em ⚙ Ajustes. Nome que não cabe nem cortado não aparece.
function mnNomesNoMinimapa(ctx, r) {
  ctx.save();
  ctx.font = t('mapas.pipeline.niveis.paineis.600_9px_segoe_ui_system');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.fillStyle = '#f2f5f7';
  _mn.raizAtual.filhos.forEach(b => {
    if (!b.vis) return;
    const [x, y, w, h] = r(b);
    if (w < 18 || h < 8) return;
    let tt = b.nome;
    while (tt.length > 2 && ctx.measureText(tt).width > w - 4) tt = tt.slice(0, -2) + '…';
    if (ctx.measureText(tt).width > w - 2) return;
    const aberto = b.aberto && b.tipo !== 'arquivo';
    const ty = aberto ? y + Math.min(7, h / 2) : y + h / 2;
    ctx.strokeText(tt, x + w / 2, ty); ctx.fillText(tt, x + w / 2, ty);
  });
  ctx.restore();
}

function mnIrMinimapa(e) {
  const b = _mn.el.mm.getBoundingClientRect(), vp = _mn.el.viewport.getBoundingClientRect(), v = _mn.visao;
  const wx = (e.clientX - b.left - _mnMm.ox) / _mnMm.escala, wy = (e.clientY - b.top - _mnMm.oy) / _mnMm.escala;
  v.x = vp.width / 2 - wx * v.k; v.y = vp.height / 2 - wy * v.k; mnAplicarVisao();
}

// ── status ───────────────────────────────────────────────────────────────────

function mnAtualizarStatus() {
  const D = _mn.D, a = _mn.arv;
  document.getElementById('mn-metricas').innerHTML = [[a.areas.length, t('comum.areas_min')], [a.blocos.length, t('comum.blocos_min')], [a.cadeias.length, t('comum.cadeias_min')], [a.arquivos.length, t('comum.arquivos_min')], [D.resumo.passos, t('comum.passos_min')]]
    .map(([v, r]) => `<div class="vp-metrica"><b>${v}</b>${r}</div>`).join('');
  // Sem «velho» e sem «Gerar níveis»: a rotina grava o pipeline.md e o _niveis.json juntos,
  // e quem gera é ela, em Automação (D58). Só a data fica à vista, no vão da barra.
  document.getElementById('mn-gerado').textContent = `${t('mapas.pipeline.niveis.paineis.gerado_em', [D.resumo.gerado_em])}`;
}

// ── ⚙ ajustes ────────────────────────────────────────────────────────────────

// `fixas` e `forca` eram das Posições fixas e do Progressivo, que saíram em
// 26/09/2026; quem tinha os dois gravados perde a chave na primeira leitura.
const MN_CFG_PADRAO = { passo: 2.4, animacao: 'surgir', duracao: 550, folga: 24, minimapa: true, nomesMinimapa: true };

function mnLerCfg() {
  const cfg = { ...MN_CFG_PADRAO };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem('mapa-niveis-cfg') || '{}')); } catch (e) { /* sem storage: fica o padrão */ }
  // antes eram dois controles (descer e subir); o de descer vira o único
  if (cfg.desce) { cfg.passo = cfg.desce; delete cfg.desce; delete cfg.sobe; }
  delete cfg.fixas; delete cfg.forca;
  if (!MN_ANIMACOES[cfg.animacao]) cfg.animacao = MN_CFG_PADRAO.animacao;
  return cfg;
}
function mnSalvarCfg() { try { localStorage.setItem('mapa-niveis-cfg', JSON.stringify(_mn.cfg)); } catch (e) { /* idem */ } }

// O que é de gosto do mapa mora aqui; o que é de DESEMPENHO (o esboço, o que
// some durante o gesto, a janela do DOM) mora em Configurações › Desempenho
// dos mapas — regra «Valor ajustável mora em Configurações».
function mnDesenharAjustes() {
  const cfg = _mn.cfg, aj = document.getElementById('mn-ajustes');
  const pill = (id, ligado, texto, dica) => `<label class="toggle-pill" id="${id}"${dica ? ` title="${dica}"` : ''}><div class="toggle-track${ligado ? ' on' : ''}"><div class="toggle-knob"></div></div><span class="toggle-label${ligado ? ' on' : ''}">${texto}</span></label>`;
  aj.innerHTML = `<h4>${t('mapas.pipeline.niveis.paineis.ajustes_do_mapa')}</h4>
    <div class="campo"><label>${t('mapas.pipeline.niveis.paineis.animacao_ao_trocar_de_nivel')}</label><div class="opcoes">${Object.entries(MN_ANIMACOES).map(([k, a]) => `<button class="btn btn-xs btn-muted${cfg.animacao === k ? ' ligado' : ''}" data-anim="${k}">${a.nome}<small>${a.dica}</small></button>`).join('')}</div></div>
    <div class="campo"><label>${t('mapas.pipeline.niveis.paineis.duracao_da_animacao_ms', [cfg.duracao])}</label><input type="range" id="mn-aj-duracao" min="150" max="1500" step="50" value="${cfg.duracao}"><small>${t('mapas.pipeline.niveis.paineis.devagar_ajuda_a_ver_de')}</small></div>
    <div class="campo"><label>${t('mapas.pipeline.niveis.paineis.folga_entre_cartoes_px', [cfg.folga])}</label><input type="range" id="mn-aj-folga" min="8" max="60" step="2" value="${cfg.folga}"><small>${t('mapas.pipeline.niveis.paineis.o_espaco_minimo_entre_areas')}</small></div>
    <div class="mn-aj-pills">
      ${pill('mn-aj-minimapa', cfg.minimapa, t('mapas.pipeline.niveis.paineis.minimapa'))}
      ${pill('mn-aj-nomes-mm', cfg.nomesMinimapa, t('mapas.pipeline.niveis.paineis.nomes_no_minimapa'), t('mapas.pipeline.niveis.paineis.escreve_no_minimapa_o_nome'))}
    </div>
    <small class="mn-aj-nota">${t('mapas.pipeline.niveis.paineis.travando_o_desenho_leve_durante')}</small>
    <div class="rodape-aj"><button class="btn btn-xs btn-muted" id="mn-aj-padrao">${t('mapas.pipeline.niveis.paineis.voltar_ao_padrao')}</button><button class="btn btn-xs btn-muted" id="mn-aj-fechar">${t('comum.fechar')}</button></div>`;
  const rotulo = (id, texto) => { const b = aj.querySelector('#' + id)?.closest('.campo').querySelector('label b'); if (b) b.textContent = texto; };
  aj.querySelector('#mn-aj-duracao').oninput = e => { cfg.duracao = +e.target.value; rotulo('mn-aj-duracao', `${cfg.duracao} ms`); mnMudouCfg(false); };
  aj.querySelector('#mn-aj-folga').oninput = e => { cfg.folga = +e.target.value; rotulo('mn-aj-folga', `${cfg.folga}px`); mnMudouCfg(true); };
  aj.querySelectorAll('[data-anim]').forEach(b => b.onclick = () => {
    cfg.animacao = b.dataset.anim;
    mnMudouCfg(false);
    mnDesenharAjustes();
  });
  aj.querySelector('#mn-aj-minimapa').onclick = e => { e.preventDefault(); cfg.minimapa = !cfg.minimapa; mnMudouCfg(false); mnDesenharAjustes(); };
  aj.querySelector('#mn-aj-nomes-mm').onclick = e => { e.preventDefault(); cfg.nomesMinimapa = !cfg.nomesMinimapa; mnMudouCfg(false); mnDesenharAjustes(); };
  aj.querySelector('#mn-aj-padrao').onclick = () => { _mn.cfg = { ...MN_CFG_PADRAO }; mnMudouCfg(true, true); mnDesenharAjustes(); };
  aj.querySelector('#mn-aj-fechar').onclick = () => aj.classList.remove('visivel');
}

// relayout: o layout mudou (a folga); reenquadrar: mudou tanto que o zoom de
// antes não quer dizer mais a mesma coisa.
function mnMudouCfg(relayout, reenquadrar = false) {
  mnSalvarCfg();
  if (reenquadrar && relayout) {
    _mn.nivel = 1; _mn.override.clear(); _mn.raizAtual = _mn.arv.raiz;
    mnDesenhar(); mnEnquadrar();
  } else if (relayout) { mnDesenhar(); mnAplicarVisao(); }
  else { mnAtualizarRegua(); mnDesenharMinimapa(); }
}

// ── painel da direita ────────────────────────────────────────────────────────

function mnCaminhoDe(n) { const tt = []; for (let p = n.pai; p && p.id !== 'P'; p = p.pai) tt.unshift(p.nome); return tt.join(' › '); }

function mnItem(n, extra = '') {
  const icone = n.tipo === 'cadeia' && n.dados.icone ? n.dados.icone + ' ' : '';
  return `<div class="item" data-ir="${escapeHtml(n.id)}"><b>${icone}${escapeHtml(n.nome)}</b>${extra}${n.descricao ? `<div class="d">${escapeHtml(n.descricao)}</div>` : ''}</div>`;
}

// De onde vem o texto do cartão (F71). Nada aqui é escrito pela tela.
function mnOrigemDoTexto(n) {
  if (n.tipo === 'arquivo') return n.dados.descricao_da_documentacao ? t('mapas.pipeline.niveis.paineis.sintese_da_documentacao_tecnica') : t('mapas.pipeline.niveis.paineis.frase_por_molde_o_arquivo');
  if (n.semEntrada) return t('mapas.pipeline.niveis.paineis.texto_fixo_do_programa');
  return { area: t('mapas.pipeline.niveis.paineis.resumo_da_area'), bloco: t('mapas.pipeline.niveis.paineis.resumo_do_bloco'), cadeia: t('mapas.pipeline.niveis.paineis.resumo_da_cadeia') }[n.tipo] + (' ' + t('mapas.pipeline.niveis.paineis.rotina_pipeline'));
}

function mnSelecionar(n) {
  if (!n || n.tipo === 'programa') return mnFecharPainel();
  _mn.selecionado = n;
  _mn.el.raiz.classList.add('com-painel');
  const setas = _mn.arv.setas;
  const icone = n.tipo === 'cadeia' && n.dados.icone ? n.dados.icone + ' ' : '';
  // no painel, o arquivo mostra a Síntese inteira; no cartão, só a primeira frase
  const texto = n.tipo === 'arquivo' && n.dados.sintese ? n.dados.sintese : mnTextoDesc(n);
  let h = `<span class="p-tipo" style="--cor:${n.cor}">${t('mapas.pipeline.niveis.paineis.nivel_2', [MN_TIPO_NOME[n.tipo], n.prof])}</span><h2>${icone}${escapeHtml(n.nome)}</h2><div class="p-caminho">${escapeHtml(mnCaminhoDe(n) || _mn.D.projeto)}</div>`;
  h += `<div class="p-gerado"><div class="t">✦ ${mnOrigemDoTexto(n)}</div>${escapeHtml(texto)}</div>`;
  const podeAbrir = n !== _mn.raizAtual && (n.tipo !== 'arquivo' || n.dados.funcoes.length);
  h += `<div class="p-botoes">${podeAbrir ? `<button class="btn btn-xs btn-muted" id="mn-p-alternar">${n.aberto ? t('mapas.pipeline.niveis.paineis.fechar') : t('mapas.pipeline.niveis.paineis.abrir_so_este')}</button>` : ''}${n.tipo !== 'arquivo' ? `<button class="btn btn-xs btn-muted" id="mn-p-entrar" title="${t('mapas.pipeline.niveis.paineis.mostra_so_este_cartao_com')}">${t('mapas.pipeline.niveis.paineis.entrar')}</button>` : ''}<button class="btn btn-xs btn-muted" id="mn-p-centralizar">${t('mapas.pipeline.niveis.paineis.centralizar')}</button></div>`;
  mnHubsSobDemanda(n);
  const ligadas = setas.filter(s => s.desenhavel && (mnDentroDe(s.de, n) || mnDentroDe(s.para, n)));
  h += `<div class="nota">${ligadas.length ? `${t('mapas.pipeline.niveis.paineis.ligac_no_mapa_clique_no', [ligadas.length, ligadas.length > 1 ? t('mapas.pipeline.niveis.paineis.oes_marcadas') : t('mapas.pipeline.niveis.paineis.ao_marcada')])}` : t('mapas.pipeline.niveis.paineis.nenhuma_ligacao_a_vista_neste')}</div>`;
  // as ligações com frase (entre áreas ou entre blocos) que saem ou chegam em n
  const conversa = (tipo, titulo) => {
    const fl = setas.filter(s => s.tipo === tipo && (s.de === n || s.para === n));
    if (fl.length) h += `<h3>${titulo}</h3>` + fl.map(s => { const o = s.de === n ? s.para : s.de; return `<div class="fluxo-a" data-ir="${o.id}">${s.de === n ? '→' : '←'} <b>${escapeHtml(o.nome)}</b> <i>${escapeHtml(s.rotulo)}</i></div>`; }).join('');
  };
  if (n.tipo === 'area') {
    h += `<div class="kv" style="margin-top:8px"><span>${t('comum.blocos_min')}</span><span>${n.nBlocos}</span><span>${t('comum.cadeias_min')}</span><span>${n.nCad}</span><span>${t('comum.arquivos_min')}</span><span>${n.nArq}</span><span>${t('comum.passos_min')}</span><span>${n.nPassos}</span></div>`;
    h += `<h3>${t('mapas.pipeline.niveis.paineis.blocos_desta_area_nivel_2')}</h3>` + n.filhos.map(b => mnItem(b, ` <span class="d">${t('mapas.pipeline.niveis.paineis.cadeia', [b.id, b.nCad, tPlural(b.nCad)])}</span>`)).join('');
    conversa('area', t('mapas.pipeline.niveis.paineis.como_conversa_com_as_outras'));
  }
  if (n.tipo === 'bloco') {
    h += `<div class="kv" style="margin-top:8px"><span>${t('comum.cadeias_min')}</span><span>${n.nCad}</span><span>${t('mapas.pipeline.niveis.paineis.arquivos_do_bloco')}</span><span>${n.dados.arquivos.length}</span><span>${t('comum.passos_min')}</span><span>${n.nPassos}</span></div>`;
    h += `<h3>${t('mapas.pipeline.niveis.paineis.cadeias_deste_bloco_nivel_3')}</h3>` + n.filhos.map(c => mnItem(c, ` <span class="d">${t('mapas.pipeline.niveis.paineis.passos', [c.id, c.dados.passos.length])}</span>`)).join('');
    conversa('bloco', t('mapas.pipeline.niveis.paineis.como_conversa_com_os_outros'));
    if (n.dados.arquivos.length) h += `<h3>${t('mapas.pipeline.niveis.paineis.arquivos_do_bloco_2')}</h3>` + n.dados.arquivos.map(a => `<div class="passo">${escapeHtml(mnBase(a))} <span class="d">${escapeHtml(mnPastaCurta(a))}</span></div>`).join('');
  }
  if (n.tipo === 'cadeia') {
    const c = n.dados;
    h += `<div class="kv" style="margin-top:8px"><span>${t('mapas.pipeline.niveis.paineis.gatilho')}</span><span>${c.icone || ''} ${escapeHtml(c.gatilho || '—')}</span><span>${t('mapas.pipeline.niveis.paineis.comeca_em')}</span><span>${escapeHtml(mnBase(c.comeca_em || '—'))}</span></div>`;
    const hubs = setas.filter(s => s.tipo === 'hub' && (s.de === n || s.para === n));
    if (hubs.length) h += `<h3>${t('mapas.pipeline.niveis.paineis.divide_arquivos_de_apoio_com')}</h3>` + hubs.map(s => { const o = s.de === n ? s.para : s.de; return `<div class="fluxo-a" data-ir="${o.id}"><b>${escapeHtml(o.nome)}</b> <i>${s.comuns.map(mnBase).join(', ')}</i></div>`; }).join('');
    h += `<h3>${t('mapas.pipeline.niveis.paineis.arquivos_nivel_4')}</h3>` + n.filhos.map(f => mnItem(f, ` <span class="d">${t('comum.fase_n', [f.fase])}</span>`)).join('');
    h += `<h3>${t('mapas.pipeline.niveis.paineis.passos_na_ordem')}</h3>`;
    let fase = null;
    c.passos.forEach(p => {
      if (p.fase !== fase) { fase = p.fase; h += `<div class="fase-t">${t('comum.fase_n', [fase])}</div>`; }
      h += `<div class="passo"><span class="n">${p.n}</span>${escapeHtml(mnBase(p.de))} → ${escapeHtml(mnBase(p.para))} · <code>${escapeHtml(p.via)}</code>${p.descricao ? `<div class="d">${escapeHtml(p.descricao)}</div>` : ''}</div>`;
    });
  }
  if (n.tipo === 'arquivo') {
    h += `<div class="kv" style="margin-top:8px"><span>${t('mapas.pipeline.niveis.paineis.caminho')}</span><span>${escapeHtml(n.dados.arquivo.replace(/^Program\/Code\//, ''))}</span><span>${t('mapas.pipeline.niveis.paineis.fase')}</span><span>${n.fase}</span><span>${t('comum.cadeia_min')}</span><span>${escapeHtml(n.pai.id)} · ${escapeHtml(n.pai.nome)}</span></div>`;
    h += `<h3>${t('mapas.pipeline.niveis.paineis.funcoes_nivel_5')}</h3>` + n.dados.funcoes.map(f => `<div class="passo"><span class="n">${f.n}</span>${f.dir === 'recebe' ? ('<span style="color:var(--mint)">' + t('mapas.pipeline.niveis.paineis.atende') + '</span>') : ('<span style="color:var(--amber)">' + t('mapas.pipeline.niveis.paineis.chama') + '</span>')} <code>${escapeHtml(f.nome)}</code> ${f.dir === 'recebe' ? 'de' : 'em'} ${escapeHtml(mnBase(f.outro))}${f.descricao ? `<div class="d">${escapeHtml(f.descricao)}</div>` : ''}</div>`).join('');
    h += `<div class="nota">${t('mapas.pipeline.niveis.paineis.a_frase_de_cada_funcao')}</div>`;
  }
  const painel = document.getElementById('mn-painel-conteudo');
  painel.innerHTML = h;
  painel.querySelectorAll('[data-ir]').forEach(el => el.onclick = () => mnIrPara(_mn.arv.porId.get(el.dataset.ir)));
  document.getElementById('mn-p-alternar')?.addEventListener('click', () => { mnAlternar(n); mnSelecionar(n); });
  document.getElementById('mn-p-entrar')?.addEventListener('click', () => mnEntrar(n));
  document.getElementById('mn-p-centralizar').onclick = () => mnCentralizar(n);
  mnAplicarDestaques(); mnAtualizarRegua(); mnDesenharMinimapa();
}

function mnFecharPainel() {
  _mn.selecionado = null;
  _mn.el.raiz.classList.remove('com-painel');
  document.getElementById('mn-painel-conteudo').innerHTML = '';
  mnAplicarDestaques(); mnDesenharMinimapa();
}

function mnIrPara(n) {
  for (let p = n.pai; p && p !== _mn.arv.raiz; p = p.pai) if (!p.aberto) _mn.override.set(p.id, true);
  if (!mnDentroDe(n, _mn.raizAtual)) _mn.raizAtual = _mn.arv.raiz;
  mnDesenhar(); mnCentralizar(n); mnSelecionar(n);
}

function mnEntrar(n) {
  _mn.raizAtual = n || _mn.arv.raiz; _mn.override.clear();
  _mn.nivel = Math.max(_mn.nivel, Math.min(MN_NIVEIS.length, (_mn.raizAtual.prof || 0) + 1));
  mnDesenhar(); mnEnquadrar();
  _mn.el.camera.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 250 });
  if (_mn.selecionado && !mnDentroDe(_mn.selecionado, _mn.raizAtual)) mnFecharPainel();
}
