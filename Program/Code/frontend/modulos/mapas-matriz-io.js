// ══════════════════════════════════════════ MAPAS: MATRIZ DE I/O ══
// Irmã da Matriz de Dependências, com um eixo diferente — e o motivo importa.
//
// Lá as duas pontas são a mesma lista de arquivos: "linha importa coluna".
// Aqui a coluna NÃO pode ser o alvo no disco, porque esse alvo não existe no
// código-fonte: ele é montado em execução, a partir das pastas que o usuário
// configura. Foi medido por quatro métodos (regex, AST, AST com resolução de
// variáveis, tree-sitter): zero de 716 chamadas resolvem para um caminho
// literal. Por isso a coluna é a OPERAÇÃO.
// Quadro completo em `Saída dos comandos/Discussões/Base de dados do Mapa de IO/`.

// Ícones e rótulos de cada tipo de operação.
const MIO_ICONS = {
  read_file:   '📄',
  write_file:  '💾',
  read_dir:    '📂',
  create_dir:  '🗂️',
  delete_file: '🗑️',
  delete_dir:  '🗑️',
  delete:      '🗑️',
  check_file:  '🔍',
  check_dir:   '🔍',
  check_path:  '🔍',
};

const MIO_LABELS = {
  read_file:   t('mapas.matriz.io.le_arquivo'),
  write_file:  t('mapas.matriz.io.escreve_arquivo'),
  read_dir:    t('mapas.matriz.io.le_pasta'),
  create_dir:  t('mapas.matriz.io.cria_pasta'),
  delete_file: t('mapas.matriz.io.deleta_arquivo'),
  delete_dir:  t('mapas.matriz.io.deleta_pasta'),
  delete:      t('mapas.matriz.io.deleta'),
  check_file:  t('mapas.matriz.io.verifica_arquivo'),
  check_dir:   t('mapas.matriz.io.verifica_pasta'),
  check_path:  t('mapas.matriz.io.verifica_caminho'),
};

//
// Estado e helpers compartilhados (`_ioData`, `_buscarIO`, `_wireToggle`) moram
// em `mapas.js` — este arquivo só lê e reatribui, nunca redeclara.

// Os 10 tipos que o backend devolve, agrupados nas 5 famílias. O agrupamento é
// só do EIXO: o tipo exato continua em cada operação e aparece no painel.
const MIOM_FAMILIAS = [
  { chave: 'le',       ico: '📄', rotulo: t('comum.le'),       tipos: ['read_file', 'read_dir'] },
  { chave: 'escreve',  ico: '💾', rotulo: t('mapas.matriz.io.escreve'),  tipos: ['write_file'] },
  { chave: 'cria',     ico: '🗂️', rotulo: t('mapas.matriz.io.cria'),     tipos: ['create_dir'] },
  { chave: 'deleta',   ico: '🗑️', rotulo: t('mapas.matriz.io.deleta'),   tipos: ['delete_file', 'delete_dir', 'delete'] },
  { chave: 'verifica', ico: '🔍', rotulo: t('mapas.matriz.io.verifica'), tipos: ['check_file', 'check_dir', 'check_path'] },
];

// tipo → família, derivado da tabela acima. Uma lista só, sem gêmeo para
// divergir: era esse o defeito que a obra do scanner acabou de tirar do backend.
const MIOM_FAMILIA_DE = {};
MIOM_FAMILIAS.forEach(f => f.tipos.forEach(tt => { MIOM_FAMILIA_DE[tt] = f.chave; }));

// As colunas do modo Detalhada, na ordem em que a aba Operações de disco já
// mostra os filtros — quem aprendeu a ordem lá reconhece aqui.
const MIOM_COLUNAS_DETALHE = [
  'read_file', 'write_file', 'read_dir', 'create_dir', 'delete_file',
  'delete_dir', 'delete', 'check_file', 'check_dir', 'check_path',
];

