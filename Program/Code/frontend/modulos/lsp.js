// ── Análise › Verificação (era o LSP) ────────────────────────────────────────────────────────────
// Três grupos: erros de sintaxe (achados pela árvore do Tree-sitter), imports sem uso e os
// arquivos que não foram verificados (grandes demais, sem gramática, ilegíveis). Desenho do
// preview aceito (discussão «Melhorias gerais do programa», D45a/D45b): busca à esquerda acima
// da lista, grupos por arquivo com o ícone do tipo do arquivo (D11), «O que a regra olha» no
// detalhe, o trecho à direita e as contagens no «Números ▾» (D12). Nada além do preview (D45a).
//
// Não é consulta guardada: «▶ Analisar» roda a verificação na hora (`run_diagnostics`).

const LSP_GRUPOS = [['todos', t('comum.tudo')], ['sintaxe', t('lsp.erros_de_sintaxe')], ['import', t('lsp.import_sem_uso')], ['nao', t('lsp.nao_verificados')]];
const LSP_ROTULO = { error: t('lsp.rotulo.erro'), warning: t('lsp.rotulo.aviso'), nao: t('lsp.rotulo.pulado') };
const LSP_REGRA = {
  sintaxe: t('lsp.o_arquivo_nao_fecha_pela'),
  import: t('lsp.um_nome_e_importado_e'),
  nao: t('lsp.este_arquivo_nao_passou_pela'),
};
const LSP_AJUDA = (t('lsp.procura_no_projeto_o_que') + ' ')
  + (t('lsp.os_nomes_importados_que_o') + '\n\n')
  + (t('lsp.o_import_sem_uso_nao') + ' ')
  + (t('lsp.nem_os_modulos_que_outro') + '\n\n')
  + t('lsp.clique_em_analisar_para_verificar');

let _lspItens = null;      // [{g, sev, msg, file, rel, line, lang}]
let _lspResumo = null;
let _lspQuando = null;
let _lspGrupo = 'todos';
let _lspSel = 0;
let _lspRodando = false;
const _lspFechados = new Set();

function loadLsp() {
  const folders     = workspaceConfig.working_folders || [];
  const placeholder = document.getElementById('lsp-placeholder');
  const content     = document.getElementById('lsp-content');
  if (folders.length === 0) {
    placeholder.classList.remove('hidden');
    content.classList.add('hidden');
    return;
  }
  placeholder.classList.add('hidden');
  content.classList.remove('hidden');
  mdLigar(content, _lspClique);
  // Projeto trocado: o resultado anterior era de outro projeto.
  _lspItens = null; _lspResumo = null; _lspQuando = null; _lspSel = 0; _lspFechados.clear();
  _lspDesenhar();
}

// O caminho a partir da pasta de trabalho (o backend devolve o absoluto).
function _lspRelativo(caminho) {
  const c = String(caminho || '').replace(/\\/g, '/');
  for (const pasta of (workspaceConfig.working_folders || [])) {
    const p = String(pasta).replace(/\\/g, '/').replace(/\/$/, '');
    if (c.toLowerCase().startsWith(p.toLowerCase() + '/')) return c.slice(p.length + 1);
  }
  return c;
}

async function runLsp() {
  if (_lspRodando) return;
  _lspRodando = true;
  _lspDesenhar();
  let r;
  try {
    r = await window.pywebview.api.run_diagnostics(currentProject);
  } catch (e) {
    r = { success: false, error: String(e) };
  }
  _lspRodando = false;
  if (!r || !r.success) {
    const conteudo = document.getElementById('lsp-content');
    if (conteudo) conteudo.innerHTML = mdMensagemDeErro(new Error((r && r.error) || t('lsp.falha_ao_verificar')));
    return;
  }
  const itens = (r.diagnostics || []).map(d => ({
    g: d.code === 'import' ? 'import' : 'sintaxe', sev: d.severity === 'warning' ? 'warning' : 'error',
    msg: d.message, file: d.file, rel: _lspRelativo(d.file), line: d.line, lang: d.language || '—',
  })).concat((r.nao_verificados || []).map(n => ({
    g: 'nao', sev: 'nao', msg: n.motivo, file: n.file, rel: _lspRelativo(n.file), line: null, lang: n.language || '—',
  })));
  itens.sort((a, b) => a.rel.localeCompare(b.rel) || (a.line || 0) - (b.line || 0));
  _lspItens = itens;
  _lspResumo = r.summary || {};
  _lspQuando = new Date();
  _lspSel = 0;
  _lspDesenhar();
}

