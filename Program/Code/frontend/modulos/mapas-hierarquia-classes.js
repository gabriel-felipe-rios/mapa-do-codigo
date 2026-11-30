// ═════════════════════════════════════ MAPAS: Hierarquia de classes ══
// Quem herda de quem (D91), lido do que o Índice do código gravou: a herança de
// `get_hierarquia_classes` e os métodos, campos e usos de cada classe de
// `get_estado_programa` (os mesmos do Estado do programa — D42a: a classe aparece
// lá e aqui). Só entra a herança escrita direto no código.
//
// A tela é a do preview aceito (discussão «Melhorias gerais do programa», D38b,
// D59): a árvore à esquerda com a busca em cima; duas vistas — «Árvore» (detalhe
// e coluna de código) e «Diagrama» (a família desenhada em caixas, com os
// métodos; a seta aponta para a classe-mãe; clicar numa caixa muda o detalhe).
// Os números da tela ficam no «Números ▾» (D12).

let _hcClasses = null;          // [{chave, nome, arquivo, linha, pais, paiProj, fora, filhas, metodos, campos, usam}]
let _hcSel = null;              // chave da classe aberta
let _hcFiltro = 'todas';        // todas | proj | fora | soltas
let _hcVista = 'arvore';        // arvore | diagrama
let _hcCodAlvo = null;          // 'met|i' | 'cria|i' | null (a própria classe)
const _hcFechados = new Set();

function _hcLimpar() { _hcClasses = null; _hcSel = null; _hcCodAlvo = null; }

function _hcMontar(hier, classes, metodos) {
  const lista = classes.map(c => ({
    chave: `${c.nome}@${c.arquivo}:${c.linha}`, nome: c.nome, arquivo: c.arquivo, linha: c.linha,
    pais: (c.herda || '').split(',').map(s => s.trim()).filter(Boolean),
    campos: c.campos || [], usam: c.usam || [], filhas: [], metodosProprios: [],
  }));
  // A herança de `get_hierarquia_classes` vale mais que a do índice de classes quando ela tiver
  // mais pais (é a mesma leitura, mas confere): fica a união.
  (hier || []).forEach(h => {
    const c = lista.find(x => x.nome === h.nome && x.arquivo === h.arquivo && x.linha === h.linha);
    if (c) (h.herda || []).forEach(p => { if (!c.pais.includes(p)) c.pais.push(p); });
  });
  const porNome = new Map();
  lista.forEach(c => { if (!porNome.has(c.nome)) porNome.set(c.nome, c); });
  const achar = p => porNome.get(p) || porNome.get(p.split('.').pop()) || null;
  lista.forEach(c => {
    c.paisProj = c.pais.map(achar).filter(x => x && x !== c);
    c.paiProj = c.paisProj[0] || null;
    c.fora = c.pais.length > 0 && !c.paisProj.length;
  });
  lista.forEach(c => c.paisProj.forEach(p => { if (!p.filhas.includes(c)) p.filhas.push(c); }));
  (metodos || []).forEach(m => {
    const c = lista.find(x => x.nome === m.classe && x.arquivo === m.arquivo);
    if (c) c.metodosProprios.push([m.nome.split('.').pop(), m.linha, m.arquivo]);
  });
  lista.forEach(c => c.metodosProprios.sort((a, b) => a[1] - b[1]));
  // Métodos com a origem: própria · sobrescreve:Mãe · herdada:Mãe (só herança do projeto).
  lista.forEach(c => {
    const ancestrais = [];
    for (let p = c.paiProj, guarda = 0; p && guarda < 30 && !ancestrais.includes(p); p = p.paiProj, guarda++) ancestrais.push(p);
    const nomesDe = a => new Set(a.metodosProprios.map(m => m[0]));
    c.metodos = c.metodosProprios.map(([m, l, a]) => {
      const dono = ancestrais.find(x => nomesDe(x).has(m));
      return [m, l, dono ? `sobrescreve:${dono.nome}` : 'propria', a];
    });
    const vistos = new Set(c.metodos.map(m => m[0]));
    ancestrais.forEach(x => x.metodosProprios.forEach(([m, l, a]) => {
      if (!vistos.has(m)) { vistos.add(m); c.metodos.push([m, l, `herdada:${x.nome}`, a]); }
    }));
  });
  return lista.sort((a, b) => a.nome.localeCompare(b.nome) || a.arquivo.localeCompare(b.arquivo));
}