// Cores das famílias na vista Agrupada (as mesmas de `mapas-matriz-io.css`).
const MIOM_RGB_DA_FAMILIA = {
  le:       'var(--blue-rgb)',
  escreve:  'var(--green-rgb)',
  cria:     'var(--amber-rgb)',
  deleta:   'var(--red-rgb)',
  verifica: 'var(--cinza-rgb)',
};

// ── O `cfg` de uma matriz de pastas ───────────────────────────────────────────
// O desenho (árvore de pastas, painel, vista Agrupada) é o mesmo para as
// Operações de disco e para o Por tipo; o que muda mora no `cfg`:
//
//   chave, rotuloCanto, comTotal, unidade           texto e totais
//   idGrade, idPainel, idCaminho, idStat, idLegenda, idAgrupada, idAba
//   estado   { modo, arvore, abertas, sel, files, agr }   (`agr` = estado da vista Agrupada)
//   colunas()                      → [{ chave, ico, rotulo, familia?, rgb? }]
//   valor(contagem, coluna)        → quantas entradas deste nó caem nesta coluna
//   tiposDaColuna(coluna)          → os `type` das entradas que a coluna soma
//   itens(entradas, coluna)        → { lista: [{ ic, nome, meta?, arquivo?, linhas? }], aviso }
//   legenda()                      → HTML da legenda
//   cabecalhoAgrupada              'miom' (barra da Matriz) | 'barra'
//   queQuem, queTem, dica          frases do painel da vista Agrupada
const MIOM_CFG_DISCO = {
  chave: 'mio-matriz',
  idAba: 'mapa-matriz-io',
  idGrade: 'mio-matriz-grade',
  idPainel: 'mio-matriz-painel',
  idCaminho: 'mio-matriz-caminho',
  idStat: 'mio-matriz-stat',
  idLegenda: 'mio-matriz-legenda',
  idAgrupada: 'mio-matriz-agrupada',
  rotuloCanto: t('mapas.matriz.io.pasta_arquivo'),
  comTotal: true,
  unidade: t('comum.operacoes_min'),
  substantivo: t('comum.operacoes_min'),
  queQuem: t('mapas.matriz.io.quais_arquivos_fazem_isso'),
  queTem: t('mapas.matriz.io.o_que_faz_no_disco'),
  dica: t('mapas.matriz.io.clique_numa_celula_para_ver'),
  cabecalhoAgrupada: 'miom',
  vazio: t('mapas.matriz.io.nenhuma_operacao_de_disco_encontrada'),
  painelVazio: t('mapas.matriz.io.clique_numa_celula_para_ver_2'),
  estado: {
    modo: 'resumida',      // 'resumida' (5 famílias) | 'detalhada' (10 tipos)
    arvore: null,          // { nós da árvore de pastas, já com os totais }
    abertas: new Set(),    // caminhos de pasta expandidos
    sel: null,             // 'caminho|coluna' da célula selecionada
    files: [],
    agr: mapaEstadoNovo(),
  },
  colunas() {
    return this.estado.modo === 'detalhada'
      ? MIOM_COLUNAS_DETALHE.map(tt => ({
          chave: tt,
          ico: MIO_ICONS[tt] || '•',
          rotulo: MIO_LABELS[tt] || tt,
          familia: MIOM_FAMILIA_DE[tt] || 'le',
        }))
      : MIOM_FAMILIAS.map(f => ({ chave: f.chave, ico: f.ico, rotulo: f.rotulo, familia: f.chave }));
  },
  valor(contagem, coluna) {
    if (this.estado.modo === 'detalhada') return contagem[coluna.chave] || 0;
    const familia = MIOM_FAMILIAS.find(f => f.chave === coluna.chave);
    if (!familia) return 0;
    return familia.tipos.reduce((soma, tt) => soma + (contagem[tt] || 0), 0);
  },
  tiposDaColuna(coluna) {
    return this.estado.modo === 'detalhada'
      ? [coluna.chave]
      : (MIOM_FAMILIAS.find(f => f.chave === coluna.chave) || { tipos: [] }).tipos;
  },
  itens(entradas, coluna) {
    // Teto de 120 para não travar a tela numa pasta grande — e o corte nunca é
    // mudo: quem vê 120 achando que são todas conclui errado.
    const TETO = 120;
    const lista = entradas.slice(0, TETO).map(o => {
      const linhas = [];
      if (o.caminho_direto === true) linhas.push(t('mapas.matriz.io.caminho_escrito_direto'));
      else if (o.caminho_direto === false) linhas.push('caminho montado');
      else linhas.push(t('mapas.matriz.io.o_arquivo_aberto_na_linha'));
      if (o.destino) linhas.push(`${t('mapas.matriz.io.destino', [o.destino])}`);
      (o.via || []).forEach(v => linhas.push(`${t('mapas.matriz.io.tambem_na_linha', [v.chamada, v.linha])}`));
      if (o.trecho) linhas.push(o.trecho);
      return {
        ic: coluna.ico,
        nome: `L${o.line} · ${o.chamada || o.call || ''}${o.alvo ? ` → ${o.alvo}` : ''}`,
        arquivo: o.arquivo,
        linhas,
      };
    });
    return {
      lista,
      aviso: entradas.length > TETO ? `${t('mapas.matriz.io.operacoes_nao_listadas', [entradas.length - TETO])}` : '',
    };
  },
  legenda() {
    const itens = MIOM_FAMILIAS.map(f =>
      `<span class="miom-leg-item"><i class="miom-leg-cor miom-fam-${f.chave}"></i>${f.ico} ${f.rotulo}</span>`).join('');
    const nota = this.estado.modo === 'detalhada'
      ? t('mapas.matriz.io.uma_coluna_por_tipo_os')
      : t('mapas.matriz.io.os_10_tipos_agrupados_em');
    return itens + `<span class="miom-leg-nota">${nota}</span>`;
  },
};

