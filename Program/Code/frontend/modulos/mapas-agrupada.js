// ══════════════════════════════════════ MAPAS: VISTA «AGRUPADA POR PASTA» ══
// Uma vista só para as três matrizes (Dependências, Operações de disco e Por
// tipo). É só outra forma de ver o mesmo dado — os arquivos agrupados sob o nome
// da pasta, cada célula um número pintado — e por isso quem calcula o valor é o
// mapa, não este módulo: ele recebe um `cfg` e desenha.
//
//   cfg = {
//     chave,                       prefixo dos ids da tela (`mio-matriz`, `tipos`, `matriz`)
//     marca: 'numero' | 'ponto',   o que a célula mostra
//     substantivo, queQuem, queTem, dica,   as frases do painel
//     colunas(estado)  → [{ k, nome, rgb, ic?, familia? }]
//     linhas(modo)     → [{ id, nome, pasta, sub? }]      modo = 'arquivo' | 'pasta'
//     valor(linha, coluna) → número
//     itens(linha, coluna, n) → [{ ic, nome, meta?, linhas? }]  (ou { lista, aviso })
//     comTotal,                    coluna Total à direita (só Operações de disco)
//     cabecalho: 'miom' | 'barra', miom = os cabeçalhos da Matriz de Operações
//     painelDireita,               false na Matriz de Dependências (D44): a informação sai embaixo
//   }
//   estado = { vista, modo, busca, sel, col, row, zoom }   (um por mapa, na memória)

// Separa linha e coluna no `data-cel` (um caractere que nenhum caminho tem).
const AGR_SEP = '\u2063';

function mapaEstadoNovo() {
  return { vista: 'matriz', modo: 'arquivo', busca: '', sel: null, col: null, row: null, zoom: 1 };
}

// Trocar de linhas (arquivo/pasta) invalida a seleção: os ids mudam.
function _agrLimparSelecao(estado) {
  estado.sel = null; estado.col = null; estado.row = null;
}

// Mostra/esconde os controles de uma tela conforme a vista. Os controles que só
// valem para uma vista levam `data-so-vista="matriz"` ou `"agrupada"`.
function mapaVistaAplicar(abaId, vista) {
  document.querySelectorAll(`#${abaId} [data-so-vista]`).forEach(el => {
    el.classList.toggle('hidden', el.dataset.soVista !== vista);
  });
}

// Linhas «por pasta» a partir das linhas «por arquivo»: soma as contagens dos
// arquivos de cada pasta. `contagem` é um objeto { chave: n }; `entradas`, se
// houver, são concatenadas (o painel lista as que estão por trás do número).
function mapaAgruparPorPasta(arquivos) {
  const pastas = new Map();
  arquivos.forEach(a => {
    const pasta = a.pasta || '';
    if (!pastas.has(pasta)) {
      pastas.set(pasta, { id: pasta || '(raiz)', nome: (pasta || '(raiz)') + '/', pasta, n: 0, contagem: {}, entradas: [] });
    }
    const p = pastas.get(pasta);
    p.n += 1;
    if (a.entradas) p.entradas.push(...a.entradas);
    Object.keys(a.contagem || {}).forEach(k => { p.contagem[k] = (p.contagem[k] || 0) + a.contagem[k]; });
  });
  return [...pastas.values()]
    .sort((x, y) => x.pasta.localeCompare(y.pasta))
    .map(p => ({ ...p, sub: t(p.n === 1 ? 'comum.1_arquivo' : 'comum.n_arquivos', [p.n]) }));
}

function _agrItens(cfg, linha, coluna, n) {
  const r = cfg.itens(linha, coluna, n);
  return Array.isArray(r) ? { lista: r, aviso: '' } : { lista: r.lista || [], aviso: r.aviso || '' };
}