async function renderHierarquiaClasses() {
  const corpo = document.getElementById('hierarquia-classes-corpo');
  if (!corpo) return;
  mdLigar(corpo, _hcClique);
  if (!_hcClasses) {
    corpo.innerHTML = ('<div class="mapa-placeholder">' + t('comum.lendo_o_indice') + '</div>');
    try {
      const [h, c, m] = await Promise.all([mdBuscar('get_hierarquia_classes'),
        mdBuscar('get_estado_programa', 'classes'), mdBuscar('get_estado_programa', 'metodos')]);
      _hcClasses = _hcMontar(h.classes, c.itens, m.itens);
    } catch (erro) {
      corpo.innerHTML = mdMensagemDeErro(erro);
      return;
    }
  }
  _hcDesenhar();
}

function _hcClique(grupo, valor) {
  if (grupo === 'sel') { _hcSel = valor; _hcCodAlvo = null; }
  else if (grupo === 'dobra') { _hcFechados.has(valor) ? _hcFechados.delete(valor) : _hcFechados.add(valor); }
  else if (grupo === 'tudo') {
    if (valor === 'fechar') _hcClasses.forEach(c => c.filhas.length && _hcFechados.add(c.chave));
    else _hcFechados.clear();
  } else if (grupo === 'filtro') { _hcFiltro = valor; }
  else if (grupo === 'vista') { _hcVista = valor; _hcCodAlvo = null; }
  else if (grupo === 'met' || grupo === 'cria') { _hcCodAlvo = `${grupo}|${valor}`; _hcAbrirCodigo(); _hcMarcar(); return; }
  else return;
  _hcDesenhar();
}

const _hcDesc = (c, vistos = new Set()) => c.filhas.reduce((s, f) => {
  if (vistos.has(f)) return s;
  vistos.add(f);
  return s + 1 + _hcDesc(f, vistos);
}, 0);

function _hcRamo(c, nivel, caminho, sel) {
  if (caminho.has(c)) return '';
  const aberto = !_hcFechados.has(c.chave);
  const n = c.filhas.length ? _hcDesc(c) : 0;
  let h = `<div class="si-sym-row hc-linha${c === sel ? ' active' : ''}" data-md="sel|${mdEsc(c.chave)}" data-arquivo="${mdEsc(c.arquivo)}"`
    + ` data-metodo="${mdEsc(c.metodosProprios.map(m => m[0]).join(' '))}" style="padding-left:${10 + nivel * 18}px">`
    + `<span class="si-sym-alvo"><span class="hc-dobra"${c.filhas.length ? ` data-md="dobra|${mdEsc(c.chave)}"` : ''}>${c.filhas.length ? (aberto ? '▾' : '▸') : '·'}</span>`
    + `<span class="ts-sym-name">${mdEsc(c.nome)}</span></span>`
    + (n ? `<span class="si-sym-tipo hc-abaixo">${t('mapas.hierarquia.classes.n_abaixo', [n])}</span>` : '') + '</div>';
  if (aberto) {
    const prox = new Set(caminho); prox.add(c);
    c.filhas.forEach(f => { h += _hcRamo(f, nivel + 1, prox, sel); });
  }
  return h;
}

function _hcMini(c) {
  const cadeia = [];
  for (let p = c.paiProj, guarda = 0; p && guarda < 30 && !cadeia.includes(p); p = p.paiProj, guarda++) cadeia.unshift(p);
  let s = '', ind = 0;
  const raiz = cadeia[0] || c;
  if (raiz.fora) { s += `${t('mapas.hierarquia.classes.de_fora_do_projeto', [mdEsc(raiz.pais.join(', '))])}`; ind++; }
  cadeia.forEach(p => { s += `${'   '.repeat(ind)}${ind ? '└ ' : ''}${mdEsc(p.nome)}\n`; ind++; });
  s += `${'   '.repeat(ind)}${ind ? '└ ' : ''}<span class="eu">${mdEsc(c.nome)}</span>\n`;
  c.filhas.forEach(f => { s += `${'   '.repeat(ind + 1)}└ ${mdEsc(f.nome)}${f.filhas.length ? `  (+${_hcDesc(f)})` : ''}\n`; });
  return `<div class="hc-mini-arvore">${s}</div>`;
}