// ── Montagem da árvore ────────────────────────────────────────────────────────
// Agrupa os arquivos por pasta e soma as operações de baixo para cima. A soma é
// de OPERAÇÕES, não de arquivos: uma pasta fechada mostra tudo que os arquivos
// dela fazem, que é a pergunta "o que acontece aqui dentro".
function _miomMontarArvore(files) {
  const raiz = { nome: '', caminho: '', pastas: new Map(), arquivos: [], contagem: {} };

  function somar(no, tipo) {
    no.contagem[tipo] = (no.contagem[tipo] || 0) + 1;
  }

  files.forEach(f => {
    const rel = (f.relative || '').replace(/\\/g, '/');
    const partes = rel.split('/').filter(Boolean);
    const nomeArquivo = partes.pop();
    let no = raiz;
    const trilha = [];
    partes.forEach(p => {
      trilha.push(p);
      const caminho = trilha.join('/');
      if (!no.pastas.has(p)) {
        no.pastas.set(p, { nome: p, caminho, pastas: new Map(), arquivos: [], contagem: {} });
      }
      no = no.pastas.get(p);
    });
    const arquivo = { nome: nomeArquivo, caminho: rel, contagem: {}, entries: f.entries || [] };
    (f.entries || []).forEach(e => somar(arquivo, e.type));
    no.arquivos.push(arquivo);

    // Sobe a contagem por toda a trilha, inclusive a raiz.
    let sobe = raiz;
    somarTodos(sobe, arquivo);
    trilha.reduce((atual, p) => {
      const filho = atual.pastas.get(p);
      somarTodos(filho, arquivo);
      return filho;
    }, raiz);
  });

  function somarTodos(no, arquivo) {
    Object.keys(arquivo.contagem).forEach(tt => {
      no.contagem[tt] = (no.contagem[tt] || 0) + arquivo.contagem[tt];
    });
  }

  return raiz;
}

