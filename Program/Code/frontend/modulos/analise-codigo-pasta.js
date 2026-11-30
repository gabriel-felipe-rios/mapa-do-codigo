// ── Pasta: o que há dentro, sem abrir os arquivos ───────────────────────

// Clicar numa pasta mostra o que ela contém, no lugar do código. Clicar num arquivo volta ao código.
async function abrirPasta(caminho) {
  estado.pastaAtual = caminho;
  estado.arquivo = null;
  destacarArquivoNaArvore();
  const resposta = await chamar('get_codigo_pasta', caminho);
  if (estado.pastaAtual !== caminho) return;  // outra pasta ou um arquivo foi escolhido enquanto esta carregava
  renderizarPasta(resposta.ok ? resposta.dados : null, resposta.ok ? '' : resposta.erro);
}

function mostrarCodigo() {
  $('pasta-visor').hidden = true;
  $('codigo').hidden = false;
  $('minimapa').hidden = false;
  $('toggle-marcas').hidden = false;
  document.querySelector('.marca-nav').hidden = false;
}

function mostrarPasta() {
  $('codigo').hidden = true;
  $('minimapa').hidden = true;
  $('pasta-visor').hidden = false;
  $('toggle-marcas').hidden = true;
  document.querySelector('.marca-nav').hidden = true;
  $('btn-copiar-caminho').hidden = true;
  $('btn-copiar-codigo').hidden = true;
}

// Gráficos dos arquivos diretos da pasta: a proporção por extensão (arquivos e linhas) e as linhas de cada arquivo.
// Aparecem sempre, mesmo sem arquivo: aí cada um diz que não há nada, no lugar do desenho.
function graficosDaPasta(arquivos, subpastas) {
  const extensoes = [...new Set(arquivos.map((arquivo) => extensaoDe(arquivo.nome)))].sort();
  const cores = Object.fromEntries(extensoes.map((extensao, i) => [extensao, corVar(PALETA[i % PALETA.length])]));
  const quantosPorExtensao = {};
  for (const arquivo of arquivos) {
    const extensao = extensaoDe(arquivo.nome);
    quantosPorExtensao[extensao] = (quantosPorExtensao[extensao] || 0) + 1;
  }
  const corDaSubpasta = Object.fromEntries(subpastas.map((sub, i) => [sub.caminho, corVar(PALETA[i % PALETA.length])]));
  const linhasPorSubpasta = Object.fromEntries(subpastas.map((sub) => [sub.caminho, sub.linhas]));
  const bloco = criar('div', 'quadrantes pasta-graficos');
  bloco.append(
    quadrante(t('analise.codigo.pasta.arquivos_por_extensao'), desenharRosca(quantosPorExtensao, {
      corDe: (extensao) => cores[extensao],
      rotuloDe: rotuloDaExtensao,
      vazio: t('analise.codigo.pasta.nenhum_arquivo_direto_nesta_pasta'),
    })),
    quadrante(t('analise.codigo.pasta.linhas_por_subpasta'), desenharRosca(linhasPorSubpasta, {
      corDe: (caminho) => corDaSubpasta[caminho],
      rotuloDe: (caminho) => subpastas.find((sub) => sub.caminho === caminho).nome,
      vazio: t('analise.codigo.pasta.nenhuma_subpasta_nesta_pasta'),
    })),
    quadranteRetratil(t('analise.codigo.pasta.linhas_por_arquivo'), barrasPorValor(arquivos.map((arquivo) => ({
      rotulo: arquivo.nome, valor: arquivo.linhas, cor: cores[extensaoDe(arquivo.nome)], icone: svgDoArquivo(arquivo.nome),
    })), t('analise.codigo.pasta.nenhum_arquivo_direto_nesta_pasta'))),
  );
  return bloco;
}

// Rótulo da extensão para a legenda: «.py», ou «sem extensão» quando o arquivo não tem. (extensaoDe, na linha 109, é a do programa.)
function rotuloDaExtensao(extensao) {
  return extensao ? `.${extensao}` : t('analise.codigo.pasta.sem_extensao');
}

// Quadrante que começa fechado: o título é o botão que abre e fecha o conteúdo.
function quadranteRetratil(titulo, conteudo) {
  const bloco = criar('details', 'quadrante quadrante-retratil');
  bloco.append(criar('summary', 'raiox-titulo', titulo), conteudo);
  return bloco;
}