function _hcDetalhe(c) {
  const conta = p => c.metodos.filter(m => m[2].startsWith(p)).length;
  const solta = !c.pais.length && !c.filhas.length;
  const tipoSelo = solta ? mdSelo(t('mapas.hierarquia.classes.solta'), 'cinza') : c.fora ? mdSelo(t('mapas.hierarquia.classes.herda_de_fora_do_projeto'), 'ambar')
    : c.paiProj ? mdSelo(t('mapas.hierarquia.classes.herda'), 'azul') : mdSelo(t('mapas.hierarquia.classes.base'), 'verde');
  const origem = o => o === 'propria' ? mdSelo(t('mapas.hierarquia.classes.propria'), 'verde')
    : o.startsWith('herdada') ? mdSelo((t('mapas.hierarquia.classes.herdada_de') + ' ') + o.split(':')[1], 'cinza') : mdSelo(t('mapas.hierarquia.classes.sobrescreve_x', [o.split(':')[1]]), 'ambar');
  return mdCabecalhoItem(c.nome, mdSelo(t('comum.classe'), 'instrucao') + tipoSelo, `${c.arquivo}:${c.linha}`)
    + mdNums([[conta('propria'), t('mapas.hierarquia.classes.metodos_proprios')], [conta('herdada'), t('mapas.hierarquia.classes.herdados_min')], [conta('sobrescreve'), t('mapas.hierarquia.classes.sobrescritos_min')],
      [c.campos.length, t('mapas.estado.campos_min')], [c.filhas.length, t('mapas.estado.filhas_min')], [c.usam.length, t('mapas.hierarquia.classes.lugares_que_criam')]])
    + (c.paisProj.length > 1 ? mdDef(t('mapas.hierarquia.classes.herda_tambem_de'), mdEsc(c.paisProj.slice(1).map(p => p.nome).join(', '))) : '')
    + mdSecao(t('mapas.hierarquia.classes.a_familia'), _hcMini(c))
    + mdSecao(`${t('mapas.hierarquia.classes.metodos', [c.metodos.length])}`, c.metodos.length
      ? `<table class="md-tabela"><tr><th>${t('comum.metodo')}</th><th>${t('mapas.hierarquia.classes.de_onde_vem')}</th><th>${t('mapas.hierarquia.classes.linha')}</th></tr>`
        + c.metodos.map(([m, l, o], i) => `<tr data-md="met|${i}"${_hcCodAlvo === 'met|' + i ? ' class="md-marcado"' : ''}>`
          + `<td><code>${mdEsc(m)}()</code></td><td>${origem(o)}</td><td>${l}</td></tr>`).join('') + '</table>'
      : mdVazio(t('mapas.hierarquia.classes.nenhum_metodo')))
    + mdSecao(`${t('mapas.hierarquia.classes.campos', [c.campos.length])}`, c.campos.map(x => `<code class="md-codigo-solto">self.${mdEsc(x)}</code>`).join('') || mdVazio(t('mapas.hierarquia.classes.nenhum_campo_proprio')))
    + mdSecao(`${t('mapas.hierarquia.classes.quem_cria_ou_usa', [c.usam.length])}`, c.usam.map((u, i) =>
      `<div class="si-usage-item md-clicavel${_hcCodAlvo === 'cria|' + i ? ' md-marcado' : ''}" data-md="cria|${i}"><span class="si-usage-loc">${mdEsc(u.arquivo)}:${u.linha}</span>`
      + `<span class="si-usage-snip">${mdEsc(mdNomeFn(u.fn))}${u.trecho ? ` · <code>${mdEsc(u.trecho)}</code>` : ''}</span></div>`).join('')
      || mdVazio(t('mapas.hierarquia.classes.ninguem_cria_esta_classe_diretamente')));
}

function _hcRaiz(c) {
  let x = c;
  for (let guarda = 0; x.paiProj && guarda < 30; guarda++) x = x.paiProj;
  return x;
}