// Quantas entradas deste nó caem nesta coluna (família ou tipo exato).
function _miomValor(cfg, contagem, coluna) {
  return cfg.valor(contagem, coluna);
}

function _miomColunas(cfg) {
  return cfg.colunas();
}

// As linhas visíveis, na ordem do desenho: pasta, e — se aberta — os filhos.
function _miomLinhasVisiveis(no, nivel, saida, abertas) {
  [...no.pastas.values()]
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .forEach(pasta => {
      const aberta = abertas.has(pasta.caminho);
      const temFilhos = pasta.pastas.size > 0 || pasta.arquivos.length > 0;
      saida.push({ tipo: 'pasta', nivel, no: pasta, aberta, temFilhos });
      if (aberta) _miomLinhasVisiveis(pasta, nivel + 1, saida, abertas);
    });
  // Os arquivos vêm depois das subpastas, sempre — inclusive na raiz. A raiz
  // não tem linha própria para abrir/fechar, então esconder os arquivos dela
  // faria sumir da tela quem mora direto na pasta de trabalho (um `main.py` na
  // raiz do projeto, por exemplo), sem nenhuma seta para revelá-lo.
  no.arquivos
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .forEach(arq => saida.push({ tipo: 'arquivo', nivel, no: arq }));
  return saida;
}

// ── Render ────────────────────────────────────────────────────────────────────
// Mensagem nas duas vistas (a que está escondida também precisa dela).
function _miomMensagem(cfg, html) {
  const grade = document.getElementById(cfg.idGrade);
  if (grade) grade.innerHTML = `<div class="mapa-placeholder">${html}</div>`;
  const agr = document.getElementById(cfg.idAgrupada);
  if (agr) agr.innerHTML = `<div class="mapa-placeholder">${html}</div>`;
}

async function renderMatrizIO() {
  const cfg = MIOM_CFG_DISCO;
  const grade = document.getElementById(cfg.idGrade);
  if (!grade) return;
  mapaVistaAplicar(cfg.idAba, cfg.estado.agr.vista);
  _miomMensagem(cfg, t('mapas.matriz.io.escaneando_arquivos'));
  cfg.estado.sel = null;
  _miomResetPainel(cfg);

  let dados;
  try {
    dados = await _buscarIO();
  } catch (err) {
    _miomMensagem(cfg, `${t('comum.erro_4', [escapeHtml(err.message)])}`);
    return;
  }

  _miomCobertura(dados);
  const files = dados.files || [];
  if (!files.length) {
    _miomMensagem(cfg, cfg.vazio);
    _miomLegenda(cfg);
    return;
  }
  _miomCarregar(cfg, files);
}

// Põe os arquivos no estado, monta a árvore e desenha a vista que está na frente.
// É o ponto de entrada comum: o Por tipo chama com o `cfg` dele.
function _miomCarregar(cfg, files) {
  const st = cfg.estado;
  st.files = files;
  st.arvore = _miomMontarArvore(files);
  if (!st.abertas.size) _miomAberturaInicial(cfg);
  _miomRedesenhar(cfg);
}

function _miomRedesenhar(cfg) {
  mapaVistaAplicar(cfg.idAba, cfg.estado.agr.vista);
  if (cfg.estado.agr.vista === 'agrupada') _miomDesenharAgrupada(cfg);
  else _miomDesenhar(cfg);
  _miomLegenda(cfg);
}

