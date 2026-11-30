// ═══════════════════════════════════════════ MAPAS: Estado do programa ══
// O catálogo de tudo o que o código define, numa tela só (D13): variáveis,
// constantes, funções, métodos, classes, campos, parâmetros, eventos, IDs do HTML
// e imports (D7). Lê o que o Índice do código e os Identificadores gravaram
// (`get_estado_programa`): nada de IA, e só entra o que está escrito direto (D78).
//
// A tela é a do preview aceito (discussão «Melhorias gerais do programa», D59):
// trilho de tipos (só texto — D40a) · lista com a busca em cima · detalhe · coluna
// de código à direita (a «miniatura», D51a). Os números da tela ficam no
// «Números ▾» (D12). Variável, constante, campo e parâmetro têm a vista «Caminho»
// — onde o valor nasce, muda e é lido (o antigo «Caminho de um nome» de Fluxos).

let _estTodos = null;           // todos os itens, de todos os tipos (cada um com `tipo`)
let _estTipo = 'todos';
let _estFiltro = 'todos';
let _estSel = 0;                // índice em _estTodos
let _estAgrupar = 'tipo';       // 'tipo' | 'arquivo'
let _estVista = 'lista';        // 'lista' | 'caminho'
let _estLocais = [];            // os locais clicáveis do detalhe aberto
const _estFechados = new Set(); // grupos fechados da lista

// Quantas linhas a lista desenha por grupo: a lista de «Todos» passa de dez mil
// nomes, e o resto se alcança pela busca (que filtra pelos dados, não pelo DOM).
const EST_TETO_POR_GRUPO = 400;

const EST_TIPOS = [['todos', t('comum.todos')], ['variaveis', t('mapas.estado.variaveis')], ['constantes', t('mapas.estado.constantes')], ['funcoes', t('mapas.estado.funcoes')],
  ['metodos', t('mapas.estado.metodos')], ['classes', t('mapas.estado.classes')], ['campos', t('mapas.estado.campos')], ['parametros', t('mapas.estado.parametros')],
  ['eventos', t('mapas.estado.eventos')], ['ids', t('mapas.estado.ids_do_html')], ['imports', t('mapas.estado.imports')]];
const EST_NOME1 = { variaveis: t('mapas.estado.variavel'), constantes: t('mapas.estado.constante'), funcoes: t('comum.funcao'), metodos: t('comum.metodo'), classes: t('comum.classe'),
  campos: t('mapas.estado.campo'), parametros: t('mapas.estado.parametro'), eventos: t('mapas.estado.evento'), ids: t('mapas.estado.id_do_html'), imports: t('mapas.estado.import') };
const EST_COR = { variaveis: 'azul', constantes: 'regra', funcoes: 'verde', metodos: 'verde', classes: 'instrucao',
  campos: 'azul', parametros: 'cinza', eventos: 'ambar', ids: 'ambar', imports: 'cinza' };
