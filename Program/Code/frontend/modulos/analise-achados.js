// ═══════════════════════════════════════════ ANÁLISE: Achados no código ══
// Uma lista só, escolhida por filtro (D8): cada regra ligada em Configurações ›
// Achados no código é uma entrada do trilho; «Todos» junta as ligadas e não é
// regra. Não é rotina: lê o que o Índice do código gravou (`get_achados`).
//
// Só o NOME da regra no filtro, na pílula e no título — ícone só junto de arquivo
// (D40a); cada ocorrência leva o ícone do arquivo dela (D11). Com um tipo escolhido
// no filtro, o título do grupo não repete o nome do filtro (D44a).

let _achItens = null;     // [{tipo, nome, campos, alerta, ocorrencias}]
let _achRegras = [];      // [{id, nome}] — as ligadas, na ordem do arquivo
let _achTipo = 'todos';
let _achSel = 0;
let _achOc = 0;
let _achAgrupar = 'tipo';
let _achSoAlerta = false;
const _achFechados = new Set();

// A cor do selo de tipo no detalhe (as seis de fábrica; regra do usuário: azul).
const ACH_COR = { endereco: 'azul', segredo: 'vermelho', ambiente: 'verde', comando: 'ambar', porta: 'cinza', marcador: 'instrucao' };

function _achCorpo() {
  return document.getElementById('achados-corpo');
}

function _achNomeDaRegra(id) {
  const r = _achRegras.find(x => x.id === id);
  return r ? r.nome : id;
}

async function initAchadosTab() {
  const corpo = _achCorpo();
  if (!corpo) return;
  mdLigar(corpo, _achClique);
  corpo.innerHTML = ('<div class="mapa-placeholder">' + t('comum.lendo_o_indice') + '</div>');
  // Lê sempre: as regras podem ter mudado em Configurações desde a última vez
  // (a resposta guardada em disco só se refaz quando o Índice do código roda).
  try {
    const r = await mdBuscar('get_achados');
    _achItens = r.itens || [];
    _achRegras = r.regras || [];
  } catch (erro) {
    corpo.innerHTML = mdMensagemDeErro(erro);
    return;
  }
  if (_achTipo !== 'todos' && !_achRegras.some(x => x.id === _achTipo)) _achTipo = 'todos';
  _achDesenhar();
}

function _achClique(grupo, valor) {
  if (grupo === 'tipo') {
    _achTipo = valor;
    _achAgrupar = valor === 'todos' ? 'tipo' : 'arquivo';
  } else if (grupo === 'agrupar') _achAgrupar = valor;
  else if (grupo === 'alerta') _achSoAlerta = valor === 'sim';
  else if (grupo === 'grupo') { _achFechados.has(valor) ? _achFechados.delete(valor) : _achFechados.add(valor); }
  else if (grupo === 'sel') { _achSel = +valor; _achOc = 0; }
  else if (grupo === 'oc') _achOc = +valor;
  else if (grupo === 'regras') { _achAbrirRegras(); return; }
  else return;
  _achDesenhar();
}

// «⚙ Regras»: Configurações mora na tela Projetos; a ida passa por
// `acessoRapidoIrParaPainel`, que pode perguntar «tem coisa rodando».
async function _achAbrirRegras() {
  const foi = await acessoRapidoIrParaPainel('ptab-configs');
  if (!foi) return;
  abrirCategoriaConfig('achados');
}

function _achConta(tipo) {
  return _achItens.filter(x => tipo === 'todos' || x.tipo === tipo).length;
}

function _achLista() {
  return _achItens.map((x, i) => [x, i])
    .filter(([x]) => (_achTipo === 'todos' || x.tipo === _achTipo) && (!_achSoAlerta || x.alerta));
}