// Barras horizontais, da maior para a menor. Sem itens, a frase no lugar.
function barrasPorValor(itens, vazio) {
  if (!itens.length) return aviso(vazio);
  const ordenados = [...itens].sort((a, b) => b.valor - a.valor);
  const maior = Math.max(1, ordenados[0].valor);
  const bloco = criar('div', 'barras-pasta');
  for (const item of ordenados) {
    const linha = criar('div', 'barra-linha');
    linha.title = item.rotulo;
    linha.append(
      item.icone ? iconeSvg(item.icone) : criar('span', 'arvp-icone'),
      criar('span', 'barra-nome', item.rotulo),
      barraMini(item.valor / maior, item.cor),
      criar('span', 'barra-valor', numero(item.valor)),
    );
    bloco.append(linha);
  }
  return bloco;
}

function renderizarPasta(dados, erro = '') {
  mostrarPasta();
  $('visor-nome').textContent = estado.pastaAtual;
  const visor = $('pasta-visor');
  visor.innerHTML = '';
  if (erro || !dados) {
    visor.append(aviso(erro || t('analise.codigo.pasta.nao_foi_possivel_ler_esta'), 'aviso erro'));
    return;
  }
  visor.append(criar('h2', 'pasta-titulo', dados.nome || t('comum.projeto')), criar('div', 'pasta-caminho', dados.caminho));
  visor.append(dados.papel
    ? criar('p', 'pasta-papel', dados.papel)
    : aviso(t('analise.codigo.pasta.esta_pasta_ainda_nao_tem')));

  // Logo depois da síntese, os gráficos dos arquivos desta pasta, sempre (D53). Depois, os números e a lista.
  visor.append(graficosDaPasta(dados.arquivos, dados.subpastas));

  // Seis números: os da própria pasta (linha de cima) e os de tudo o que está dentro dela, até o fim (linha de baixo).
  const linhasNestaPasta = dados.arquivos.reduce((soma, arquivo) => soma + arquivo.linhas, 0);
  const kpis = criar('div', 'kpi-grade');
  const itens = [
    [t('analise.codigo.pasta.arquivos_nesta_pasta'), dados.arquivos.length, 'blue'],
    [t('analise.codigo.pasta.linhas_nesta_pasta'), linhasNestaPasta, 'green'],
    [t('analise.codigo.pasta.subpastas_nesta_pasta'), dados.subpastas.length, 'amber'],
    [t('analise.codigo.pasta.arquivos_no_total'), dados.total_arquivos, 'blue'],
    [t('analise.codigo.pasta.linhas_no_total'), dados.total_linhas, 'green'],
    [t('analise.codigo.pasta.subpastas_no_total'), dados.subpastas_totais, 'amber'],
  ];
  for (const [rotulo, valor, cor] of itens) {
    const kpi = criar('div', 'kpi');
    kpi.style.setProperty('--cor', corVar(cor));
    kpi.append(criar('span', 'kpi-num', numero(valor)), criar('span', 'kpi-rotulo', rotulo));
    kpis.append(kpi);
  }
  visor.append(kpis);

  if (dados.subpastas.length) {
    visor.append(criar('div', 'raiox-titulo', `${t('analise.codigo.pasta.subpastas_diretas', [numero(dados.subpastas.length)])}`));
    for (const sub of dados.subpastas) {
      const item = criar('div', 'raiox-item clicavel');
      item.style.setProperty('--cor', corVar('amber'));
      item.append(
        criar('div', 'raiox-item-nome', sub.nome),
        criar('div', 'raiox-item-info', `${t('analise.codigo.pasta.arquivos_linhas_no_total', [numero(sub.arquivos), numero(sub.linhas)])}`),
      );
      item.onclick = () => {
        expandirAte(sub.caminho);
        abrirPasta(sub.caminho);
      };
      visor.append(item);
    }
  }

  visor.append(criar('div', 'raiox-titulo', `${t('analise.codigo.pasta.arquivos', [dados.arquivos.length])}`));
  if (!dados.arquivos.length) visor.append(aviso(t('analise.codigo.pasta.nenhum_arquivo_direto_nesta_pasta')));
  for (const arquivo of dados.arquivos) {
    // Ícone da extensão, nome, linhas e síntese. Sem faixa de cor: o ícone já diz o tipo.
    const item = criar('div', 'raiox-item clicavel raiox-arquivo');
    const cabeca = criar('div', 'raiox-arquivo-cabeca');
    cabeca.append(
      iconeSvg(svgDoArquivo(arquivo.nome)),
      criar('span', 'raiox-item-nome', arquivo.nome),
      criar('span', 'raiox-item-info', t('comum.n_linhas', [numero(arquivo.linhas)])),
    );
    item.append(cabeca);
    if (arquivo.sintese) item.append(criar('div', 'raiox-frase', arquivo.sintese));
    item.onclick = () => abrirArquivo(arquivo.caminho);
    visor.append(item);
  }
}

// Abre na árvore a pasta e as que estão acima dela.
