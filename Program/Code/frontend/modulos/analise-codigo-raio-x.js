// ── Raio-x: abas e gráficos ─────────────────────────────────────────────

// `manterRolagem`: a tela foi refeita sem trocar de aba (ex.: abrir outra cadeia); a rolagem continua onde estava.
function renderizarRaioX(opcoes = {}) {
  document.querySelectorAll('#raiox-abas .doc-subtab-btn').forEach((botao) => {
    botao.classList.toggle('active', botao.dataset.aba === estado.aba);
  });
  if (estado.grafo) {
    estado.grafo.parar();
    estado.grafo = null;
  }
  const corpo = $('raiox-corpo');
  corpo.dataset.aba = estado.aba;  // a forma dos itens depende da aba (CSS da variação)
  const rolagem = corpo.scrollTop;
  corpo.innerHTML = '';
  const dados = estado.raioX;
  if (!dados) return corpo.append(aviso(t('analise.codigo.raio.x.escolha_um_arquivo_para_ver')));
  if (dados.erro) return corpo.append(aviso(dados.erro, 'aviso erro'));
  const desenhar = {
    resumo: desenharResumo,
    marcacoes: desenharReferencias,
    pipeline: desenharPipeline,
    indice: desenharIndice,
    disco: desenharOperacoesDeDisco,
    usos: desenharUsos,
    ligacoes: desenharLigacoes,
  }[estado.aba];
  desenhar(dados, corpo);
  if (opcoes.manterRolagem) corpo.scrollTop = rolagem;
}

function desenharResumo(dados, corpo) {
  const r = dados.resumo;
  // A síntese vem da documentação técnica que o programa já gera; não é escrita aqui.
  corpo.append(criar('div', 'raiox-titulo', t('analise.codigo.raio.x.sintese')));
  corpo.append(dados.sintese
    ? criar('div', 'sintese', dados.sintese)
    : aviso(t('analise.codigo.raio.x.sem_sintese_o_programa_ainda')));
  // Os números em tabela: uma linha por coisa, com o detalhe ao lado. Sem cor, para não brigar com a pizza.
  const tipos = Object.entries(r.tipos).map(([tipo, quantos]) => `${quantos} ${rotuloDoTipo(tipo)}`).join(' · ');
  const topicos = Object.keys(r.topicos || {}).length;
  const ficha = [
    [t('comum.linhas_min'), r.linhas, ''],
    [t('analise.codigo.raio.x.definicoes'), r.definicoes, tipos || t('comum.nenhuma_min')],
    [t('analise.codigo.raio.x.termos_do_glossario'), r.termos, topicos ? t(topicos === 1 ? 'analise.codigo.raio.x.1_topico' : 'analise.codigo.raio.x.n_topicos', [topicos]) : t('analise.codigo.raio.x.nenhum_topico')],
    [t('analise.codigo.raio.x.usos_por_nome'), r.usos_por_nome, t('analise.codigo.raio.x.nomes_criados_em_outros_arquivos')],
    [t('analise.codigo.raio.x.blocos_do_pipeline'), r.blocos, dados.pipeline.hub ? t('analise.codigo.raio.x.e_hub_do_pipeline') : ''],
    [t('comum.cadeias_min'), r.cadeias, t('analise.codigo.raio.x.passam_por_este_arquivo')],
  ];
  const bloco = criar('div', 'ficha');
  for (const [rotulo, valor, detalhe] of ficha) {
    const linha = criar('div', 'ficha-linha');
    const esquerda = criar('div', 'ficha-texto');
    esquerda.append(criar('span', 'ficha-rotulo', rotulo));
    if (detalhe) esquerda.append(criar('span', 'ficha-detalhe', detalhe));
    linha.append(esquerda, criar('span', 'ficha-valor', numero(valor)));
    bloco.append(linha);
  }
  corpo.append(bloco);
  // Quatro quadrantes, um por aba: a pizza e a lista de cada um, com as cores e os nomes da aba.
  // Rolando o Resumo, os quatro aparecem juntos.
  const quadrantes = criar('div', 'quadrantes');
  quadrantes.append(
    quadrante(t('comum.indice_do_codigo'), desenharRosca(contagemDoIndice(dados), { vazio: t('analise.codigo.raio.x.nada_definido_neste_arquivo') })),
    quadrante(t('comum.operacoes_de_disco'), desenharRosca(contagemDeOperacoes(dados), {
      corDe: (tipo) => corVar(OPERACOES_DE_DISCO[tipo].cor),
      rotuloDe: (tipo) => OPERACOES_DE_DISCO[tipo].rotulo,
      classe: 'borda-disco',
      vazio: t('analise.codigo.raio.x.este_arquivo_nao_mexe_no'),
    })),
    quadrante(t('analise.codigo.raio.x.referencias'), desenharRosca(contagemDeReferencias(), {
      corDe: (tipo) => corVar(COR_DA_MARCA[tipo]),
      rotuloDe: (tipo) => ROTULO_DA_MARCA[tipo],
      classe: 'borda-referencia',
      vazio: t('analise.codigo.raio.x.nenhuma_referencia_neste_arquivo'),
    })),
    quadrante(t('analise.codigo.raio.x.ligacoes_deste_arquivo'), desenharRosca(contagemDeLigacoes(dados), {
      corDe: (tipo) => corVar(COR_DA_LIGACAO[tipo]),
      rotuloDe: (tipo) => ROTULOS_DA_LIGACAO[tipo],
      classe: 'borda-ligacao',
      vazio: t('analise.codigo.raio.x.nenhuma_ligacao_deste_arquivo'),
    })),
  );
  corpo.append(quadrantes);
}