// A família em caixas: a raiz em cima, as filhas embaixo, a seta apontando para a mãe.
function _hcDiagrama(c) {
  const raiz = _hcRaiz(c);
  const niveis = [];
  const vistos = new Set([raiz]);
  const fila = [[raiz, 0]];
  while (fila.length) {
    const [x, n] = fila.shift();
    (niveis[n] = niveis[n] || []).push(x);
    x.filhas.forEach(f => { if (!vistos.has(f)) { vistos.add(f); fila.push([f, n + 1]); } });
  }
  const W = 190, LH = 15, GAPX = 40, GAPY = 70;
  const proprios = x => x.metodos.filter(m => !m[2].startsWith('herdada'));
  const alt = x => 34 + Math.min(proprios(x).length, 4) * LH + 10;
  const largura = Math.max(...niveis.map(l => l.length)) * (W + GAPX) + 40;
  const pos = new Map();
  let y = 30;
  niveis.forEach(l => {
    const hmax = Math.max(...l.map(alt));
    const x0 = (largura - l.length * (W + GAPX) + GAPX) / 2;
    l.forEach((x, i) => pos.set(x, [x0 + i * (W + GAPX), y, alt(x)]));
    y += hmax + GAPY;
  });
  const fora = raiz.fora;
  const topo = fora ? 60 : 0;
  let s = `<svg class="hc-svg" width="${largura}" height="${y + topo}" viewBox="0 ${-topo} ${largura} ${y + topo}">`
    + '<defs><marker id="hc-m" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto">'
    + '<path d="M1 1L11 6L1 11z" class="hc-ponta"/></marker></defs>';
  if (fora) {
    const [px, py] = pos.get(raiz);
    s += `<rect class="hc-fora" x="${px}" y="-50" width="${W}" height="30" rx="8"/>`
      + `<text x="${px + W / 2}" y="-31" text-anchor="middle" class="hc-fora-txt">${t('mapas.hierarquia.classes.de_fora', [mdEsc(mdEncurta(raiz.pais.join(', '), 26))])}</text>`
      + `<line class="hc-seta" x1="${px + W / 2}" y1="${py}" x2="${px + W / 2}" y2="-20" marker-end="url(#hc-m)"/>`;
  }
  pos.forEach(([cx, cy], x) => x.paisProj.forEach(p => {
    if (!pos.has(p)) return;
    const [px, py, ph] = pos.get(p);
    s += `<path class="hc-seta" d="M${cx + W / 2} ${cy} C${cx + W / 2} ${cy - GAPY / 2} ${px + W / 2} ${py + ph + GAPY / 2} ${px + W / 2} ${py + ph + 1}" marker-end="url(#hc-m)"/>`;
  }));
  pos.forEach(([x, yy, h], k) => {
    const ps = proprios(k);
    s += `<g class="hc-no${k === c ? ' sel' : ''}" data-md="sel|${mdEsc(k.chave)}"><title>${mdEsc(k.arquivo)}:${k.linha}</title>`
      + `<rect x="${x}" y="${yy}" width="${W}" height="${h}" rx="8"/>`
      + `<text x="${x + 12}" y="${yy + 21}" class="hc-no-nome">${mdEsc(mdEncurta(k.nome, 22))}</text>`
      + `<line class="hc-no-linha" x1="${x}" y1="${yy + 30}" x2="${x + W}" y2="${yy + 30}"/>`
      + ps.slice(0, 4).map((m, i) => `<text x="${x + 12}" y="${yy + 46 + i * LH}" class="hc-no-met">${m[2].startsWith('sobrescreve') ? '↻ ' : '+ '}${mdEsc(mdEncurta(m[0], 22))}()</text>`).join('')
      + (ps.length > 4 ? `<text x="${x + W - 10}" y="${yy + h - 6}" text-anchor="end" class="hc-no-mais">+${ps.length - 4}</text>` : '') + '</g>';
  });
  return s + '</svg>';
}

function _hcAbrirCodigo() {
  const cod = document.querySelector('#hierarquia-classes-corpo .md-col-cod');
  const c = _hcClasses.find(x => x.chave === _hcSel);
  if (!cod || !c) return;
  if (_hcCodAlvo && _hcCodAlvo.startsWith('met|')) {
    const [m, l, , a] = c.metodos[+_hcCodAlvo.slice(4)] || [];
    if (m) return mdCodigoCarregar(cod, `${c.nome}.${m}`, a || c.arquivo, l);
  } else if (_hcCodAlvo && _hcCodAlvo.startsWith('cria|')) {
    const u = c.usam[+_hcCodAlvo.slice(5)];
    if (u) return mdCodigoCarregar(cod, mdNomeFn(u.fn), u.arquivo, u.linha);
  }
  mdCodigoCarregar(cod, c.nome, c.arquivo, c.linha);
}

function _hcMarcar() {
  document.querySelectorAll('#hierarquia-classes-corpo .md-marcado').forEach(e => e.classList.remove('md-marcado'));
  if (_hcCodAlvo) {
    const el = document.querySelector(`#hierarquia-classes-corpo [data-md="${_hcCodAlvo}"]`);
    if (el) el.classList.add('md-marcado');
  }
}