function _miomDesenhar(cfg) {
  const st = cfg.estado;
  const grade = document.getElementById(cfg.idGrade);
  if (!grade || !st.arvore) return;

  const colunas = _miomColunas(cfg);
  const linhas = _miomLinhasVisiveis(st.arvore, 0, [], st.abertas);

  const tabela = document.createElement('table');
  tabela.className = 'miom-table';

  const thead = tabela.createTHead();
  const trCab = thead.insertRow();
  const thCanto = document.createElement('th');
  thCanto.className = 'miom-canto';
  thCanto.textContent = cfg.rotuloCanto;
  trCab.appendChild(thCanto);
  colunas.forEach(c => {
    const th = document.createElement('th');
    th.className = `miom-col-header${c.familia ? ` miom-fam-${c.familia}` : ''}`;
    if (c.rgb) th.style.color = `rgb(${c.rgb})`;
    th.title = c.rotulo;
    th.innerHTML = `<span class="miom-col-ico">${c.ico}</span><span class="miom-col-rot">${escapeHtml(c.rotulo)}</span>`;
    trCab.appendChild(th);
  });
  if (cfg.comTotal) {
    const thTotal = document.createElement('th');
    thTotal.className = 'miom-col-header miom-col-total';
    thTotal.textContent = t('comum.total');
    trCab.appendChild(thTotal);
  }

  const tbody = tabela.createTBody();
  linhas.forEach(linha => {
    const tr = tbody.insertRow();
    tr.className = linha.tipo === 'pasta' ? 'miom-linha-pasta' : 'miom-linha-arquivo';
    // Linha inteira marcada (D18): clicar em qualquer parte da linha a marca; clicar de novo
    // desmarca. O ouvinte é de CAPTURA para rodar antes do da seta da pasta, que redesenha:
    // assim a marca já está em `st.linhaSel` quando o redesenho acontece.
    const caminhoDaLinha = linha.no.caminho;
    if (st.linhaSel === caminhoDaLinha) tr.classList.add('miom-linha-sel');
    tr.addEventListener('click', () => {
      st.linhaSel = st.linhaSel === caminhoDaLinha ? null : caminhoDaLinha;
      grade.querySelectorAll('tr.miom-linha-sel').forEach(x => x.classList.remove('miom-linha-sel'));
      if (st.linhaSel) tr.classList.add('miom-linha-sel');
    }, true);

    const th = document.createElement('th');
    th.className = 'miom-row-header';
    th.style.paddingLeft = `${10 + linha.nivel * 16}px`;
    if (linha.tipo === 'pasta') {
      const seta = linha.temFilhos ? (linha.aberta ? '▾' : '▸') : '·';
      th.innerHTML = `<span class="miom-seta">${seta}</span>${escapeHtml(linha.no.nome)}/`;
      th.title = linha.no.caminho;
      if (linha.temFilhos) {
        th.classList.add('miom-clicavel');
        th.addEventListener('click', () => {
          if (st.abertas.has(linha.no.caminho)) st.abertas.delete(linha.no.caminho);
          else st.abertas.add(linha.no.caminho);
          _miomDesenhar(cfg);
        });
      }
    } else {
      th.innerHTML = `<span class="miom-seta"></span>${escapeHtml(linha.no.nome)}`;
      th.title = linha.no.caminho;
    }
    tr.appendChild(th);

    let total = 0;
    colunas.forEach(c => {
      const n = _miomValor(cfg, linha.no.contagem, c);
      total += n;
      const td = document.createElement('td');
      td.className = 'miom-cel';
      if (n) {
        td.classList.add('miom-tem');
        if (c.familia) td.classList.add(`miom-fam-${c.familia}`);
        if (c.rgb) td.style.background = `rgba(${c.rgb}, 0.28)`;
        td.textContent = n;
        const chave = linha.no.caminho + '|' + c.chave;
        if (st.sel === chave) td.classList.add('miom-sel');
        td.addEventListener('click', () => _miomAbrirCelula(cfg, linha, c, n, chave));
      } else {
        td.textContent = '·';
      }
      tr.appendChild(td);
    });

    if (cfg.comTotal) {
      const tdTotal = document.createElement('td');
      tdTotal.className = 'miom-cel miom-cel-total';
      tdTotal.textContent = total || '·';
      tr.appendChild(tdTotal);
    }
  });

  grade.innerHTML = '';
  grade.appendChild(tabela);

  const totalOps = Object.values(st.arvore.contagem).reduce((a, b) => a + b, 0);
  const nArquivos = _miomContarArquivos(st.arvore);
  document.getElementById(cfg.idStat).textContent =
    `${t('mapas.matriz.io.arquivos_linhas', [nArquivos, totalOps, cfg.unidade, linhas.length])}`;
}