function quadrante(titulo, conteudo) {
  const bloco = criar('div', 'quadrante');
  bloco.append(criar('div', 'raiox-titulo', titulo), conteudo);
  return bloco;
}

// As contagens das três pizzas do Resumo. Cada uma segue a ordem e as cores da sua aba.
function contagemDoIndice(dados) {
  const contagem = {};
  const imports = importsDoArquivo(dados.arquivo).length;
  if (imports) contagem.import = imports;
  for (const definicao of dados.definicoes) {
    if (ORDEM_DOS_TIPOS.includes(definicao.tipo)) contagem[definicao.tipo] = (contagem[definicao.tipo] || 0) + 1;
  }
  return Object.fromEntries(ORDEM_DOS_TIPOS.filter((tipo) => contagem[tipo]).map((tipo) => [tipo, contagem[tipo]]));
}

function contagemDeOperacoes(dados) {
  const contagem = {};
  for (const operacao of dados.operacoes_disco || []) {
    if (OPERACOES_DE_DISCO[operacao.tipo]) contagem[operacao.tipo] = (contagem[operacao.tipo] || 0) + 1;
  }
  return Object.fromEntries(Object.keys(OPERACOES_DE_DISCO).filter((tipo) => contagem[tipo]).map((tipo) => [tipo, contagem[tipo]]));
}

function contagemDeReferencias() {
  const listas = listasDeMarcas();
  const contagem = {};
  if (listas.termo.length) contagem.termo = listas.termo.length;
  if (listas.uso.length) contagem.uso = listas.uso.length;
  return contagem;
}

// Ligações do arquivo: usa, usado por, ou os dois. Cada ligação entra numa só fatia.
const ROTULOS_DA_LIGACAO = { usa: 'usa', usado_por: t('analise.codigo.raio.x.usado_por'), ambos: t('analise.codigo.raio.x.usa_e_e_usado') };

function contagemDeLigacoes(dados) {
  const contagem = {};
  for (const ligacao of dados.ligacoes) {
    const tipo = ligacao.usa && ligacao.usado_por ? 'ambos' : ligacao.usa ? 'usa' : 'usado_por';
    contagem[tipo] = (contagem[tipo] || 0) + 1;
  }
  return Object.fromEntries(Object.keys(ROTULOS_DA_LIGACAO).filter((tipo) => contagem[tipo]).map((tipo) => [tipo, contagem[tipo]]));
}

// Pizza com a lista ao lado. `corDe` e `rotuloDe` dizem a cor e o nome de cada fatia; `classe` marca os chips (disco tem borda preta).
function desenharRosca(tipos, { corDe = corDoTipo, rotuloDe = rotuloDoTipo, classe = '', vazio = t('analise.codigo.raio.x.nada_neste_arquivo') } = {}) {
  const bloco = criar('div', 'rosca-bloco');
  const entradas = Object.entries(tipos);
  if (!entradas.length) {
    bloco.append(aviso(vazio));
    return bloco;
  }
  const total = entradas.reduce((soma, [, quantos]) => soma + quantos, 0);
  const svg = d3.create('svg').attr('width', 150).attr('height', 150).attr('viewBox', '0 0 150 150');
  const grupo = svg.append('g').attr('transform', 'translate(75,75)');
  const arco = d3.arc().innerRadius(40).outerRadius(70);
  const fatias = d3.pie().value((d) => d[1]).sort(null)(entradas);
  grupo.selectAll('path')
    .data(fatias)
    .join('path')
    .attr('d', arco)
    .style('fill', (d) => corDe(d.data[0]))
    .style('stroke', 'var(--surface-dark)')
    .style('stroke-width', 2)
    .append('title')
    .text((d) => `${rotuloDe(d.data[0])}: ${d.data[1]}`);
  grupo.append('text')
    .attr('text-anchor', 'middle')
    .attr('dy', '0.35em')
    .style('fill', 'var(--text)')
    .style('font-size', '22px')
    .style('font-weight', '700')
    .text(total);
  const legenda = criar('div', 'legenda');
  for (const [tipo, quantos] of entradas) {
    const chip = criar('span', `raiox-chip ${classe}`.trim(), `${rotuloDe(tipo)} · ${quantos}`);
    chip.style.setProperty('--cor', corDe(tipo));
    legenda.append(chip);
  }
  bloco.append(svg.node(), legenda);
  return bloco;
}

// Pipeline: os blocos do arquivo e as cadeias que passam por ele. A cadeia escolhida abre, embaixo, o fluxo
// do caminho até o arquivo, em tela cheia da coluna, com os passos e a dica de cada um.