function _lspClique(grupo, valor) {
  if (grupo === 'analisar') { runLsp(); return; }
  if (grupo === 'k') _lspGrupo = valor;
  else if (grupo === 'x') { if (valor === 'fechar') (_lspItens || []).forEach(d => _lspFechados.add(d.rel)); else _lspFechados.clear(); }
  else if (grupo === 'grupo') { _lspFechados.has(valor) ? _lspFechados.delete(valor) : _lspFechados.add(valor); }
  else if (grupo === 'sel') _lspSel = +valor;
  else return;
  _lspDesenhar();
}

function _lspConta(g) {
  return (_lspItens || []).filter(d => g === 'todos' || d.g === g).length;
}

function _lspTopo() {
  const quando = _lspRodando ? t('comum.analisando')
    : _lspQuando ? `${t('lsp.analisado_hoje', [String(_lspQuando.getHours()).padStart(2, '0'), String(_lspQuando.getMinutes()).padStart(2, '0')])}`
      : t('lsp.ainda_nao_analisado');
  const esquerda = `<span class="lsp-quando">${quando}</span>`
    + `<button class="btn btn-primary btn-sm" type="button" data-md="analisar|"${_lspRodando ? ' disabled' : ''}>${_lspRodando ? t('lsp.analisando') : t('lsp.analisar')}</button>`;
  const s = _lspResumo || {};
  const numeros = _lspItens ? mdNumerosBotao([
    [t('lsp.verificados'), t('comum.n_de_m', [s.verificados || 0, s.total || 0])],
    [t('lsp.erros_de_sintaxe'), _lspConta('sintaxe')],
    [t('lsp.imports_sem_uso'), _lspConta('import')],
    [t('lsp.nao_verificados'), _lspConta('nao')],
    [t('comum.linguagens'), (s.linguagens || []).join(' · ') || '—'],
  ]) : '';
  return mdTopo(numeros, ajudaBotaoHtml(LSP_AJUDA, '', 'ajuda-direita'), esquerda);
}

function _lspDesenhar() {
  const conteudo = document.getElementById('lsp-content');
  if (!conteudo) return;
  if (!_lspItens) {
    mdDesenhar(conteudo, _lspTopo() + `<div class="mp-info">${_lspRodando ? t('lsp.analisando_arquivos')
      : t('lsp.clique_em_analisar_para_verificar_2')}</div>`);
    return;
  }
  const lista = _lspItens.map((d, i) => [d, i]).filter(([d]) => _lspGrupo === 'todos' || d.g === _lspGrupo);
  if (!lista.some(([, i]) => i === _lspSel) && lista.length) _lspSel = lista[0][1];
  const grupos = {};
  lista.forEach(([d, i]) => (grupos[d.rel] = grupos[d.rel] || []).push([d, i]));
  let itens = '';
  Object.entries(grupos).forEach(([f, arr]) => {
    const aberto = !_lspFechados.has(f);
    itens += mdGrupo(f, arr.length, f, aberto, true);
    if (aberto) itens += arr.map(([d, i]) => `<div class="lsp-diag-item si-sym-row${i === _lspSel ? ' active' : ''}" data-md="sel|${i}" data-lsp-busca="${mdEsc(d.rel + ' ' + d.msg)}">`
      + `<span class="lsp-diag-badge lsp-diag-badge-${d.sev === 'nao' ? 'warning' : d.sev}">${LSP_ROTULO[d.sev]}</span>`
      + `<div class="lsp-diag-body"><div class="lsp-diag-msg">${mdEsc(d.msg)}</div>`
      + `<div class="lsp-diag-loc">${mdIcone(d.rel)}${mdEsc(mdBase(d.rel))}${d.line ? ' :' + d.line : ''}</div></div></div>`).join('');
  });
  const acima = mdFichas(LSP_GRUPOS.map(([k, tt]) => [k, tt, _lspConta(k)]), _lspGrupo, 'k')
    + ('<div class="arvp-barra">' + '<span class="arvp-barra-titulo">' + t('comum.por_arquivo') + '</span>')
    + ('<button class="btn-icon" type="button" data-md="x|abrir" title="' + t('comum.expandir_tudo') + '">' + '⊞' + '</button>')
    + ('<button class="btn-icon" type="button" data-md="x|fechar" title="' + t('comum.retrair_tudo') + '">' + '⊟' + '</button>' + '</div>');
  const d = _lspItens[_lspSel];
  let detalhe = mdVazio(_lspItens.length ? t('lsp.nada_neste_filtro') : t('lsp.nada_a_apontar_nenhum_erro'));
  if (lista.length && d) {
    const cor = d.g === 'sintaxe' ? 'vermelho' : d.g === 'import' ? 'ambar' : 'cinza';
    const nome = LSP_GRUPOS.find(k => k[0] === d.g)[1];
    const mesmo = _lspItens.map((o, i) => [o, i]).filter(([o, i]) => o.rel === d.rel && i !== _lspSel)
      .map(([o, i]) => `<div class="si-usage-item md-clicavel" data-md="sel|${i}"><span class="si-usage-loc">${mdEsc(mdBase(o.rel))}:${o.line || '—'}</span>`
        + `<span class="si-usage-snip">${LSP_ROTULO[o.sev]} · ${mdEsc(o.msg)}</span></div>`).join('');
    detalhe = mdCabecalhoItem(d.msg, mdSelo(nome, cor) + mdSelo(d.lang, 'cinza') + mdIcone(d.rel), d.line ? `${d.rel}:${d.line}` : d.rel)
      + mdSecao(t('lsp.o_que_a_regra_olha'), `<div class="mp-info">${mdEsc(LSP_REGRA[d.g])}</div>`)
      + mdSecao(t('lsp.no_mesmo_arquivo'), mesmo || mdVazio(t('lsp.nada_mais_neste_arquivo')));
  }
  MD_BUSCA_REDESENHO.verificacao = _lspFiltrar;
  mdDesenhar(conteudo, _lspTopo() + mdListaEDetalhe(itens, detalhe, {
    busca: mdBuscaHtml('verificacao', t('lsp.buscar_arquivo_ou_mensagem')),
    acima,
    codigo: '',
  }));
  conteudo.querySelector('.md-tela').classList.add('lsp-tela');
  _lspFiltrar(conteudo.querySelector('[data-md-busca]'));
  const col = conteudo.querySelector('.md-col-cod');
  if (lista.length && d && d.line) _lspCodigo(col, d);
  else if (col) col.innerHTML = ('<div class="md-vazio-cod">' + t('lsp.este_arquivo_nao_foi_lido') + '</div>');
}