// `linhaId`: o caminho da linha clicada. Quando o item vem de OUTRO arquivo (a
// linha é uma pasta), o arquivo aparece embaixo do nome.
function _agrItemHtml(it, linhaId) {
  const textos = [...(it.arquivo && it.arquivo !== linhaId ? [it.arquivo] : []), ...(it.linhas || [])];
  const extras = textos.map(tt => `<span class="t">${escapeHtml(tt)}</span>`).join('');
  if (extras) {
    return `<div class="pt-it longo"><span>${it.ic || ''}</span><div class="col"><span>${escapeHtml(it.nome)}</span>${extras}</div></div>`;
  }
  return `<div class="pt-it"><span>${it.ic || ''}</span><span>${escapeHtml(it.nome)}</span><span class="f">${escapeHtml(it.meta || '')}</span></div>`;
}

// O texto do painel (ou da faixa de baixo): célula > coluna > linha > dica.
function _agrLado(cfg, estado, linhas, colunas, val, totais) {
  const colSel = estado.col && colunas.find(c => c.k === estado.col);
  const rowSel = estado.row && linhas.find(r => r.id === estado.row);
  if (estado.sel) {
    const r = linhas.find(x => x.id === estado.sel.r);
    const c = colunas.find(x => x.k === estado.sel.c);
    if (r && c) {
      const n = val(r, c);
      const { lista, aviso } = _agrItens(cfg, r, c, n);
      return { tipo: 'sel', r, c, n, lista, aviso };
    }
  }
  if (colSel) {
    const rk = linhas.filter(r => val(r, colSel) > 0).sort((a, b) => val(b, colSel) - val(a, colSel));
    return { tipo: 'col', c: colSel, total: totais[colSel.k], rk };
  }
  if (rowSel) {
    const cs = colunas.filter(c => val(rowSel, c) > 0).sort((a, b) => val(rowSel, b) - val(rowSel, a));
    return { tipo: 'row', r: rowSel, cs };
  }
  return { tipo: 'vazio' };
}

function _agrLadoHtml(cfg, estado, lado, val) {
  const chave = cfg.chave;
  const rank = (nome, n, mx, cor, cel) =>
    `<div class="pt-rank" data-cel="${escapeHtml(cel)}" style="--cor:rgb(${cor})"><span>${escapeHtml(nome)}</span><span class="n">${n}</span><div class="b"><i style="width:${n / mx * 100}%"></i></div></div>`;
  if (lado.tipo === 'sel') {
    const itens = lado.lista.map(it => _agrItemHtml(it, lado.r.id)).join('');
    const aviso = lado.aviso ? `<div class="pt-vazio">${escapeHtml(lado.aviso)}</div>` : '';
    return `<div class="pt-lado-h" style="--cor:rgb(${lado.c.rgb})"><b><i></i>${escapeHtml(lado.c.nome)} · ${lado.n}</b><small>${escapeHtml(lado.r.id)}</small></div><div class="pt-lista">${itens}${aviso}</div>`;
  }
  if (lado.tipo === 'col') {
    const mx = lado.rk[0] ? val(lado.rk[0], lado.c) : 1;
    const itens = lado.rk.map(r => rank(r.nome, val(r, lado.c), mx, lado.c.rgb, `${r.id}${AGR_SEP}${lado.c.k}`)).join('');
    return `<div class="pt-lado-h" style="--cor:rgb(${lado.c.rgb})"><b><i></i>${escapeHtml(lado.c.nome)} · ${lado.total}</b><small>${escapeHtml(cfg.queQuem)}</small></div><div class="pt-lista">${itens}</div>`;
  }
  if (lado.tipo === 'row') {
    const mx = Math.max(1, ...lado.cs.map(c => val(lado.r, c)));
    const itens = lado.cs.map(c => rank(c.nome, val(lado.r, c), mx, c.rgb, `${lado.r.id}${AGR_SEP}${c.k}`)).join('')
      || ('<div class="pt-vazio">' + t('mapas.agrupada.nada_nesta_linha') + '</div>');
    return `<div class="pt-lado-h"><b>${escapeHtml(lado.r.nome)}</b><small>${escapeHtml(cfg.queTem)}</small></div><div class="pt-lista">${itens}</div>`;
  }
  return `<div class="pt-vazio">${escapeHtml(cfg.dica)}</div>`;
}