// Abertura inicial: desce sozinha enquanto a pasta só tem UMA subpasta e nenhum
// arquivo, e para no primeiro ponto onde a árvore se ramifica — abrindo esse.
//
// Sem isto, um projeto cujo caminho começa em `Code/backend/modulos/...` abria
// com DUAS linhas na tela, as duas com o total do projeto inteiro: uma corrente
// de pasta única não carrega informação nenhuma, só indentação. É o mesmo
// comportamento de qualquer explorador de arquivos.
// Busca de arquivo nas matrizes de pastas: a grade só recebe uma lista de sugestões.
// Escolher um nome abre as pastas de cima e marca a linha dele (D8).
function _miomSugerir(cfg, prefixo, texto) {
  const caixa = document.getElementById(prefixo + '-sugestoes');
  if (!caixa) return;
  const termos = mdTermos(texto);
  if (!termos.length || !cfg.estado.arvore) { caixa.classList.add('hidden'); return; }
  const achados = [];
  const anda = no => {
    no.arquivos.forEach(a => { if (termos.some(tt => mdSemAcento(a.nome).includes(tt))) achados.push(a); });
    no.pastas.forEach(p => anda(p));
  };
  anda(cfg.estado.arvore);
  achados.sort((a, b) => a.caminho.localeCompare(b.caminho));
  const top = achados.slice(0, 12);
  if (!top.length) { caixa.classList.add('hidden'); return; }
  caixa.innerHTML = top.map(a => {
    const pasta = a.caminho.includes('/') ? a.caminho.slice(0, a.caminho.lastIndexOf('/')) : '';
    return `<button type="button" data-caminho="${escapeHtml(a.caminho)}">${escapeHtml(a.nome)}<small>${escapeHtml(pasta)}</small></button>`;
  }).join('');
  caixa.classList.remove('hidden');
}
// Escolhe um arquivo da lista: abre as pastas de cima, marca a linha e a rola para o centro.
function _miomEscolher(cfg, prefixo, caminho) {
  const st = cfg.estado;
  const partes = caminho.split('/');
  let acumulado = '';
  for (let i = 0; i < partes.length - 1; i++) {
    acumulado = acumulado ? acumulado + '/' + partes[i] : partes[i];
    st.abertas.add(acumulado);
  }
  st.linhaSel = caminho;
  const caixa = document.getElementById(prefixo + '-sugestoes');
  if (caixa) caixa.classList.add('hidden');
  const campo = document.getElementById(prefixo + '-busca');
  if (campo) campo.value = '';
  _miomDesenhar(cfg);
  document.querySelector('#' + cfg.idGrade + ' tr.miom-linha-sel')?.scrollIntoView({ block: 'center' });
}

function _miomAberturaInicial(cfg) {
  const st = cfg.estado;
  let no = st.arvore;
  while (no.pastas.size === 1 && no.arquivos.length === 0) {
    const unica = [...no.pastas.values()][0];
    st.abertas.add(unica.caminho);
    no = unica;
  }
  // Abre também o nó onde ela se ramificou, para as opções aparecerem.
  if (no !== st.arvore) st.abertas.add(no.caminho);
  no.pastas.forEach(p => st.abertas.add(p.caminho));
}

function _miomContarArquivos(no) {
  let n = no.arquivos.length;
  no.pastas.forEach(p => { n += _miomContarArquivos(p); });
  return n;
}