const EST_FILTROS = {
  todos: [['todos', t('comum.todos')], ['alerta', t('mapas.estado.com_alerta')], ['arqs', t('mapas.estado.usados_em_mais_de_um')]],
  variaveis: [['todos', t('comum.todas')], ['escrita', t('mapas.estado.mudam_em_mais_de_um')], ['arqs', t('mapas.estado.usadas_em_mais_de_um')], ['nuncaLida', t('mapas.estado.nunca_lidas')]],
  constantes: [['todos', t('comum.todas')], ['arqs', t('mapas.estado.usadas_em_mais_de_um')], ['nuncaLida', t('mapas.estado.nunca_lidas')]],
  funcoes: [['todos', t('comum.todas')], ['arqs', t('mapas.estado.chamadas_de_outro_arquivo')], ['ninguem', t('mapas.estado.ninguem_chama')]],
  metodos: [['todos', t('comum.todos')], ['arqs', t('mapas.estado.chamados_de_outro_arquivo')], ['sobrescreve', t('mapas.estado.sobrescrevem_o_da_classe_mae')]],
  classes: [['todos', t('comum.todas')], ['arqs', t('mapas.estado.usadas_em_outro_arquivo')]],
  campos: [['todos', t('comum.todos')], ['escrita', t('mapas.estado.mudam_em_mais_de_um')], ['arqs', t('mapas.estado.usados_em_mais_de_um')]],
  parametros: [['todos', t('comum.todos')], ['padrao', t('mapas.estado.com_valor_padrao')]],
  eventos: [['todos', t('comum.todos')], ['clique', t('mapas.estado.clique')], ['mudanca', t('mapas.estado.mudanca_de_campo')], ['envio', t('mapas.estado.envio_de_formulario')]],
  ids: [['todos', t('comum.todos')], ['lidos', t('mapas.estado.lidos_pelo_javascript')], ['soHtml', t('mapas.estado.so_no_html')], ['soJs', t('mapas.estado.lidos_mas_nao_declarados')]],
  imports: [['todos', t('comum.todos')], ['fora', t('mapas.estado.de_biblioteca_de_fora')], ['semUso', t('mapas.estado.sem_uso')]],
};
const EST_EXPLICA = {
  todos: t('mapas.estado.todos_os_tipos_juntos_com'),
  variaveis: t('mapas.estado.uma_caixa_que_guarda_um'),
  constantes: t('mapas.estado.uma_caixa_que_guarda_um_2'),
  funcoes: t('mapas.estado.um_bloco_de_codigo_com'),
  metodos: t('mapas.estado.uma_funcao_que_mora_dentro'),
  classes: t('mapas.estado.um_molde_para_criar_coisas'),
  campos: t('mapas.estado.um_valor_guardado_dentro_de'),
  parametros: t('mapas.estado.o_valor_que_uma_funcao'),
  eventos: t('mapas.estado.o_que_a_tela_faz'),
  ids: t('mapas.estado.o_nome_id_de_um'),
  imports: t('mapas.estado.um_nome_que_o_arquivo'),
};
const EST_TEM_CAMINHO = ['variaveis', 'campos', 'constantes', 'parametros'];
const EST_ETIQUETA = { nasce: t('mapas.etiqueta.nasce_aqui'), muda: t('mapas.etiqueta.muda_aqui'), 'lê': t('mapas.estado.so_le'), chama: t('mapas.fluxos.chama_min') };

const _estPassa = (x, f) => f === 'todos' || (f === 'alerta' ? !!x.alerta : (x.filtros || []).includes(f));

async function renderEstado() {
  const corpo = document.getElementById('estado-corpo');
  if (!corpo) return;
  mdLigar(corpo, _estClique);
  MD_BUSCA_REDESENHO['estado'] = () => _estDesenharLista();
  if (!_estTodos) {
    corpo.innerHTML = ('<div class="mapa-placeholder">' + t('mapas.estado.lendo_o_indice_na_primeira') + '</div>');
    try {
      const tipos = EST_TIPOS.slice(1).map(([k]) => k);
      const respostas = await Promise.all(tipos.map(k => mdBuscar('get_estado_programa', k)));
      _estTodos = [].concat(...respostas.map(r => r.itens));
    } catch (erro) {
      corpo.innerHTML = mdMensagemDeErro(erro);
      return;
    }
    _estSel = 0;
  }
  _estDesenhar();
}

function _estClique(grupo, valor, el) {
  if (grupo === 'tipo') {
    _estTipo = valor; _estFiltro = 'todos'; _estVista = 'lista';
    _estAgrupar = valor === 'todos' ? 'tipo' : 'arquivo';
  } else if (grupo === 'filtro') { _estFiltro = valor; }
  else if (grupo === 'agrupar') { _estAgrupar = valor; }
  else if (grupo === 'grupo') {
    _estFechados.has(valor) ? _estFechados.delete(valor) : _estFechados.add(valor);
    _estDesenharLista();
    return;
  } else if (grupo === 'vista') { _estVista = valor; _estAbrirDetalhe(); return; }
  else if (grupo === 'sel') {
    _estSel = +valor;
    document.querySelectorAll('#estado-corpo .si-symbol-list .si-sym-row').forEach(l =>
      l.classList.toggle('active', l.dataset.md === `sel|${valor}`));
    _estAbrirDetalhe();
    return;
  } else if (grupo === 'loc') {
    const o = _estLocais[+valor];
    if (!o) return;
    document.querySelectorAll('#estado-corpo .md-marcado').forEach(e => e.classList.remove('md-marcado'));
    if (el) el.classList.add('md-marcado');
    mdCodigoCarregar(document.querySelector('#estado-corpo .md-col-cod'), o.fn, o.arquivo, o.linha);
    return;
  } else return;
  _estDesenhar();
}

