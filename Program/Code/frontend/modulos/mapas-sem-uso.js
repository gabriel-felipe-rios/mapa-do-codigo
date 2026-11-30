// ═══════════════════════════════════════════════ MAPAS: Código sem uso ══
// O que nenhum outro arquivo do projeto usa (D82, D96, D113). Não é uma rotina:
// lê o que o Índice do código, os Identificadores e o Grafo de imports já gravaram
// (`get_codigo_sem_uso`). Não existe filtro nem selo «só usada em teste» (P12).

let _suDados = null;
let _suFiltro = 'todas';
let _suSel = null;              // chave: tipo|nome@arquivo:linha

const SU_TIPOS = { function: t('comum.funcao'), method: t('comum.metodo'), class: t('comum.classe'), constant: t('mapas.sem.uso.constante'), variable: t('mapas.sem.uso.variavel'), arquivo: t('comum.arquivo') };

const SU_EXPLICA = (t('mapas.sem.uso.codigo_morto_e_o_que') + ' ')
  + (t('mapas.sem.uso.usada_so_dentro_do_proprio') + ' ')
  + (t('mapas.sem.uso.arquivos_que_nao_fazem_nada') + ' ')
  + (t('mapas.sem.uso.nao_executa_nada_nao_entram') + ' ')
  + '<code>&lt;script&gt;</code>, a função citada por um evento da tela (<code>onclick="salvar()"</code>), '
  + (t('mapas.sem.uso.os_nomes_especiais_da_linguagem') + ' ')
  + t('mapas.sem.uso.escrito_direto_a_tela_consulta');

// Junta as três listas numa só, marcando de qual vem cada item.
function _suItens(dados) {
  const com = (lista, grupo) => lista.map(i => ({ ...i, grupo }));
  return [
    ...com(dados.sem_nenhum_uso, 'nenhum'),
    ...com(dados.so_no_proprio_arquivo, 'proprio'),
    ...com(dados.arquivos_que_nao_fazem_nada, 'arquivo'),
  ];
}

const _suChave = i => `${i.tipo}|${i.nome}@${i.arquivo}:${i.linha}`;

async function renderSemUso() {
  const corpo = document.getElementById('sem-uso-corpo');
  if (!corpo) return;
  mdLigar(corpo, _suClique);
  const recarregar = document.getElementById('btn-recarregar-sem-uso');
  if (recarregar && !recarregar.dataset.mdLigado) {
    recarregar.dataset.mdLigado = '1';
    recarregar.addEventListener('click', () => { _suDados = null; renderSemUso(); });
  }
  if (!_suDados) {
    corpo.innerHTML = ('<div class="mapa-placeholder">' + t('comum.lendo_o_indice') + '</div>');
    try {
      _suDados = await mdBuscar('get_codigo_sem_uso');
    } catch (erro) {
      corpo.innerHTML = mdMensagemDeErro(erro);
      return;
    }
  }
  _suDesenhar();
}

function _suClique(grupo, valor) {
  if (grupo === 'filtro') { _suFiltro = valor; _suSel = null; }
  else if (grupo === 'sel') {
    _suSel = valor;
    const item = _suItens(_suDados).find(i => _suChave(i) === valor);
    if (item && mdSelecionar(document.getElementById('sem-uso-corpo'), valor, _suDetalhe(item))) return;
  }
  _suDesenhar();
}