function _hcDesenhar() {
  const corpo = document.getElementById('hierarquia-classes-corpo');
  const classes = _hcClasses;
  if (!classes.length) {
    corpo.innerHTML = ('<div class="mp-info">' + t('mapas.hierarquia.classes.nenhuma_classe_encontrada_neste_proj') + '</div>');
    return;
  }
  const sel = classes.find(c => c.chave === _hcSel) || classes[0];
  _hcSel = sel.chave;
  const raizes = classes.filter(c => !c.paiProj);
  const doProj = raizes.filter(c => !c.fora && c.filhas.length);
  const fora = raizes.filter(c => c.fora);
  const soltas = raizes.filter(c => !c.fora && !c.filhas.length);
  const fundura = (c, caminho) => {
    const prox = new Set(caminho); prox.add(c);
    const filhas = c.filhas.filter(f => !prox.has(f));
    return filhas.length && prox.size < 30 ? 1 + Math.max(...filhas.map(f => fundura(f, prox))) : 1;
  };
  const maisFunda = Math.max(1, ...raizes.map(c => fundura(c, new Set())));
  const numeros = mdNumerosBotao([[t('mapas.hierarquia.classes.classes'), classes.length], [t('comum.base'), raizes.length], [t('mapas.hierarquia.classes.herdam'), classes.length - raizes.length],
    [t('mapas.hierarquia.classes.familia_mais_funda'), t(maisFunda === 1 ? 'comum.1_nivel' : 'comum.n_niveis', [maisFunda])]]);
  const vistas = `<div class="mapa-toggle">${mdBotoes([['arvore', t('mapas.hierarquia.classes.arvore')], ['diagrama', t('mapas.hierarquia.classes.diagrama')]], _hcVista, 'vista')}</div>`;
  let arv = '';
  const grupo = (tt, arr) => `<div class="md-grupo hc-grupo">${tt}<span class="md-grupo-n">${arr.length}</span></div>` + arr.map(c => _hcRamo(c, 0, new Set(), sel)).join('');
  if (_hcFiltro === 'todas' || _hcFiltro === 'proj') arv += grupo(t('mapas.hierarquia.classes.familias_do_projeto'), doProj);
  if (_hcFiltro === 'todas' || _hcFiltro === 'fora') arv += grupo(t('mapas.hierarquia.classes.herdam_de_fora_do_projeto'), fora);
  if (_hcFiltro === 'todas' || _hcFiltro === 'soltas') arv += grupo(t('mapas.hierarquia.classes.soltas_sem_mae_nem_filhas'), soltas);
  const acima = mdFichas([['todas', t('comum.todas')], ['proj', t('mapas.hierarquia.classes.do_projeto')], ['fora', t('mapas.hierarquia.classes.herdam_de_fora')], ['soltas', t('mapas.hierarquia.classes.soltas')]], _hcFiltro, 'filtro')
    + `<div class="arvp-barra"><span class="arvp-barra-titulo">${t('mapas.hierarquia.classes.classes')}</span>`
    + `<button class="btn-icon" type="button" data-md="tudo|abrir" title="${t('comum.expandir_tudo')}">⊞</button>`
    + `<button class="btn-icon" type="button" data-md="tudo|fechar" title="${t('comum.retrair_tudo')}">⊟</button></div>`;
  const busca = mdBuscaHtml('hierarquia-classes', t('mapas.hierarquia.classes.buscar_classe'), [['nome', t('comum.por_nome')], ['metodo', t('mapas.hierarquia.classes.por_metodo')]]);
  const lista = `<div class="md-col-lista">${busca}${acima}<div class="si-symbol-list">${arv}</div></div>`;
  const resto = _hcVista === 'diagrama'
    ? `<div class="md-col-det hc-col-diagrama"><div class="fx-legenda"><span>${t('mapas.hierarquia.classes.metodo_proprio')}</span><span>${t('mapas.hierarquia.classes.sobrescreve_o_da_mae')}</span>`
      + `<span>${t('mapas.hierarquia.classes.a_seta_aponta_para_a')}</span></div><div class="hc-diagrama">${_hcDiagrama(sel)}</div></div>`
      + `<div class="md-col-cod hc-col-detalhe"><div class="si-detail-content">${_hcDetalhe(sel)}</div></div>`
    : `<div class="md-col-det"><div class="si-detail-content">${_hcDetalhe(sel)}</div></div><div class="md-col-cod"></div>`;
  corpo.innerHTML = mdTopo(numeros, mdAjudaInline('btn-recarregar-hierarquia-classes'), vistas)
    + `<div class="md-tela dados-layout">${lista}${resto}</div>`;
  mdFiltrarLista(corpo);
  const ativo = corpo.querySelector('.si-symbol-list .si-sym-row.active');
  // Só a lista rola até o ativo (scrollIntoView rolaria também a página).
  if (ativo) { const l = ativo.parentElement; l.scrollTop = ativo.offsetTop - l.offsetTop - l.clientHeight / 2; }
  if (_hcVista === 'arvore') _hcAbrirCodigo();
}
