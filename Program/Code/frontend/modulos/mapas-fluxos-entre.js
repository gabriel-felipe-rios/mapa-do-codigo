// ══════════════════════════════════════════ MAPAS: Fluxos › o desenho ══
// O mapa do preview aceito (discussão «Melhorias gerais do programa», D46b, D59):
// o arquivo (ou pasta) acendido e os vizinhos dele — quem ele chama e quem o
// chama —, os arquivos agrupados por pasta, cada um com o ícone do tipo e as
// linhas. As setas que saem do acendido são verdes, as que chegam nele, âmbar;
// as entre vizinhos ficam apagadas. O número e a espessura da seta são quantas
// funções do outro lado são chamadas. Rodinha e os botões ＋ － aproximam e
// afastam, arrastar move, ⤢ (ou o clique da rodinha) enquadra.
//
// O projeto inteiro de uma vez não cabe num desenho legível (são centenas de
// arquivos): o desenho é a vizinhança do acendido, e a lista à esquerda tem todos.

const FE_LARGURA = 170, FE_ALTURA = 40, FE_PASSO_Y = 56, FE_PASSO_X = 240, FE_TETO_LADO = 14;
let _feTamanho = { w: 1000, h: 400 };
let _feZoomObj = null;

// Espessura da seta: cresce devagar com o peso e tem teto.
const _feLarguraSeta = v => Math.min(9, 1.2 + 0.7 * Math.sqrt(v * 2));

function _feSvg({ itens, dep }) {
  const val = (a, b) => (dep.get(a)?.get(b) || []).length;
  const porId = new Map(itens.map(r => [r.id, r]));
  const foco = _feFoco;
  const chama = itens.filter(r => r.id !== foco && val(foco, r.id) > 0).sort((a, b) => val(foco, b.id) - val(foco, a.id)).slice(0, FE_TETO_LADO);
  const chamaIds = new Set(chama.map(r => r.id));
  const chamado = itens.filter(r => r.id !== foco && !chamaIds.has(r.id) && val(r.id, foco) > 0)
    .sort((a, b) => val(b.id, foco) - val(a.id, foco)).slice(0, FE_TETO_LADO);

  // Colunas: quem chama o acendido à esquerda, ele no meio, o que ele chama à direita;
  // em «Por arquivo», uma coluna por pasta de cada lado.
  const colunasDe = lista => {
    if (_feModo === 'pasta') return lista.length ? [{ pasta: '', nos: lista }] : [];
    const m = new Map();
    lista.forEach(r => { if (!m.has(r.pasta)) m.set(r.pasta, []); m.get(r.pasta).push(r); });
    return [...m.entries()].sort().map(([pasta, nos]) => ({ pasta, nos }));
  };
  const colunas = [...colunasDe(chamado), { pasta: _feModo === 'pasta' ? '' : (porId.get(foco) || {}).pasta || '', nos: [porId.get(foco)] }, ...colunasDe(chama)];
  const maxNos = Math.max(...colunas.map(c => c.nos.length));
  const H = Math.max(240, 70 + maxNos * FE_PASSO_Y);
  const W = 40 + colunas.length * FE_PASSO_X;
  _feTamanho = { w: W, h: H };
  const pos = new Map();
  let grupos = '';
  colunas.forEach((c, ci) => {
    const x = 30 + ci * FE_PASSO_X + FE_LARGURA / 2;
    const alto = c.nos.length * FE_PASSO_Y;
    const y0 = (H - alto) / 2 + FE_PASSO_Y / 2;
    c.nos.forEach((r, i) => pos.set(r.id, [x, y0 + i * FE_PASSO_Y]));
    if (c.pasta) {
      grupos += `<rect class="fx-grupo-fundo" x="${x - FE_LARGURA / 2 - 14}" y="${y0 - FE_PASSO_Y / 2 - 16}" width="${FE_LARGURA + 28}" height="${alto + 20}" rx="12"/>`
        + `<text class="fx-grupo-nome" x="${x - FE_LARGURA / 2 - 4}" y="${y0 - FE_PASSO_Y / 2 - 2}">${mdEsc(mdEncurta(c.pasta.split('/').slice(-2).join('/').toUpperCase(), 28))}</text>`;
    }
  });

  const marcas = [['sai', 'var(--teal)'], ['entra', 'var(--amber)'], ['neutra', 'rgba(var(--white-rgb),.45)'], ['sel', 'var(--blue)']]
    .map(([k, c]) => `<marker id="fx-m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:${c}"/></marker>`).join('');
  let ligs = '';
  const visiveis = [...pos.keys()];
  visiveis.forEach(a => visiveis.forEach(b => {
    const n = val(a, b);
    if (!n || a === b) return;
    const chave = `${a}→${b}`;
    const cls = chave === _feLig ? 'sel' : a === foco ? 'sai' : b === foco ? 'entra' : 'apaga';
    const [ax, ay] = pos.get(a), [bx, by] = pos.get(b);
    const dx = bx - ax;
    const x1 = ax + (dx > 0 ? FE_LARGURA / 2 : dx < 0 ? -FE_LARGURA / 2 : FE_LARGURA / 2), y1 = ay;
    const x2 = bx - (dx > 0 ? FE_LARGURA / 2 + 4 : dx < 0 ? -FE_LARGURA / 2 - 4 : -FE_LARGURA / 2 - 4), y2 = by;
    const mx = (x1 + x2) / 2 + (dx === 0 ? 50 : 0), my = (y1 + y2) / 2 - (dx === 0 ? 0 : 22);
    const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
    ligs += `<g class="fx-lig fx-lig--${cls}" data-md="lig|${mdEsc(chave)}"><path class="fx-traco" d="${d}" stroke-width="${_feLarguraSeta(n)}" marker-end="url(#fx-m-${cls === 'apaga' ? 'neutra' : cls})"/>`
      + `<path class="fx-alvo" d="${d}"/><text class="fx-peso" x="${(x1 + 2 * mx + x2) / 4}" y="${(y1 + 2 * my + y2) / 4 + 4}" text-anchor="middle">${n}</text></g>`;
  }));
  let nos = '';
  pos.forEach(([x, y], id) => {
    const r = porId.get(id);
    const icone = iconePara(r.nome, _feModo === 'pasta');
    nos += `<g class="fx-no${id === foco ? ' sel' : ''}" data-md="foco|${mdEsc(id)}"><title>${mdEsc(id)}</title>`
      + `<rect x="${x - FE_LARGURA / 2}" y="${y - FE_ALTURA / 2}" width="${FE_LARGURA}" height="${FE_ALTURA}" rx="9"/>`
      + (icone ? `<image href="${icone}" x="${x - FE_LARGURA / 2 + 9}" y="${y - 8}" width="16" height="16"/>` : '')
      + `<text x="${x - FE_LARGURA / 2 + 31}" y="${y - 1}">${mdEsc(mdEncurta(r.nome, 18))}</text>`
      + `<text class="fx-sub" x="${x - FE_LARGURA / 2 + 31}" y="${y + 12}">${r.linhas ? t('comum.n_linhas', [r.linhas.toLocaleString(LINGUA_DA_TELA)]) : ''}</text></g>`;
  });
  const vizinhos = itens.filter(r => r.id !== foco && (val(foco, r.id) > 0 || val(r.id, foco) > 0)).length;
  const avisoCorte = vizinhos > chama.length + chamado.length
    ? `<text class="fx-sub" x="16" y="${H - 10}">${t('mapas.fluxos.entre.so_os_de_maior_peso', [FE_TETO_LADO])}</text>` : '';
  return `<svg class="fx-svg" role="img" aria-label="${t('mapas.fluxos.entre.fluxos_de', [mdEsc(foco)])}"><defs>${marcas}</defs>`
    + `<g id="fx-mundo">${grupos}${ligs}${nos}${avisoCorte}</g></svg>`;
}

