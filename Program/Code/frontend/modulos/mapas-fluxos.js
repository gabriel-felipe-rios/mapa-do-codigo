// ════════════════════════════════════════════════════ MAPAS: Fluxos ══
// Só o mapa entre arquivos e entre pastas (discussão «Melhorias gerais do
// programa», D46b): «Por arquivo e por pasta… era para ser exatamente isso».
// Variável, constante, eventos, campo, parâmetro e retorno saíram daqui — estão
// no Estado do programa, e apareciam em três telas.
//
// A tela é a do preview aceito (D59): lista à esquerda com a busca em cima ·
// o desenho no meio · o detalhe à direita. Clicar num arquivo o acende; clicar
// numa seta (ou na linha da tabela) mostra o que passa por ela. Os números da
// tela ficam no «Números ▾» (D12). Os dados são os de `build_call_graph`; o
// desenho mora em `mapas-fluxos-entre.js`.

let _feBruto = null;             // resposta de build_call_graph
let _feModo = 'arquivo';         // 'arquivo' | 'pasta'
let _feFoco = null;              // o arquivo (ou pasta) acendido
let _feLig = null;               // a ligação aberta no detalhe: 'de→para', ou null

function _feLimpar() {
  _feBruto = null;
  _feFoco = null;
  _feLig = null;
}

function _fePasta(id) {
  return id.includes('/') ? id.slice(0, id.lastIndexOf('/')) : '(raiz)';
}
// Em «Por pasta» o nome é o fim do caminho (duas partes): há mais de uma pasta `modulos`.
const _feNome = id => (_feModo === 'pasta' ? id.split('/').slice(-2).join('/')
  : (id.includes('/') ? id.slice(id.lastIndexOf('/') + 1) : id));

// Itens do modo escolhido e o «quem chama quem»: dep.get(a).get(b) = nomes chamados.
function _feAgregar() {
  const chaveDe = _feModo === 'pasta' ? _fePasta : (id => id);
  const linhas = new Map();
  const ids = new Set();
  const dep = new Map();
  (_feBruto.nodes || []).forEach(n => {
    const k = chaveDe(n.id);
    ids.add(k);
    linhas.set(k, (linhas.get(k) || 0) + (n.lines || 0));
  });
  (_feBruto.edges || []).forEach(e => {
    const a = chaveDe(e.source), b = chaveDe(e.target);
    ids.add(a); ids.add(b);
    if (a === b) return;
    if (!dep.has(a)) dep.set(a, new Map());
    const alvos = dep.get(a);
    if (!alvos.has(b)) alvos.set(b, []);
    if (!alvos.get(b).includes(e.label)) alvos.get(b).push(e.label);
  });
  const itens = [...ids].sort().map(id => ({ id, nome: _feNome(id), pasta: _feModo === 'pasta' ? '' : _fePasta(id), linhas: linhas.get(id) || 0 }));
  const ligacoes = [];
  dep.forEach((alvos, a) => alvos.forEach((nomes, b) => ligacoes.push({ de: a, para: b, nomes })));
  return { itens, dep, ligacoes };
}

async function renderFluxos() {
  const corpo = document.getElementById('fluxos-corpo');
  if (!corpo) return;
  mdLigar(corpo, _flClique);
  if (!_feBruto) {
    corpo.innerHTML = ('<div class="mapa-placeholder">' + t('mapas.fluxos.montando_as_ligacoes') + '</div>');
    try {
      const r = await window.pywebview.api.build_call_graph(currentProject);
      if (!r || !r.success) throw new Error((r && r.error) || t('mapas.fluxos.falha_ao_montar_as_ligacoes'));
      _feBruto = r;
    } catch (erro) {
      corpo.innerHTML = mdMensagemDeErro(erro);
      return;
    }
  }
  _flDesenhar();
}