// A busca casa o arquivo OU a mensagem (o filtro comum casa só um dos dois).
function _lspFiltrar(campo) {
  const conteudo = document.getElementById('lsp-content');
  if (!conteudo || !campo) return;
  const termos = mdTermos(campo.value);
  let visiveis = 0;
  conteudo.querySelectorAll('.si-symbol-list .si-sym-row').forEach(l => {
    const ok = !termos.length || termos.some(tt => mdSemAcento(l.dataset.lspBusca).includes(tt));
    l.classList.toggle('hidden', !ok);
    if (ok) visiveis++;
  });
  conteudo.querySelectorAll('.si-symbol-list .md-grupo').forEach(g => {
    let el = g.nextElementSibling, algum = false;
    while (el && !el.classList.contains('md-grupo')) { if (!el.classList.contains('hidden')) algum = true; el = el.nextElementSibling; }
    g.classList.toggle('hidden', termos.length > 0 && !algum);
  });
  const aviso = campo.closest('.bsa-barra') && campo.closest('.bsa-barra').querySelector('.bsa-aviso');
  if (aviso) aviso.textContent = termos.length ? `${visiveis} encontrados` : '';
}

// O trecho em volta da linha, à direita (o caminho absoluto vem do próprio diagnóstico).
let _lspCodigoPedido = 0;
async function _lspCodigo(destino, d) {
  if (!destino) return;
  const pedido = ++_lspCodigoPedido;
  destino.innerHTML = ('<div class="md-vazio-cod">' + t('comum.carregando') + '</div>');
  let r;
  try {
    r = await window.pywebview.api.get_file_lines(d.file, d.line, 4);
  } catch (e) {
    r = { success: false, error: String(e) };
  }
  if (pedido !== _lspCodigoPedido || !destino.isConnected) return;
  if (!r || !r.success) { destino.innerHTML = `<div class="md-vazio-cod">${mdEsc((r && r.error) || t('lsp.sem_trecho'))}</div>`; return; }
  destino.innerHTML = `<div class="ts-code-content"><div class="ts-code-header"><span class="ts-code-sym-name">${LSP_ROTULO[d.sev]}</span>`
    + `<span class="ts-line-num">${mdEsc(mdBase(d.rel))}:${d.line}</span></div><div class="ts-code-lines">`
    + (r.lines || []).map(l => `<div class="ts-code-line${l.highlight ? ' highlight lsp-highlight' : ''}"><span class="ts-code-linenum">${l.n}</span>`
      + `<span class="ts-code-text">${mdEsc(l.text)}</span></div>`).join('') + '</div></div>';
}