// As entradas de um nó (arquivo ou pasta) que caem numa coluna, cada uma com o
// arquivo de onde veio.
function _miomEntradasDe(cfg, no, coluna) {
  const alvo = cfg.tiposDaColuna(coluna);
  const entradas = [];
  (function juntar(n) {
    if (n.entries) {
      n.entries.forEach(e => {
        if (alvo.includes(e.type)) entradas.push({ arquivo: n.caminho, ...e });
      });
      return;
    }
    n.arquivos.forEach(juntar);
    n.pastas.forEach(juntar);
  })(no);
  return entradas;
}

// ── Painel: o que está por trás do número ─────────────────────────────────────
// Sem ele a célula é um número sem recurso: "19 deleções" não diz quais. É o
// mesmo papel do painel de detalhe da aba Operações de disco.
function _miomAbrirCelula(cfg, linha, coluna, quantidade, chave) {
  cfg.estado.sel = chave;
  _miomDesenhar(cfg);

  const entradas = _miomEntradasDe(cfg, linha.no, coluna);
  const { lista, aviso } = cfg.itens(entradas, coluna);

  const painel = document.getElementById(cfg.idPainel);
  const onde = linha.tipo === 'pasta' ? `${linha.no.caminho}/` : linha.no.caminho;
  document.getElementById(cfg.idCaminho).textContent =
    `${onde} — ${coluna.rotulo.toLowerCase()} ${quantidade}×`;

  const estiloCor = coluna.rgb ? ` style="background:rgba(${coluna.rgb},0.28)"` : '';
  const cabecalho = `<div class="miom-painel-cab">
      <span class="miom-painel-onde">${escapeHtml(onde)}</span>
      <span class="miom-painel-op${coluna.familia ? ` miom-fam-${coluna.familia}` : ''}"${estiloCor}>${coluna.ico} ${escapeHtml(coluna.rotulo)}</span>
    </div>`;

  const corpo = lista.map(it => `
    <div class="miom-op">
      <div class="miom-op-arq">${escapeHtml(it.arquivo || '')}${it.meta ? `<span class="ts-line-num">${escapeHtml(it.meta)}</span>` : ''}</div>
      <div class="miom-op-alvo">${it.ic ? `${it.ic} ` : ''}${escapeHtml(it.nome)}</div>
      ${(it.linhas || []).map(tt => `<div class="miom-op-call">${escapeHtml(tt)}</div>`).join('')}
    </div>`).join('');
  const resto = aviso ? `<div class="miom-op-corte">${escapeHtml(aviso)}</div>` : '';

  painel.innerHTML = cabecalho + corpo + resto;
}

function _miomResetPainel(cfg) {
  const painel = document.getElementById(cfg.idPainel);
  if (painel) painel.innerHTML = `<div class="mio-matriz-painel-vazio">${cfg.painelVazio}</div>`;
  const caminho = document.getElementById(cfg.idCaminho);
  if (caminho) caminho.textContent = '';
}

function _miomLegenda(cfg) {
  const el = document.getElementById(cfg.idLegenda);
  if (!el) return;
  el.innerHTML = cfg.legenda();
}

// ── Vista Agrupada por pasta ──────────────────────────────────────────────────
// Os arquivos viram linhas de `mapas-agrupada.js`: cada uma leva a contagem por
// tipo e as próprias entradas (o painel lista as entradas por trás do número).
function _miomLinhasDeArquivos(files) {
  return files.map(f => {
    const rel = (f.relative || '').replace(/\\/g, '/');
    const partes = rel.split('/').filter(Boolean);
    const nome = partes.pop();
    const contagem = {};
    const entradas = (f.entries || []).map(e => {
      contagem[e.type] = (contagem[e.type] || 0) + 1;
      return { arquivo: rel, ...e };
    });
    return { id: rel, nome, pasta: partes.join('/'), contagem, entradas };
  }).sort((a, b) => a.pasta.localeCompare(b.pasta) || a.nome.localeCompare(b.nome));
}