// A faixa de baixo (sem painel à direita): o mesmo conteúdo, em linha.
function _agrInfoHtml(cfg, lado, val) {
  if (lado.tipo === 'sel') {
    const itens = lado.lista.slice(0, 10).map(it => `<span>${it.ic || ''} ${escapeHtml(it.nome)}</span>`).join('');
    return `<div class="mp-info"><b>${escapeHtml(lado.r.id)}</b> ${cfg.marca === 'ponto' ? t('mapas.agrupada.depende_de') : 'tem'} <b>${escapeHtml(lado.c.nome)}</b> · ${lado.n} ${cfg.substantivo}<div class="mp-info-l">${itens}</div></div>`;
  }
  const chip = (cel, texto, n) => `<span data-cel="${escapeHtml(cel)}">${escapeHtml(texto)} <b>${n}</b></span>`;
  if (lado.tipo === 'col') {
    const itens = lado.rk.map(r => chip(`${r.id}${AGR_SEP}${lado.c.k}`, r.id, val(r, lado.c))).join('');
    return `<div class="mp-info"><b>${escapeHtml(lado.c.nome)}</b> · ${cfg.queQuem}<span class="mp-info-n">${lado.rk.length}</span><div class="mp-info-l">${itens}</div></div>`;
  }
  if (lado.tipo === 'row') {
    const itens = lado.cs.map(c => chip(`${lado.r.id}${AGR_SEP}${c.k}`, c.nome, val(lado.r, c))).join('');
    return `<div class="mp-info"><b>${escapeHtml(lado.r.id)}</b> · ${cfg.queTem}<span class="mp-info-n">${lado.cs.length}</span><div class="mp-info-l">${itens}</div></div>`;
  }
  return `<div class="mp-info mp-info-vazio">${escapeHtml(cfg.dica)}</div>`;
}