function _suDesenhar() {
  const corpo = document.getElementById('sem-uso-corpo');
  const todos = _suItens(_suDados);
  const contar = g => todos.filter(i => i.grupo === g).length;
  const filtros = [['todas', `${t('mapas.sem.uso.todas', [todos.length])}`], ['nenhum', `${t('mapas.sem.uso.sem_nenhum_uso', [contar('nenhum')])}`],
                   ['proprio', `${t('mapas.sem.uso.usada_so_dentro_do_proprio_2', [contar('proprio')])}`],
                   ['arquivo', `${t('mapas.sem.uso.arquivos_que_nao_fazem_nada_2', [contar('arquivo')])}`]];
  const lista = todos.filter(i => _suFiltro === 'todas' || i.grupo === _suFiltro);
  const sel = lista.find(i => _suChave(i) === _suSel) || lista[0];

  const f = _suDados.fora || {};
  const partes = [];
  if (f.eventos) partes.push(`${t('mapas.sem.uso.funcoes_citadas_por_eventos', [f.eventos])}`);
  if (f.nomes_especiais) partes.push(`${f.nomes_especiais} nomes especiais`);
  if (f.sobrescritas) partes.push(`${t('mapas.sem.uso.metodos_que_sobrescrevem_o_da', [f.sobrescritas])}`);
  if (f.arquivos_principais || f.alvo_de_disco) partes.push(`${t('mapas.sem.uso.arquivos_principais_ou_alvo_de', [(f.arquivos_principais || 0) + (f.alvo_de_disco || 0)])}`);
  if (f.nomes_curtos) partes.push(`${t('mapas.sem.uso.nomes_de_menos_de_3', [f.nomes_curtos])}`);
  if (f.paginas_html) partes.push(`${t('mapas.sem.uso.paginas_html', [f.paginas_html])}`);
  const transparencia = partes.length
    ? `<div class="mp-stats">${t('mapas.sem.uso.ficaram_de_fora_por_regra', [partes.join(', ')])}</div>` : '';

  const topo = `<div class="mapa-toggle fluxo-subabas">${mdBotoes(filtros, _suFiltro, 'filtro')}<span class="mp-direita">${mdAjudaInline('btn-recarregar-sem-uso', SU_EXPLICA)}</span></div>`
    + transparencia;
  if (!sel) {
    corpo.innerHTML = topo + ('<div class="mp-info">' + t('mapas.sem.uso.nada_nesta_lista_todo_nome') + '</div>');
    return;
  }

  const itens = lista.map(i => mdLinha({
    arquivo: i.arquivo, nome: i.nome, ativo: i === sel, clique: `sel|${_suChave(i)}`,
    tipo: `<span class="ts-lang-badge">${SU_TIPOS[i.tipo] || i.tipo}</span>`,
    chip: i.grupo === 'proprio'
      ? ('<span class="est-chip est-risco-baixo">' + t('mapas.sem.uso.so_neste_arquivo') + '</span>')
      : ('<span class="est-chip est-risco-alto">' + t('mapas.sem.uso.0_usos') + '</span>'),
  })).join('');
  mdDesenhar(corpo, topo + mdListaEDetalhe(itens, _suDetalhe(sel), { busca: mdBuscaHtml('sem-uso', t('mapas.sem.uso.buscar_item')) }));
}

function _suDetalhe(sel) {
  const codigo = (sel.codigo || []).map(c =>
    `<div class="ts-code-line"><span class="ts-code-linenum">${c.l}</span><span class="ts-code-text">${mdEsc(c.texto)}</span></div>`).join('');
  const usos = sel.grupo === 'proprio'
    ? ('<span>' + t('mapas.sem.uso.so_dentro_do_proprio_arquivo') + '</span>')
    : `<span>${t('mapas.sem.uso.nenhum_no_codigo')}</span><span>${sel.publica ? t('mapas.sem.uso.pode_ser_chamada_de_fora') : t('mapas.sem.uso.so_dentro_do_projeto')}</span>`;
  return `<div class="si-def-section"><div class="si-section-title">${t('mapas.sem.uso.definicao')}</div>`
    + `<div class="si-def-info"><strong>${mdEsc(sel.nome)}</strong><span class="ts-lang-badge">${SU_TIPOS[sel.tipo] || sel.tipo}</span>`
    + `<span class="si-def-path">${mdEsc(sel.arquivo)} <span class="ts-line-num">:${sel.linha}</span></span></div>`
    + `<div class="ts-code-lines si-def-code">${codigo}</div></div>`
    + `<div class="si-usages-section"><div class="si-section-title">${t('mapas.sem.uso.usos')}</div><div class="mp-info-l">${usos}</div></div>`
    + `<div class="si-usages-section"><div class="si-section-title">${t('mapas.sem.uso.por_que_aparece')}</div><div class="mp-info">${mdEsc(sel.motivo)}</div></div>`;
}