function _flClique(grupo, valor) {
  if (grupo === 'modo') { _feModo = valor; _feFoco = null; _feLig = null; }
  else if (grupo === 'foco') { _feFoco = valor; _feLig = null; }
  else if (grupo === 'lig') { _feLig = valor; }
  else if (grupo === 'voltar') { _feLig = null; }
  else if (grupo === 'zoom') { _feZoomBotao(valor); return; }
  else return;
  _flDesenhar();
}

function _flDesenhar() {
  const corpo = document.getElementById('fluxos-corpo');
  if (!corpo || !_feBruto) return;
  const agregado = _feAgregar();
  const { itens, ligacoes } = agregado;
  const rotulo = _feModo === 'pasta' ? t('comum.pastas') : t('comum.arquivos');
  const modo = `<div class="mapa-toggle">${mdBotoes([['arquivo', t('comum.por_arquivo')], ['pasta', t('mapas.fluxos.por_pasta')]], _feModo, 'modo')}</div>`;
  const numeros = mdNumerosBotao([[rotulo, itens.length.toLocaleString(LINGUA_DA_TELA)], [t('comum.ligacoes'), ligacoes.length.toLocaleString(LINGUA_DA_TELA)],
    [t('mapas.fluxos.chamadas'), ligacoes.reduce((s, l) => s + l.nomes.length, 0).toLocaleString(LINGUA_DA_TELA)]]);
  const topo = mdTopo(numeros, mdAjudaInline('btn-recarregar-fluxos'), modo);
  if (!itens.length) {
    corpo.innerHTML = topo + ('<div class="mp-info">' + t('mapas.fluxos.nenhuma_ligacao_encontrada_o_indice') + '</div>');
    return;
  }
  // Foco padrão: o item com mais ligações.
  if (!itens.some(r => r.id === _feFoco)) {
    const grau = new Map();
    ligacoes.forEach(l => { grau.set(l.de, (grau.get(l.de) || 0) + 1); grau.set(l.para, (grau.get(l.para) || 0) + 1); });
    _feFoco = itens.reduce((m, r) => ((grau.get(r.id) || 0) > (grau.get(m.id) || 0) ? r : m), itens[0]).id;
  }
  const saem = new Map(), chegam = new Map();
  ligacoes.forEach(l => { saem.set(l.de, (saem.get(l.de) || 0) + 1); chegam.set(l.para, (chegam.get(l.para) || 0) + 1); });
  const lista = itens.map(r => `<div class="si-sym-row${r.id === _feFoco ? ' active' : ''}" data-md="foco|${mdEsc(r.id)}" data-arquivo="${mdEsc(r.id)}">`
    + `<span class="si-sym-arq">${_feModo === 'pasta' ? iconeHTML(r.nome, true, '📁') : mdIcone(r.id)}<span class="ts-sym-name">${mdEsc(r.nome)}</span></span>`
    + `<span class="si-sym-alvo fx-contas"><span class="si-sym-tipo fx-sai">↗ ${saem.get(r.id) || 0}</span>`
    + `<span class="si-sym-tipo fx-entra">↙ ${chegam.get(r.id) || 0}</span></span></div>`).join('');
  const lsel = ligacoes.find(l => `${l.de}→${l.para}` === _feLig);
  const centro = `<div class="fx-centro"><div class="fx-legenda"><span><i class="fx-cor-sai"></i>${t('mapas.fluxos.chama_min')}</span>`
    + `<span>${t('mapas.fluxos.e_chamado_por')}</span><span>${t('mapas.fluxos.o_numero_e_a_espessura')}</span>`
    + `<span class="fx-zoom"><button class="btn-icon" type="button" data-md="zoom|+" title="${t('mapas.fluxos.aproximar')}">＋</button>`
    + `<button class="btn-icon" type="button" data-md="zoom|-" title="${t('mapas.fluxos.afastar')}">－</button>`
    + `<button class="btn-icon" type="button" data-md="zoom|0" title="${t('mapas.fluxos.caber_na_tela')}">⤢</button></span></div>`
    + `<div class="fx-desenho" id="fx-desenho">${_feSvg(agregado)}</div></div>`;
  corpo.innerHTML = topo + `<div class="md-tela fx-tela">`
    + `<div class="md-col-lista fx-col-lista">${mdBuscaHtml('fluxos:' + _feModo, _feModo === 'pasta' ? t('mapas.fluxos.buscar_pasta') : t('comum.buscar_arquivo_2'))}`
    + `<div class="si-symbol-list">${lista}</div></div>`
    + centro + `<div class="fx-det">${lsel ? _feDetalheLigacao(lsel) : _feDetalheNo(agregado)}</div></div>`;
  mdFiltrarLista(corpo);
  const ativo = corpo.querySelector('.si-symbol-list .si-sym-row.active');
  // Só a lista rola até o ativo (scrollIntoView rolaria também a página).
  if (ativo) { const l = ativo.parentElement; l.scrollTop = ativo.offsetTop - l.offsetTop - l.clientHeight / 2; }
  _feZoomLigar();
}