// Os itens do tipo e do filtro escolhidos, já com a busca aplicada.
function _estLista() {
  const campo = document.querySelector('#estado-corpo [data-md-busca]');
  const termos = mdTermos(campo ? campo.value : (MD_BUSCA['estado'] || ''));
  const modo = MD_BUSCA_MODO['estado'] || 'nome';
  const casa = x => !termos.length || termos.some(tt => mdSemAcento(modo === 'arquivo' ? x.arquivo : x.nome).includes(tt));
  const saida = [];
  _estTodos.forEach((x, i) => {
    if ((_estTipo === 'todos' || x.tipo === _estTipo) && _estPassa(x, _estFiltro) && casa(x)) saida.push([x, i]);
  });
  return [saida, termos.length > 0];
}

function _estDesenhar() {
  const corpo = document.getElementById('estado-corpo');
  if (!corpo || !_estTodos) return;
  const doTipo = _estTodos.filter(x => _estTipo === 'todos' || x.tipo === _estTipo);
  const filtros = EST_FILTROS[_estTipo];
  if (!filtros.some(([k]) => k === _estFiltro)) _estFiltro = 'todos';
  const conta = {};
  _estTodos.forEach(x => { conta[x.tipo] = (conta[x.tipo] || 0) + 1; });
  const total = _estTodos.length;
  const trilho = mdTrilho(t('comum.tipo'), EST_TIPOS.map(([k, n]) =>
    [k, n, (k === 'todos' ? total : (conta[k] || 0)).toLocaleString(LINGUA_DA_TELA)]), _estTipo, 'tipo');
  const fichas = mdFichas(filtros.map(([k, n]) => [k, n, doTipo.filter(x => _estPassa(x, k)).length]), _estFiltro, 'filtro')
    + mdFichas([['tipo', t('mapas.estado.por_tipo')], ['arquivo', t('mapas.estado.por_arquivo')]], _estAgrupar, 'agrupar', t('mapas.estado.agrupar'));
  const numeros = mdNumerosBotao([
    [t('mapas.estado.definicoes'), total.toLocaleString(LINGUA_DA_TELA)],
    [t('comum.arquivos'), new Set(_estTodos.map(x => x.arquivo)).size.toLocaleString(LINGUA_DA_TELA)],
    [t('mapas.estado.com_alerta'), _estTodos.filter(x => x.alerta).length.toLocaleString(LINGUA_DA_TELA)],
  ]);
  corpo.innerHTML = mdTopo(numeros, mdAjudaInline('btn-recarregar-estado', EST_EXPLICA[_estTipo]))
    + mdListaEDetalhe('', '', {
      trilho, acima: fichas, codigo: '',
      busca: mdBuscaHtml('estado', t('mapas.estado.buscar_nome'), [['nome', t('comum.por_nome')], ['arquivo', t('comum.por_arquivo')]]),
    });
  _estDesenharLista();
  _estAbrirDetalhe();
}

// Só a lista (e o aviso da busca): a busca e os grupos redesenham isto, sem mexer no resto.
function _estDesenharLista() {
  const destino = document.querySelector('#estado-corpo .si-symbol-list');
  if (!destino) return;
  const [lista, buscando] = _estLista();
  if (lista.length && !lista.some(([, i]) => i === _estSel)) {
    _estSel = lista[0][1];
    _estAbrirDetalhe();
  }
  const chave = x => _estAgrupar === 'tipo' ? EST_NOME1[x.tipo] : x.arquivo;
  const grupos = new Map();
  lista.forEach(par => {
    const k = chave(par[0]);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(par);
  });
  let html = '';
  grupos.forEach((arr, g) => {
    const aberto = !_estFechados.has(g) || buscando;
    html += mdGrupo(g, arr.length, g, aberto, _estAgrupar === 'arquivo');
    if (!aberto) return;
    html += arr.slice(0, EST_TETO_POR_GRUPO).map(([x, i]) => mdLinha({
      arquivo: x.arquivo, nome: x.nome, ativo: i === _estSel, clique: `sel|${i}`,
      tipo: _estTipo === 'todos' && _estAgrupar === 'arquivo' ? EST_NOME1[x.tipo] : '',
      chip: x.alerta ? `<span class="est-chip est-risco-alto">${mdEsc(x.alerta)}</span>` : '',
    })).join('');
    if (arr.length > EST_TETO_POR_GRUPO) {
      html += `<div class="mp-vazio md-mais">${t('mapas.estado.mais_use_a_busca_ou', [(arr.length - EST_TETO_POR_GRUPO).toLocaleString(LINGUA_DA_TELA)])}</div>`;
    }
  });
  destino.innerHTML = html || mdVazio(t('mapas.estado.nenhum_item_neste_filtro'));
  const aviso = document.querySelector('#estado-corpo .bsa-aviso');
  if (aviso) aviso.textContent = buscando ? `${lista.length.toLocaleString(LINGUA_DA_TELA)} encontrados` : '';
}

