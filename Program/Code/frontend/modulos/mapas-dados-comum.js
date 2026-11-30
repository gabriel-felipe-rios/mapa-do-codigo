// ═══════════════════════════════════════════ MAPAS: peças das telas de dados ══
// O que Fluxos, Estado do programa, Código sem uso, Hierarquia de classes e
// Análise › Achados no código dividem: chamar a consulta, a moldura (busca à
// esquerda acima da lista, «Números ▾», trilho, coluna de código), a linha da
// lista, o bloco «função por função» e ligar os cliques.
//
// Nenhuma dessas telas é rotina (P14): só pergunta ao backend (`consulta_*.py`) o
// que o Índice do código e os Identificadores já gravaram. Se a rotina Índice do
// código ainda não rodou, o backend responde `sem_extra` e a tela diz isso — nunca
// fica vazia nem quebra.
//
// Todo clique vem por `data-md="chave|valor"` num elemento, ouvido uma vez só no
// contêiner da tela (`mdLigar`).

// Chama uma consulta. Falha com `Error` (e `semExtra: true` quando faltou rodar o
// Índice do código).
async function mdBuscar(metodo, ...args) {
  const r = await window.pywebview.api[metodo](currentProject, ...args);
  if (!r || !r.success) {
    const erro = new Error((r && r.error) || t('mapas.dados.comum.falha_ao_ler_os_dados'));
    erro.semExtra = !!(r && r.sem_extra);
    throw erro;
  }
  return r;
}

function mdEsc(texto) {
  return escapeHtml(texto == null ? '' : String(texto));
}

function mdBase(caminho) {
  return String(caminho || '').split('/').pop();
}

function mdIcone(caminho) {
  return iconeHTML(mdBase(caminho), false, '📄');
}

function mdEncurta(texto, n) {
  texto = String(texto == null ? '' : texto);
  return texto.length > n ? texto.slice(0, n - 1) + '…' : texto;
}