// Liga o zoom de d3 no desenho recém-escrito (Comportamentos › Navegar num mapa ampliável).
function _feZoomLigar() {
  const svg = document.querySelector('#fx-desenho svg');
  const mundo = svg && svg.querySelector('#fx-mundo');
  _feZoomObj = null;
  if (!svg || !mundo || typeof d3 === 'undefined') return;
  const sel = d3.select(svg), g = d3.select(mundo);
  const zoom = d3.zoom().scaleExtent([0.1, 6]).clickDistance(4).on('zoom', ev => g.attr('transform', ev.transform));
  sel.call(zoom).on('dblclick.zoom', null);
  svg.addEventListener('mousedown', ev => { if (ev.button === 1) ev.preventDefault(); });
  svg.addEventListener('auxclick', ev => { if (ev.button === 1) { ev.preventDefault(); _feZoomBotao('0'); } });
  _feZoomObj = { sel, zoom, svg };
  _feEnquadrar(false);
}

function _feEnquadrar(animar) {
  if (!_feZoomObj) return;
  const { sel, zoom, svg } = _feZoomObj;
  // Tela escondida (troca de sub-aba no meio do desenho) tem largura 0: enquadra-se na volta.
  if (!svg.isConnected || !svg.clientWidth || !svg.clientHeight) return;
  const w = svg.clientWidth, h = svg.clientHeight;
  const k = Math.min(w / _feTamanho.w, h / _feTamanho.h, 1.6) * 0.96;
  if (!isFinite(k) || k <= 0) return;
  const tt = d3.zoomIdentity.translate((w - _feTamanho.w * k) / 2, (h - _feTamanho.h * k) / 2).scale(k);
  (animar ? sel.transition().duration(250) : sel).call(zoom.transform, tt);
}

function _feZoomBotao(qual) {
  if (!_feZoomObj || !_feZoomObj.svg.isConnected) return;
  const { sel, zoom } = _feZoomObj;
  if (qual === '+') sel.transition().duration(200).call(zoom.scaleBy, 1.25);
  else if (qual === '-') sel.transition().duration(200).call(zoom.scaleBy, 1 / 1.25);
  else _feEnquadrar(true);
}