function _achDetalhe(x) {
  const o = x.ocorrencias[_achOc] || x.ocorrencias[0];
  const campos = x.campos.length
    ? `<table class="md-tabela">${x.campos.map(([r, v]) =>
      `<tr><td style="width:38%;opacity:.75">${mdEsc(r)}</td><td><code>${mdEsc(v || '—')}</code></td></tr>`).join('')}</table>`
    : '';
  const onde = x.ocorrencias.map((oc, i) => `<div class="fl-bloco md-clicavel${i === _achOc ? ' md-marcado' : ''}" data-md="oc|${i}">`
    + `<div class="fl-bloco-cab">${mdIcone(oc.arquivo)}<b>${mdEsc(oc.arquivo)}</b><small>${t('comum.linha_n', [oc.linha])}</small></div>`
    + `<div class="fl-linha"><span class="fl-l">${t('comum.linha_n', [oc.linha])}</span><code>${mdEsc(oc.trecho)}</code></div></div>`).join('');
  const vizinhos = _achItens.map((y, i) => [y, i])
    .filter(([y, i]) => i !== _achSel && y.ocorrencias.some(z => z.arquivo === o.arquivo))
    .map(([y, i]) => {
      const z = y.ocorrencias.find(k => k.arquivo === o.arquivo);
      return `<div class="si-usage-item md-clicavel" data-md="sel|${i}"><span class="si-usage-loc">${mdIcone(o.arquivo)}${mdEsc(mdBase(o.arquivo))}:${z.linha}</span>`
        + `<span class="si-usage-snip">${mdEsc(_achNomeDaRegra(y.tipo))} · <code>${mdEsc(y.nome)}</code></span></div>`;
    }).join('');
  return mdCabecalhoItem(x.nome, mdSelo(_achNomeDaRegra(x.tipo), ACH_COR[x.tipo] || 'azul')
      + (x.alerta ? mdSelo(x.alerta, 'vermelho') : ''), '')
    + campos
    + mdSecao(`${t('analise.achados.onde_esta_escrito', [x.ocorrencias.length])}`, onde)
    + mdSecao(t('analise.achados.mesmo_arquivo_outros_achados'), vizinhos || mdVazio(t('comum.nenhum')));
}

function _achDesenhar() {
  const corpo = _achCorpo();
  if (!corpo || !_achItens) return;
  const lista = _achLista();
  if (!lista.some(([, i]) => i === _achSel) && lista.length) { _achSel = lista[0][1]; _achOc = 0; }

  const chave = x => _achAgrupar === 'tipo' ? _achNomeDaRegra(x.tipo) : x.ocorrencias[0].arquivo;
  const grupos = {};
  lista.forEach(([x, i]) => (grupos[chave(x)] = grupos[chave(x)] || []).push([x, i]));
  // Com um tipo escolhido no filtro, o título do grupo repetiria o nome do filtro: some (D44a).
  const tipoUnico = _achAgrupar === 'tipo' && _achTipo !== 'todos';
  let itens = '';
  Object.entries(grupos).forEach(([g, arr]) => {
    const aberto = !_achFechados.has(g);
    if (!tipoUnico) itens += mdGrupo(g, arr.length, g, aberto, _achAgrupar === 'arquivo');
    if (aberto || tipoUnico) itens += arr.map(([x, i]) => mdLinha({
      arquivo: x.ocorrencias[0].arquivo, nome: mdEncurta(x.nome, 60), ativo: i === _achSel, clique: `sel|${i}`,
      tipo: _achAgrupar === 'arquivo' ? mdEsc(_achNomeDaRegra(x.tipo)) : (x.ocorrencias.length > 1 ? `${x.ocorrencias.length} lugares` : ''),
      chip: x.alerta ? `<span class="est-chip est-risco-alto">${mdEsc(x.alerta)}</span>` : '',
    })).join('');
  });

  const x = _achItens[_achSel];
  const detalhe = lista.length ? _achDetalhe(x) : mdVazio(_achItens.length
    ? t('analise.achados.nenhum_achado_neste_filtro')
    : t('analise.achados.nenhum_achado_no_codigo_deste'));
  const numeros = mdNumerosBotao(_achRegras.map(r => [r.nome, _achConta(r.id)]))
    + ('<button class="btn btn-muted btn-sm" type="button" data-md="regras|" title="' + t('analise.achados.abrir_configuracoes_achados_no_codig') + '">' + t('analise.achados.regras') + '</button>');
  const trilho = mdTrilho(t('analise.achados.achado'), [['todos', t('comum.todos'), _achConta('todos')]]
    .concat(_achRegras.map(r => [r.id, mdEsc(r.nome), _achConta(r.id)])), _achTipo, 'tipo');
  const comAlerta = _achItens.filter(y => y.alerta && (_achTipo === 'todos' || y.tipo === _achTipo)).length;
  const acima = mdFichas([['nao', t('comum.todos')], ['sim', t('analise.achados.so_com_alerta'), comAlerta]], _achSoAlerta ? 'sim' : 'nao', 'alerta')
    + mdFichas([['tipo', t('analise.achados.por_tipo')], ['arquivo', t('analise.achados.por_arquivo')]], _achAgrupar, 'agrupar', t('analise.achados.agrupar'));

  mdDesenhar(corpo, mdTopo(numeros, mdAjudaInline('btn-ajuda-achados'))
    + mdListaEDetalhe(itens, detalhe, {
      trilho,
      busca: mdBuscaHtml('achados', t('analise.achados.buscar_achado'), [['nome', t('analise.achados.por_texto')], ['arquivo', t('comum.por_arquivo')]]),
      acima,
      codigo: '',
    }));
  if (lista.length) {
    const o = x.ocorrencias[_achOc] || x.ocorrencias[0];
    mdCodigoCarregar(corpo.querySelector('.md-col-cod'), mdEncurta(x.nome, 24), o.arquivo, o.linha);
  }
}