function mapaAgrupadaDesenhar(container, cfg, estado) {
  const colunas = cfg.colunas(estado);
  let linhas = cfg.linhas(estado.modo);
  const termosDaBusca = estado.busca ? mdTermos(estado.busca) : [];
  if (termosDaBusca.length) {
    linhas = linhas.filter(r => termosDaBusca.some(tt => mdSemAcento(`${r.id} ${r.nome}`).includes(tt)));
  }
  const val = (r, c) => cfg.valor(r, c);

  const totais = {}, maxCol = {};
  colunas.forEach(c => {
    const vs = linhas.map(r => val(r, c));
    totais[c.k] = vs.reduce((s, v) => s + v, 0);
    maxCol[c.k] = Math.max(1, ...vs);
  });
  const maxTot = Math.max(1, ...Object.values(totais));
  const cel = (r, c) => `${r.id}${AGR_SEP}${c.k}`;

  const modelo = `230px repeat(${colunas.length}, 78px)${cfg.comTotal ? ' 64px' : ''}`;
  let g = `<div class="pt-grade ${cfg.marca}" style="grid-template-columns:${modelo}">`;
  if (cfg.cabecalho === 'miom') {
    g += ('<div class="miom-canto">' + t('mapas.agrupada.pasta_arquivo') + '</div>');
    g += colunas.map(c => `<div class="miom-col-header miom-fam-${c.familia || 'le'}${estado.col === c.k ? ' sel' : ''}" data-col="${escapeHtml(c.k)}" title="${escapeHtml(c.nome)}"><span class="miom-col-ico">${c.ic || ''}</span><span class="miom-col-rot">${escapeHtml(c.nome)}</span></div>`).join('');
    if (cfg.comTotal) g += ('<div class="miom-col-header miom-col-total">' + t('comum.total') + '</div>');
  } else {
    g += '<div></div>';
    g += colunas.map(c => `<div class="pt-h${estado.col === c.k ? ' sel' : ''}" data-col="${escapeHtml(c.k)}" title="${escapeHtml(c.nome)}" style="--cor:rgb(${c.rgb})">${c.ic ? `<i>${c.ic}</i>` : ''}<b>${escapeHtml(c.nome)}</b><span>${totais[c.k]}</span><div class="barra"><i style="width:${totais[c.k] / maxTot * 100}%"></i></div></div>`).join('');
  }

  let pastaAtual = null;
  linhas.forEach((r, ri) => {
    if (estado.modo === 'arquivo' && r.pasta !== pastaAtual) {
      pastaAtual = r.pasta;
      g += `<div class="pt-pasta">${escapeHtml(r.pasta || '(raiz)')}/</div>`;
    }
    g += `<div class="pt-lin${estado.row === r.id ? ' marcada' : ''}" data-row="${escapeHtml(r.id)}" title="${escapeHtml(r.id)}"><b style="font-weight:600">${escapeHtml(r.nome)}</b>${r.sub ? `<small>${escapeHtml(r.sub)}</small>` : ''}</div>`;
    let soma = 0;
    colunas.forEach(c => {
      const v = val(r, c);
      soma += v;
      const selecionada = estado.sel && estado.sel.r === r.id && estado.sel.c === c.k;
      const apagada = estado.col && estado.col !== c.k;
      const a = (0.22 + 0.7 * v / maxCol[c.k]).toFixed(2);
      g += `<div class="pt-cel${v ? ' tem' : ''}${selecionada ? ' sel' : ''}${apagada ? ' dim' : ''}${estado.row === r.id ? ' linha-marcada' : ''}"${v ? ` data-cel="${escapeHtml(cel(r, c))}"` : ''} style="--rgb:${c.rgb};--a:${a}">${v && cfg.marca === 'numero' ? v : ''}</div>`;
    });
    if (cfg.comTotal) g += `<div class="pt-tot${estado.row === r.id ? ' linha-marcada' : ''}">${soma}</div>`;
  });
  g += '</div>';

  const lado = _agrLado(cfg, estado, linhas, colunas, val, totais);
  if (cfg.painelDireita) {
    container.innerHTML = `<div class="pt-corpo"><div class="pt-mapa">${g}</div><aside class="pt-lado">${_agrLadoHtml(cfg, estado, lado, val)}</aside></div>`;
  } else {
    container.innerHTML = `<div class="pt-corpo"><div class="pt-mapa">${g}</div></div>${_agrInfoHtml(cfg, lado, val)}`;
  }

  // Um ouvinte só, por delegação: a vista inteira é redesenhada a cada clique.
  const resolver = chave => {
    const [rid, cid] = chave.split(AGR_SEP);
    return { r: rid, c: cid };
  };
  const redesenhar = () => mapaAgrupadaDesenhar(container, cfg, estado);
  container.onclick = ev => {
    const alvoCel = ev.target.closest('[data-cel]');
    if (alvoCel) {
      const { r, c } = resolver(alvoCel.dataset.cel);
      const igual = estado.sel && estado.sel.r === r && estado.sel.c === c;
      estado.sel = igual ? null : { r, c };
      if (!igual) { estado.row = null; estado.col = null; }
      return redesenhar();
    }
    const alvoCol = ev.target.closest('[data-col]');
    if (alvoCol) {
      const k = alvoCol.dataset.col;
      estado.col = estado.col === k ? null : k;
      estado.sel = null; estado.row = null;
      return redesenhar();
    }
    const alvoRow = ev.target.closest('[data-row]');
    if (alvoRow) {
      const id = alvoRow.dataset.row;
      estado.row = estado.row === id ? null : id;
      estado.sel = null; estado.col = null;
      return redesenhar();
    }
  };
}