// O detalhe e a coluna de código do item escolhido.
function _estAbrirDetalhe() {
  const det = document.querySelector('#estado-corpo .md-col-det .si-detail-content');
  const cod = document.querySelector('#estado-corpo .md-col-cod');
  if (!det) return;
  const x = _estTodos[_estSel];
  const [lista] = _estLista();
  if (!x || !lista.length) {
    det.innerHTML = mdVazio(t('mapas.estado.nenhum_item_neste_filtro'));
    if (cod) cod.innerHTML = '';
    return;
  }
  det.innerHTML = _estDetalhe(x);
  det.scrollTop = 0;
  mdCodigoCarregar(cod, x.nome, x.arquivo, x.linha);
}

// Um local clicável: guarda o local e devolve a chave do clique.
function _estLoc(o) {
  _estLocais.push(o);
  return `loc|${_estLocais.length - 1}`;
}
function _estBloco(o) {
  return `<div class="fl-bloco md-clicavel" data-md="${_estLoc(o)}"><div class="fl-bloco-cab"><b>${mdEsc(mdNomeFn(o.fn))}</b>`
    + `<small>${mdEsc(o.arquivo)}</small></div><div class="fl-linha"><span class="fl-l">${t('comum.linha_n', [o.linha])}</span>`
    + `<code>${mdEsc(o.trecho)}</code>${o.tag ? `<span class="fl-tag">${EST_ETIQUETA[o.tag] || mdEsc(o.tag)}</span>` : ''}</div></div>`;
}
function _estUso(o) {
  return `<div class="si-usage-item md-clicavel" data-md="${_estLoc(o)}"><span class="si-usage-loc">${mdEsc(o.arquivo)}:${o.linha}</span>`
    + `<span class="si-usage-snip">${mdEsc(mdNomeFn(o.fn))}${o.trecho ? ` · <code>${mdEsc(o.trecho)}</code>` : ''}</span></div>`;
}
const _estCodigos = lista => lista.map(n => `<code class="md-codigo-solto">${mdEsc(n)}</code>`).join(' ');

// Onde o valor passa, em ordem: uma raia por arquivo.
function _estPassos(x) {
  if (x.tipo === 'variaveis' || x.tipo === 'campos' || x.tipo === 'constantes') return [...(x.escreve || []), ...(x.le || [])];
  return [...x.chamadas.map(c => ({ ...c, trecho: `${c.trecho}  → ${c.valor}` })),
    { arquivo: x.arquivo, linha: x.linha, fn: x.dono, trecho: x.nome, tag: 'lê' }];
}
function _estCaminho(x) {
  const passos = _estPassos(x);
  if (!passos.length) return mdVazio(t('mapas.estado.nada_para_seguir'));
  const arqs = [...new Set(passos.map(p => p.arquivo))];
  let h = `<div class="md-raias" style="grid-template-columns:repeat(${arqs.length}, minmax(170px, 1fr))">`
    + arqs.map(a => `<div class="md-raia-cab">${mdIcone(a)} ${mdEsc(mdBase(a))}</div>`).join('');
  passos.forEach((p, i) => {
    const id = _estLoc(p);
    arqs.forEach(col => {
      h += '<div class="md-raia-cel">' + (col === p.arquivo
        ? `${i ? '<div class="md-seta">↓</div>' : ''}<div class="md-passo" data-md="${id}"><span class="n">${i + 1}</span>`
          + `<b>${mdEsc(mdNomeFn(p.fn))}</b> <span class="fl-tag">${EST_ETIQUETA[p.tag] || mdEsc(p.tag)}</span>`
          + `<code>${mdEsc(p.trecho)}</code><div class="md-passo-linha">${t('comum.linha_n', [p.linha])}</div></div>` : '') + '</div>';
    });
  });
  return h + '</div>';
}