function _feDetalheLigacao(l) {
  return mdCabecalhoItem(`${_feNome(l.de)} → ${_feNome(l.para)}`, mdSelo(t('mapas.fluxos.ligacao'), 'azul') + mdSelo(t('mapas.fluxos.n_chamadas', [l.nomes.length]), 'cinza'), '')
    + mdSecao(t('mapas.fluxos.o_que_passa_por_ela'), l.nomes.map(f => `<div class="fl-bloco"><div class="fl-bloco-cab"><b>${mdEsc(mdNomeFn(f))}</b>`
      + `<small>${mdEsc(l.de)} → ${mdEsc(l.para)}</small></div></div>`).join(''))
    + `<div class="fx-voltar"><button class="btn btn-muted btn-sm" type="button" data-md="voltar|1">${t('mapas.fluxos.voltar_para', [mdEsc(_feNome(_feFoco))])}</button></div>`;
}

function _feDetalheNo({ itens, ligacoes }) {
  const sai = ligacoes.filter(l => l.de === _feFoco).sort((a, b) => b.nomes.length - a.nomes.length);
  const entra = ligacoes.filter(l => l.para === _feFoco).sort((a, b) => b.nomes.length - a.nomes.length);
  const tabela = (arr, lado) => arr.length
    ? `<table class="md-tabela"><tr><th>${lado === 'sai' ? t('mapas.fluxos.para') : t('mapas.fluxos.de')}</th><th>${t('mapas.fluxos.o_que_chama')}</th><th>Nº</th></tr>`
      + arr.map(l => `<tr data-md="lig|${mdEsc(l.de)}→${mdEsc(l.para)}"><td><b>${mdEsc(_feNome(lado === 'sai' ? l.para : l.de))}</b></td>`
        + `<td>${l.nomes.slice(0, 8).map(f => `<code class="md-codigo-solto">${mdEsc(mdNomeFn(f))}</code>`).join('')}${l.nomes.length > 8 ? '…' : ''}</td>`
        + `<td>${l.nomes.length}</td></tr>`).join('') + '</table>'
    : mdVazio(t('comum.nenhum'));
  const no = itens.find(r => r.id === _feFoco) || {};
  return mdCabecalhoItem(no.nome || _feFoco,
    mdSelo(_feModo === 'arquivo' ? t('comum.arquivo') : t('mapas.fluxos.pasta'), 'azul') + (no.pasta ? mdSelo(no.pasta, 'cinza') : ''),
    no.linhas ? t('comum.n_linhas', [no.linhas.toLocaleString(LINGUA_DA_TELA)]) : '')
    + mdSecao(`<span class="fx-sai">${t('mapas.fluxos.chama')}</span> (${sai.length})`, tabela(sai, 'sai'))
    + mdSecao(`<span class="fx-entra">${t('mapas.fluxos.e_chamado_por_2')}</span> (${entra.length})`, tabela(entra, 'entra'));
}