function _miomCfgAgrupada(cfg) {
  const arquivos = _miomLinhasDeArquivos(cfg.estado.files);
  const colunas = cfg.colunas();
  const porK = {};
  colunas.forEach(c => { porK[c.chave] = c; });
  const comoAgrupada = c => ({
    k: c.chave, nome: c.rotulo, ic: c.ico, familia: c.familia,
    rgb: c.rgb || MIOM_RGB_DA_FAMILIA[c.familia] || 'var(--cinza-rgb)',
  });
  return {
    chave: cfg.chave,
    marca: 'numero',
    substantivo: cfg.substantivo,
    queQuem: cfg.queQuem,
    queTem: cfg.queTem,
    dica: cfg.dica,
    comTotal: cfg.comTotal,
    cabecalho: cfg.cabecalhoAgrupada,
    painelDireita: true,
    colunas: () => colunas.map(comoAgrupada),
    linhas: modo => (modo === 'pasta' ? mapaAgruparPorPasta(arquivos) : arquivos),
    valor: (linha, coluna) => cfg.valor(linha.contagem, porK[coluna.k]),
    itens: (linha, coluna) => {
      const col = porK[coluna.k];
      const alvo = cfg.tiposDaColuna(col);
      return cfg.itens(linha.entradas.filter(e => alvo.includes(e.type)), col);
    },
  };
}

function _miomDesenharAgrupada(cfg) {
  const cont = document.getElementById(cfg.idAgrupada);
  if (!cont || !cfg.estado.files.length) return;
  mapaAgrupadaDesenhar(cont, _miomCfgAgrupada(cfg), cfg.estado.agr);
  const total = cfg.estado.files.reduce((s, f) => s + (f.entries || []).length, 0);
  document.getElementById(cfg.idStat).textContent =
    `${t('mapas.matriz.io.arquivos', [cfg.estado.files.length, total, cfg.unidade])}`;
}

// ── Cobertura por linguagem (Operações de disco) ──────────────────────────────
// O que é «certo» e o que fica «de fora» aparece na tela (D107): quantas
// operações cada linguagem tem, quantas com o caminho escrito direto, e quais
// linguagens o programa nem consegue ler.
function _miomCobertura(dados) {
  const btn = document.getElementById('mio-ajuda');
  if (!btn) return;
  const linhas = [];
  if (dados.fonte === 'na hora') linhas.push(t('mapas.matriz.io.calculado_agora_a_rotina_indice'));
  const cobertura = dados.cobertura || {};
  const linguagens = Object.keys(cobertura)
    .sort((a, b) => cobertura[b].operacoes - cobertura[a].operacoes || a.localeCompare(b));
  if (linguagens.length) {
    linhas.push(t('mapas.matriz.io.cobertura_por_linguagem'));
    linguagens.forEach(nome => {
      const c = cobertura[nome];
      linhas.push(c.tem_tabela
        ? `${t('mapas.matriz.io.operacoes_com_caminho_escrito_direto', [nome, c.operacoes, c.com_caminho_direto])}`
        : `${t('mapas.matriz.io.sem_tabela_de_chamadas_nao', [nome])}`);
    });
    linhas.push(t('mapas.matriz.io.so_contamos_o_que_esta'));
  }
  ajudaDefinir(btn, btn.dataset.ajudaBase || '', linhas.join('\n'));
}

// Chamado por `mapas.js` quando o toggle muda.
function _miomTrocarModo(cfg, modo) {
  cfg.estado.modo = modo;
  cfg.estado.sel = null;
  cfg.estado.agr.sel = null; cfg.estado.agr.col = null; cfg.estado.agr.row = null;
  _miomResetPainel(cfg);
  if (cfg.estado.arvore) _miomRedesenhar(cfg);
}

function _miomExpandirTudo(cfg, abrir) {
  const st = cfg.estado;
  st.abertas = new Set();
  if (abrir && st.arvore) {
    (function anda(no) {
      no.pastas.forEach(p => { st.abertas.add(p.caminho); anda(p); });
    })(st.arvore);
  }
  _miomDesenhar(cfg);
}