function _estDetalhe(x) {
  _estLocais = [];
  const selos = mdSelo(EST_NOME1[x.tipo], EST_COR[x.tipo]) + (x.alerta ? mdSelo(x.alerta, 'vermelho') : '');
  let h = mdCabecalhoItem(x.nome, selos, `${x.arquivo}:${x.linha}`);
  const temCaminho = EST_TEM_CAMINHO.includes(x.tipo);
  if (temCaminho) h += `<div class="mapa-toggle md-vistas">${mdBotoes([['lista', t('mapas.estado.lista')], ['caminho', t('mapas.estado.caminho')]], _estVista, 'vista')}</div>`;
  if (temCaminho && _estVista === 'caminho') return h + _estCaminho(x);
  if (x.ambiguo) {
    h += `<div class="mp-info">${x.tipo === 'variaveis' || x.tipo === 'constantes'
      ? t('mapas.estado.outro_arquivo_define_o_mesmo')
      : t('mapas.estado.mais_de_um_item_com')}</div>`;
  }
  const arqsDe = arr => new Set(arr.map(o => o.arquivo)).size;
  if (x.tipo === 'variaveis' || x.tipo === 'campos') {
    const muda = x.escreve.filter(o => o.tag === 'muda').length;
    h += mdNums([[arqsDe([...x.escreve, ...x.le]), t('comum.arquivos_min')], [muda, t('mapas.estado.lugares_que_mudam'), muda > 1], [x.le.length, t('mapas.estado.leituras_min'), x.le.length === 0]]);
    h += mdSecao(t('mapas.estado.quem_escreve'), x.escreve.map(_estBloco).join('') || mdVazio(t('mapas.estado.ninguem_escreve_depois_de_criada')));
    h += mdSecao(t('mapas.estado.quem_le'), x.le.map(_estBloco).join('') || mdVazio(t('mapas.estado.ninguem_le')));
    if (x.porque) h += mdSecao(t('mapas.estado.por_que_importa'), `<div class="mp-info">${mdEsc(x.porque)}</div>`);
  } else if (x.tipo === 'constantes') {
    h += mdNums([[x.valor || '—', t('mapas.estado.valor_min')], [arqsDe([{ arquivo: x.arquivo }, ...x.le]), t('comum.arquivos_min')], [x.le.length, t('mapas.estado.leituras_min'), x.le.length === 0]]);
    h += mdSecao(t('mapas.estado.onde_e_lida'), x.le.map(_estBloco).join('') || mdVazio(t('mapas.estado.ninguem_le_ela_entra_em')));
  } else if (x.tipo === 'funcoes' || x.tipo === 'metodos') {
    h += mdNums([[x.chamam.length, t('mapas.estado.chamadas_min'), x.chamam.length === 0 && x.tipo === 'funcoes'], [arqsDe(x.chamam), t('mapas.estado.arquivos_que_chamam')],
      [x.params.length, t('mapas.estado.parametros_min')], [x.linhas || '—', t('comum.linhas_min')]]);
    if (x.classe) h += mdDef(t('mapas.estado.da_classe'), `<code>${mdEsc(x.classe)}</code>`);
    if (x.sobrescreve) h += mdDef(t('mapas.estado.sobrescreve'), `<code>${mdEsc(x.sobrescreve)}</code>`);
    if (x.sobrescrito_em) h += mdDef(t('mapas.estado.sobrescrito_em'), `<code>${mdEsc(x.sobrescrito_em)}</code>`);
    h += mdSecao(t('mapas.estado.parametros'), x.params.length
      ? `<table class="md-tabela"><tr><th>${t('comum.nome')}</th><th>${t('mapas.estado.valor_padrao')}</th></tr>${x.params.map(([n, p]) =>
        `<tr><td><code>${mdEsc(n)}</code></td><td>${mdEsc(p || '—')}</td></tr>`).join('')}</table>`
      : mdVazio(t('comum.nenhum')));
    h += mdSecao(`${t('mapas.estado.quem_chama', [x.chamam.length])}`, x.chamam.map(_estUso).join('')
      || mdVazio(x.tipo === 'funcoes' ? t('mapas.estado.ninguem_chama_ela_entra_em') : t('mapas.estado.ninguem_chama_pelo_nome')));
    if (x.usa && x.usa.length) h += mdSecao(t('mapas.estado.o_que_ela_usa'), `<div class="mp-info-l">${x.usa.map(c => `<span><code>${mdEsc(c)}</code></span>`).join('')}</div>`);
  } else if (x.tipo === 'classes') {
    h += mdNums([[x.metodos.length, t('mapas.estado.metodos_min')], [x.campos.length, t('mapas.estado.campos_min')], [x.filhas.length, t('mapas.estado.filhas_min')], [x.usam.length, t('mapas.estado.usos_min')]]);
    h += mdDef(t('mapas.estado.herda_de'), `<code>${mdEsc(x.herda || '—')}</code>`);
    h += mdSecao(t('mapas.estado.metodos'), x.metodos.length
      ? `<table class="md-tabela"><tr><th>${t('comum.metodo')}</th></tr>${x.metodos.map(m => `<tr><td><code>${mdEsc(m)}()</code></td></tr>`).join('')}</table>`
      : mdVazio(t('comum.nenhum')));
    h += mdSecao(t('mapas.estado.campos'), x.campos.length ? _estCodigos(x.campos.map(c => 'self.' + c)) : mdVazio(t('comum.nenhum')));
    h += mdSecao(t('mapas.estado.classes_filhas'), x.filhas.length ? _estCodigos(x.filhas) : mdVazio(t('mapas.estado.nenhuma')));
    h += mdSecao(`${t('mapas.estado.quem_usa', [x.usam.length])}`, x.usam.map(_estUso).join('') || mdVazio(t('mapas.estado.ninguem_usa_pelo_nome')));
  } else if (x.tipo === 'parametros') {
    h += mdNums([[x.chamadas.length, t('mapas.estado.chamadas_min')], [x.padrao || '—', t('mapas.estado.valor_padrao_2')]]);
    h += mdDef(t('mapas.estado.da_funcao'), `<code>${mdEsc(x.dono)}</code>`);
    h += mdSecao(t('mapas.estado.cada_chamada_o_valor_que'), x.chamadas.length
      ? `<table class="md-tabela"><tr><th>${t('mapas.estado.onde')}</th><th>${t('mapas.estado.quem_chama_2')}</th><th>${t('mapas.estado.entra')}</th></tr>`
        + x.chamadas.map(c => `<tr data-md="${_estLoc(c)}"><td>${mdEsc(mdBase(c.arquivo))}:${c.linha}</td>`
          + `<td>${mdEsc(mdNomeFn(c.fn))}</td><td><code>${mdEsc(c.valor)}</code></td></tr>`).join('') + '</table>'
      : mdVazio(t('mapas.estado.ninguem_chama_a_funcao_pelo')));
  } else if (x.tipo === 'eventos') {
    h += mdSecao(t('mapas.estado.o_elemento_na_tela'), x.elemento ? _estUso(x.elemento) : mdVazio(t('mapas.estado.o_elemento_nao_esta_escrito')));
    h += mdSecao(t('mapas.estado.quem_responde'), x.funcao_arquivo
      ? _estUso({ arquivo: x.funcao_arquivo, linha: x.funcao_linha, fn: x.funcao, trecho: '', tag: '' })
      : `<div class="mp-info-l"><span><code>${mdEsc(x.funcao || '—')}</code></span></div>`);
    h += mdSecao(t('mapas.estado.onde_e_ligado'), _estUso({ arquivo: x.arquivo, linha: x.linha, fn: x.nome, trecho: '', tag: '' }));
  } else if (x.tipo === 'ids') {
    h += mdNums([[x.lidos.length, t('mapas.estado.leituras_no_js'), x.lidos.length === 0], [x.css.length, t('mapas.estado.regras_de_css')]]);
    h += mdSecao(t('mapas.estado.quem_le_no_javascript'), x.lidos.map(_estUso).join('') || mdVazio(t('mapas.estado.nenhum_javascript_le_este_id')));
    h += mdSecao(t('mapas.estado.css_que_o_estiliza'), x.css.length
      ? `<div class="mp-info-l">${x.css.map(c => `<span>${mdEsc(c)}</span>`).join('')}</div>` : mdVazio(t('comum.nenhum')));
  } else if (x.tipo === 'imports') {
    h += mdNums([[x.usos, t('mapas.estado.usos_no_arquivo'), x.usos === 0]]);
    h += mdDef(t('mapas.estado.de_onde_vem'), mdEsc(x.de));
    h += mdSecao(t('mapas.estado.a_linha'), `<div class="mp-info-l"><span><code>${mdEsc(x.trecho)}</code></span></div>`);
  }
  return h;
}