// A barra de busca das telas de dados: filtra a lista pelo NOME; vírgula separa termos;
// sem acento e sem caixa (D8, D9). Digitar só esconde linhas: não redesenha a tela,
// e o campo não perde o foco.
function mdSemAcento(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
function mdTermos(texto) {
  return mdSemAcento(texto).split(',').map(tt => tt.trim()).filter(Boolean);
}
const MD_BUSCA = {};        // o texto digitado, por chave de tela (sobrevive ao redesenho)
const MD_BUSCA_MODO = {};   // o modo escolhido («nome» / «arquivo»), por chave de tela
const MD_BUSCA_REDESENHO = {};   // chave → função que refiltra pelos dados (em vez de esconder linhas)

// A busca das telas de dados é a Barra de busca de árvore do programa (`.bsa-barra`, a
// mesma de Documentação e de Análise › Símbolos/Relações), à ESQUERDA, acima da lista
// (D5): «para combinar um pouco mais com o programa». `modos` é `[[chave, rótulo], …]`
// — «Por nome» casa o nome do item, «Por arquivo» o arquivo dele.
function mdBuscaHtml(chave, placeholder, modos) {
  const modo = MD_BUSCA_MODO[chave] || (modos && modos[0] ? modos[0][0] : 'nome');
  return `<div class="bsa-barra" data-md-busca-barra="${mdEsc(chave)}"><div class="bsa-linha">`
    + `<input type="text" class="bsa-input" data-md-busca="${mdEsc(chave)}" placeholder="${mdEsc(placeholder)}"`
    + ` value="${mdEsc(MD_BUSCA[chave] || '')}" autocomplete="off">`
    + `<button class="btn btn-muted btn-sm" type="button" data-md-buscar>${t('comum.buscar')}</button></div>`
    + (modos && modos.length ? `<div class="bsa-modos">${modos.map(([k, r]) =>
      `<button class="bsa-modo-btn${k === modo ? ' active' : ''}" type="button" data-md-busca-modo="${k}">${r}</button>`).join('')}</div>` : '')
    + '<div class="bsa-aviso"></div></div>';
}
// Esconde as linhas de `alvo` (ou do documento) que não batem com a busca; o cabeçalho de
// grupo some quando nenhuma linha dele sobrou. Filtrar não redesenha (Barra de busca de árvore).
function mdFiltrarLista(alvo, campoForcado) {
  const raiz = alvo || document;
  const campo = campoForcado || (raiz.querySelector && raiz.querySelector('[data-md-busca]')) || document.querySelector('[data-md-busca]');
  if (!campo) return;
  const termos = mdTermos(campo.value);
  const modo = MD_BUSCA_MODO[campo.dataset.mdBusca] || 'nome';
  const casa = nome => termos.length === 0 || termos.some(tt => mdSemAcento(nome).includes(tt));
  let visiveis = 0;
  raiz.querySelectorAll('.si-symbol-list .si-sym-row').forEach(linha => {
    // «nome» casa o nome da linha; outro modo casa o `data-<modo>` dela («arquivo», «metodo»…).
    const texto = modo !== 'nome'
      ? (linha.dataset[modo] || (modo === 'arquivo' ? (linha.querySelector('.si-sym-file') || {}).textContent : '') || '')
      : ((linha.querySelector('.ts-sym-name') || linha.querySelector('.si-sym-file') || {}).textContent || '');
    const ok = casa(texto);
    linha.classList.toggle('hidden', !ok);
    if (ok) visiveis++;
  });
  raiz.querySelectorAll('.si-symbol-list .md-grupo').forEach(g => {
    let el = g.nextElementSibling, algum = false;
    while (el && !el.classList.contains('md-grupo')) {
      if (!el.classList.contains('hidden')) algum = true;
      el = el.nextElementSibling;
    }
    // Grupo fechado não tem linhas no DOM: só some quando a busca está ativa.
    g.classList.toggle('hidden', termos.length > 0 && !algum);
  });
  const barra = campo.closest('.bsa-barra');
  const aviso = barra && barra.querySelector('.bsa-aviso');
  if (aviso) aviso.textContent = termos.length ? `${visiveis} encontrados` : '';
}
// Liga UMA vez, no documento: qualquer campo de busca de tela de dados filtra as listas.
let _mdBuscaLigada = false;
function mdBuscaLigar() {
  if (_mdBuscaLigada) return;
  _mdBuscaLigada = true;
  const filtrar = campo => {
    MD_BUSCA[campo.dataset.mdBusca] = campo.value;
    // Tela com lista grande demais para ter todas as linhas no DOM (Estado do programa)
    // filtra pelos dados e redesenha só a lista.
    const redesenhar = MD_BUSCA_REDESENHO[campo.dataset.mdBusca];
    if (redesenhar) redesenhar(campo);
    else mdFiltrarLista(campo.closest('.mapas-tab-content, .analise-pagina') || document, campo);
  };
  document.addEventListener('input', ev => {
    const i = ev.target.closest && ev.target.closest('[data-md-busca]');
    if (i) filtrar(i);
  });
  document.addEventListener('keydown', ev => {
    const i = ev.key === 'Enter' && ev.target.closest && ev.target.closest('[data-md-busca]');
    if (i) filtrar(i);
  });
  document.addEventListener('click', ev => {
    const barra = ev.target.closest && ev.target.closest('[data-md-busca-barra]');
    if (!barra) return;
    const campo = barra.querySelector('[data-md-busca]');
    const modo = ev.target.closest('[data-md-busca-modo]');
    if (modo) {
      MD_BUSCA_MODO[barra.dataset.mdBuscaBarra] = modo.dataset.mdBuscaModo;
      barra.querySelectorAll('[data-md-busca-modo]').forEach(b => b.classList.toggle('active', b === modo));
      filtrar(campo);
    } else if (ev.target.closest('[data-md-buscar]')) {
      filtrar(campo);
    }
  });
}

// O botão «Números ▾» (componente Dropdown informativo, `.ctx-inicial-*`): as contagens da
// tela saem de uma faixa fixa e ficam a um clique (D12) — «ocupam muito espaço».
// `pares` é `[[rótulo, valor], …]`.
function mdNumerosBotao(pares) {
  _mdNumerosLigar();
  return `<div class="ctx-inicial-wrap md-numeros"><button class="btn-ctx-inicial" type="button" data-md-numeros>${t('mapas.dados.comum.numeros')}</button>`
    + `<div class="ctx-inicial-panel ctx-inicial-panel--abaixo ctx-inicial-panel--direita hidden"><table class="ctx-inicial-table"><tbody>`
    + pares.map(([r, n]) => `<tr><td>${mdEsc(r)}</td><td class="ctx-stat">${mdEsc(n)}</td></tr>`).join('')
    + '</tbody></table></div></div>';
}
let _mdNumerosLigado = false;
function _mdNumerosLigar() {
  if (_mdNumerosLigado) return;
  _mdNumerosLigado = true;
  // Clique-fora pergunta por onde o clique passou (`composedPath`), não onde o alvo está agora.
  document.addEventListener('click', ev => {
    const caminho = ev.composedPath();
    const botao = caminho.find(el => el.dataset && el.dataset.mdNumeros !== undefined);
    document.querySelectorAll('.md-numeros .ctx-inicial-panel').forEach(painel => {
      if (botao && painel.previousElementSibling === botao) painel.classList.toggle('hidden');
      else if (!caminho.includes(painel)) painel.classList.add('hidden');
    });
  });
}

// A faixa de cima de uma tela de dados: à esquerda o que a tela quiser (vista, modo), à
// direita o «Números ▾» e o ⓘ.
function mdTopo(numerosHtml, ajudaHtml, esquerdaHtml) {
  return `<div class="md-topo">${esquerdaHtml || ''}<span class="mp-direita">${numerosHtml || ''}${ajudaHtml || ''}</span></div>`;
}

// O Trilho de categorias à esquerda (só texto — ícone só aparece junto de arquivo, D40a).
// `itens` é `[[chave, rótulo, contagem], …]`; o clique chega como `grupo|chave`.
function mdTrilho(titulo, itens, atual, grupo) {
  return `<nav class="config-trilho md-trilho"><div class="config-trilho-titulo">${mdEsc(titulo)}</div>`
    + itens.map(([k, r, n]) => `<button class="config-trilho-btn${k === atual ? ' active' : ''}" type="button" data-md="${grupo}|${k}">`
      + `<span class="md-trilho-rotulo">${r}</span>${n != null ? `<span class="md-trilho-n">${mdEsc(n)}</span>` : ''}</button>`).join('')
    + '</nav>';
}

// Uma fileira de fichas (Toggle segmentado em linha) acima da lista: `[[chave, rótulo, contagem?], …]`.
function mdFichas(lista, atual, grupo, rotulo) {
  return `<div class="md-chips">${rotulo ? `<span class="md-chips-rotulo">${rotulo}</span>` : ''}`
    + lista.map(([k, n, c]) => `<button class="mapa-toggle-btn${atual === k ? ' active' : ''}" type="button" data-md="${grupo}|${k}">`
      + `${n}${c != null ? ` (${c})` : ''}</button>`).join('') + '</div>';
}

// Cabeçalho de grupo da lista; quando o grupo é um arquivo, leva o ícone dele (D11).
function mdGrupo(nome, n, chave, aberto, ehArquivo) {
  return `<div class="md-grupo" data-md="grupo|${mdEsc(chave)}">${aberto === false ? '▸' : '▾'} `
    + `${ehArquivo ? mdIcone(nome) : ''}<span class="md-grupo-nome">${mdEsc(nome)}</span><span class="md-grupo-n">${n}</span></div>`;
}

// Peças do detalhe: selo, seção, definição, vazio, números do item e o cabeçalho com o nome.
const mdSelo = (texto, cor) => `<span class="selo-tipo md-selo-${cor}">${mdEsc(texto)}</span>`;
const mdSecao = (tt, c) => `<div class="si-usages-section"><div class="si-section-title">${tt}</div>${c}</div>`;
const mdDef = (tt, c) => `<div class="si-def-section"><div class="si-section-title">${tt}</div><div class="mp-info-l"><span>${c}</span></div></div>`;
const mdVazio = tt => `<div class="mp-vazio">${tt}</div>`;
const mdNums = lista => `<div class="md-nums">${lista.map(([n, r, alerta]) =>
  `<div class="md-num${alerta ? ' alerta' : ''}"><b>${mdEsc(n)}</b><span>${r}</span></div>`).join('')}</div>`;
const mdCabecalhoItem = (nome, selos, local) => `<div class="md-cab"><div class="md-cab-nome">${mdEsc(nome)}</div>`
  + `<div class="md-cab-linha">${selos}${local ? `<span>${mdEsc(local)}</span>` : ''}</div></div>`;

// A coluna de código à direita (a «miniatura», D51a): o trecho do arquivo onde o nome mora,
// que muda a cada clique. As linhas vêm de `get_trecho_do_projeto` (caminho relativo).
let _mdCodigoPedido = 0;
async function mdCodigoCarregar(destino, titulo, arquivo, linha) {
  if (!destino) return;
  const pedido = ++_mdCodigoPedido;
  if (!arquivo) { destino.innerHTML = ('<div class="md-vazio-cod">' + t('mapas.dados.comum.sem_trecho_para_mostrar') + '</div>'); return; }
  destino.innerHTML = ('<div class="md-vazio-cod">' + t('comum.carregando') + '</div>');
  let r;
  try {
    r = await window.pywebview.api.get_trecho_do_projeto(currentProject, arquivo, linha, 6);
  } catch (e) {
    r = { success: false, error: String(e) };
  }
  // Outro clique chegou antes desta resposta, ou a tela foi redesenhada: esta não vale mais.
  if (pedido !== _mdCodigoPedido || !destino.isConnected) return;
  if (!r || !r.success || !(r.lines || []).length) {
    destino.innerHTML = `<div class="md-vazio-cod">${mdEsc((r && r.error) || t('mapas.dados.comum.sem_trecho_para_mostrar'))}</div>`;
    return;
  }
  destino.innerHTML = `<div class="ts-code-content"><div class="ts-code-header"><span class="ts-code-sym-name">${mdEsc(titulo)}</span>`
    + `<span class="ts-line-num">${mdEsc(mdBase(arquivo))}:${linha}</span></div><div class="ts-code-lines">`
    + r.lines.map(l => `<div class="ts-code-line${l.highlight ? ' highlight' : ''}"><span class="ts-code-linenum">${l.n}</span>`
      + `<span class="ts-code-text">${mdEsc(l.text)}</span></div>`).join('') + '</div></div>';
}

// `salvar` → `salvar()`; «nível do arquivo», «herda: X» e nomes de evento ficam como são.
function mdNomeFn(fn) {
  return /^[\w$.]+$/.test(fn || '') ? `${fn}()` : (fn || '');
}

// A mensagem de erro de uma tela: o `sem_extra` é um aviso, não um erro.
function mdMensagemDeErro(erro) {
  return erro.semExtra
    ? `<div class="mp-info">${mdEsc(erro.message)}</div>`
    : `<div class="mp-info">${t('mapas.dados.comum.erro', [mdEsc(erro.message)])}</div>`;
}

// Uma fila de botões `[chave, rótulo]`; o ativo leva `.active`. `grupo` é o nome do clique.
function mdBotoes(lista, atual, grupo) {
  return lista.map(([k, n]) =>
    `<button class="mapa-toggle-btn${atual === k ? ' active' : ''}" type="button" data-md="${grupo}|${k}">${n}</button>`).join('');
}

// Liga UMA vez o clique de um contêiner: `aoClicar(grupo, valor, elemento)`.
function mdLigar(contêiner, aoClicar) {
  if (!contêiner || contêiner.dataset.mdLigado) return;
  contêiner.dataset.mdLigado = '1';
  mdBuscaLigar();
  contêiner.addEventListener('click', ev => {
    const alvo = ev.target.closest('[data-md]');
    if (!alvo || !contêiner.contains(alvo)) return;
    const partes = alvo.dataset.md.split('|');
    aoClicar(partes[0], partes.slice(1).join('|'), alvo);
  });
}

// A linha da lista à esquerda: ícone + nome do arquivo, depois a contagem + o nome.
function mdLinha({ arquivo, tipo, nome, ativo, clique, chip }) {
  return `<div class="si-sym-row${ativo ? ' active' : ''}" data-md="${clique}" data-arquivo="${mdEsc(arquivo)}">`
    + `<span class="si-sym-arq">${mdIcone(arquivo)}<span class="si-sym-file">${mdEsc(mdBase(arquivo))}</span></span>`
    + `<span class="si-sym-alvo">${tipo ? `<span class="si-sym-tipo">${tipo}</span>` : ''}`
    + `<span class="ts-sym-name">${mdEsc(nome)}</span></span>${chip || ''}</div>`;
}

const MD_ETIQUETA = { nasce: t('mapas.etiqueta.nasce_aqui'), muda: t('mapas.etiqueta.muda_aqui'), 'lê': t('mapas.dados.comum.so_le') };

// Um bloco «função por função»: o cabeçalho com a função e o arquivo, e as linhas
// (só os `tipos` pedidos, se houver).
function mdBloco(bloco, tipos) {
  const linhas = bloco.linhas.filter(x => !tipos || tipos.includes(x.tipo));
  return `<div class="fl-bloco"><div class="fl-bloco-cab"><b>${mdEsc(mdNomeFn(bloco.fn))}</b>`
    + `<small>${mdEsc(bloco.arquivo)}</small></div>`
    + linhas.map(x => `<div class="fl-linha"><span class="fl-l">${t('comum.linha_n', [x.l])}</span>`
      + `<code>${mdEsc(x.trecho)}</code><span class="fl-tag">${MD_ETIQUETA[x.tipo]}</span></div>`).join('')
    + '</div>';
}

// Uma linha de uso (quem chama / quem usa): `arquivo:linha`, a função e o trecho.
function mdUso(u) {
  return `<div class="si-usage-item"><span class="si-usage-loc">${mdEsc(u.arquivo)}:${u.linha}</span>`
    + `<span class="si-usage-snip">${mdEsc(mdNomeFn(u.fn))}${u.trecho ? ` · <code>${mdEsc(u.trecho)}</code>` : ''}</span></div>`;
}

// Troca o conteúdo de uma tela de dados SEM perder onde a lista estava rolada: ao
// clicar num item a tela é redesenhada, e a lista voltava para o topo.
const MD_ROLAGENS = ['.si-symbol-list', '.md-col-det .si-detail-content'];
function mdDesenhar(corpo, html) {
  const antes = MD_ROLAGENS.map(s => { const e = corpo.querySelector(s); return e ? e.scrollTop : null; });
  corpo.innerHTML = html;
  mdFiltrarLista(corpo);
  MD_ROLAGENS.forEach((s, i) => { const e = corpo.querySelector(s); if (e && antes[i] != null) e.scrollTop = antes[i]; });
}

// Clicar num item NÃO redesenha a lista (milhares de linhas): só passa a marca de «ativo» e troca o
// detalhe. Devolve false se a tela ainda não tem lista (aí quem chamou redesenha inteira).
function mdSelecionar(corpo, valor, detalheHtml) {
  const lista = corpo && corpo.querySelector('.si-symbol-list');
  const detalhe = corpo && corpo.querySelector('.si-detail-content');
  if (!lista || !detalhe) return false;
  const alvo = `sel|${valor}`;
  let achou = false;
  lista.querySelectorAll('.si-sym-row').forEach(l => {
    const eh = l.dataset.md === alvo;
    l.classList.toggle('active', eh);
    if (eh) achou = true;
  });
  if (!achou) return false;
  detalhe.innerHTML = detalheHtml;
  detalhe.scrollTop = 0;
  return true;
}

// A moldura lista + detalhe das telas de dados. `opcoes`:
//   busca   — a Barra de busca (`mdBuscaHtml`), em cima da coluna da lista, à esquerda (D5)
//   acima   — o que fica entre a busca e a lista (fichas de filtro, «Agrupar»)
//   trilho  — o Trilho de categorias, antes da lista
//   codigo  — se vier (mesmo vazio), abre a coluna de código à direita (`.md-col-cod`)
function mdListaEDetalhe(listaHtml, detalheHtml, opcoes) {
  const o = opcoes || {};
  return `<div class="si-layout dados-layout md-tela">${o.trilho || ''}`
    + `<div class="si-list-panel md-col-lista">${o.busca || ''}${o.acima || ''}<div class="si-symbol-list">${listaHtml}</div></div>`
    + `<div class="si-detail-panel md-col-det"><div class="si-detail-content">${detalheHtml}</div></div>`
    + (o.codigo !== undefined ? `<div class="md-col-cod">${o.codigo}</div>` : '') + '</div>';
}

// Telas de dados NÃO têm cabeçalho: o título é o nome da aba, e «Recarregar» saiu (a tela lê o que
// as rotinas gravaram e a consulta fica guardada em disco até a rotina rodar de novo). O texto da
// ajuda de cada tela é registrado aqui e aparece no ⓘ da primeira linha de botões
// (`mdAjudaInline`). `titulo` fica na assinatura só para quem lê o template.
const MD_AJUDA = {};
function mdCabecalho(titulo, frase, idBotao) {
  MD_AJUDA[idBotao] = frase;
  return '';
}

// O ⓘ, à direita da linha de botões; `extra` é o texto que muda com a escolha da tela.
function mdAjudaInline(idBotao, extra) {
  const base = MD_AJUDA[idBotao] || '';
  const mais = String(extra || '').replace(/<[^>]+>/g, '');
  return ajudaBotaoHtml(mais ? (base ? base + '\n\n' + mais : mais) : base, '', 'ajuda-direita');
}
