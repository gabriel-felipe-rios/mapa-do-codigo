// ── Árvore de pastas ────────────────────────────────────────────────────

function montarArvore(itens) {
  const raiz = { caminho: '', pastas: new Map(), arquivos: [] };
  for (const item of itens) {
    const partes = item.caminho.split('/');
    let no = raiz;
    let caminho = '';
    for (const pasta of partes.slice(0, -1)) {
      caminho = caminho ? `${caminho}/${pasta}` : pasta;
      if (!no.pastas.has(pasta)) no.pastas.set(pasta, { nome: pasta, caminho, pastas: new Map(), arquivos: [] });
      no = no.pastas.get(pasta);
    }
    no.arquivos.push({ nome: partes[partes.length - 1], caminho: item.caminho, linhas: item.linhas });
  }
  return raiz;
}

function pastasAteNivel(no, nivel, limite, acumulador) {
  for (const pasta of no.pastas.values()) {
    if (nivel < limite) acumulador.add(pasta.caminho);
    pastasAteNivel(pasta, nivel + 1, limite, acumulador);
  }
  return acumulador;
}

function ordenarPorNome(itens) {
  return [...itens].sort((a, b) => a.nome.localeCompare(b.nome, LINGUA_DA_TELA, { sensitivity: 'base' }));
}

function renderizarArvore() {
  const lista = $('arvore');
  const rolagem = lista.scrollTop;
  lista.innerHTML = '';
  if (estado.raiz) desenharNo(estado.raiz, 0, lista);
  lista.scrollTop = rolagem;
}

function desenharNo(no, nivel, destino) {
  for (const pasta of ordenarPorNome([...no.pastas.values()])) {
    const aberta = estado.abertas.has(pasta.caminho);
    destino.append(linhaPasta(pasta, nivel, aberta));
    if (aberta) desenharNo(pasta, nivel + 1, destino);
  }
  for (const arquivo of ordenarPorNome(no.arquivos)) {
    destino.append(linhaArquivo(arquivo, nivel, arquivo.nome));
  }
}

function linhaPasta(pasta, nivel, aberta) {
  const linha = criar('div', 'arvp-linha arvp-linha-pasta');
  linha.style.paddingLeft = `${6 + nivel * 14}px`;
  linha.title = pasta.caminho;
  const olho = criar('button', 'arvp-olho');
  olho.type = 'button';
  olho.title = t('analise.codigo.arvore.mostrar_o_conteudo_desta_pasta');
  olho.innerHTML = OLHO_SVG;
  olho.onclick = (evento) => {
    evento.stopPropagation();
    abrirPasta(pasta.caminho);
  };
  linha.append(
    criar('span', 'arvp-seta', aberta ? '▾' : '▸'),
    iconeSvg(svgDaPasta(pasta.nome)),
    criar('span', 'arvp-nome', pasta.nome),
    olho,
  );
  linha.onclick = () => {
    if (estado.abertas.has(pasta.caminho)) estado.abertas.delete(pasta.caminho);
    else estado.abertas.add(pasta.caminho);
    renderizarArvore();
  };
  return linha;
}

function linhaArquivo(arquivo, nivel, rotulo) {
  const linha = criar('div', 'arvp-linha arvp-linha-arquivo');
  linha.style.paddingLeft = `${6 + nivel * 14 + 14}px`;  // +14: alinha com o nome da pasta, que tem seta
  linha.dataset.caminho = arquivo.caminho;
  linha.title = arquivo.caminho;
  if (arquivo.caminho === estado.arquivo) linha.classList.add('arvp-ativo');
  linha.append(iconeSvg(svgDoArquivo(arquivo.nome)), criar('span', 'arvp-nome', rotulo));
  linha.onclick = () => abrirArquivo(arquivo.caminho);
  return linha;
}

function svgDaPasta(nome) {
  const icones = estado.projeto.icones;
  return icones.pastas[nome.toLowerCase()] || icones.pasta_padrao;
}

function svgDoArquivo(nome) {
  const icones = estado.projeto.icones;
  return icones.arquivos[extensaoDe(nome)] || icones.arquivo_padrao;
}

function destacarArquivoNaArvore() {
  document.querySelectorAll('#arvore .arvp-linha-arquivo').forEach((linha) => {
    linha.classList.toggle('arvp-ativo', linha.dataset.caminho === estado.arquivo);
  });
}

// ── Busca ───────────────────────────────────────────────────────────────

// As três buscas (Por nome, Por conteúdo e Semântico) mostram o resultado no painel da direita,
// igual em todas as abas com busca. A árvore não muda. Clicar leva ao item; Esc fecha o painel.
// Limite de resultados do backend (`LIMITE_RESULTADOS` em consulta_codigo_arquivo.py).
const LIMITE_DA_BUSCA_DE_CONTEUDO = 300;

function executarBusca() {
  if (!estado.projeto) return;
  const termo = $('campo-busca').value;
  if (estado.modo === 'nome') filtrarPorNome(termo);
  else if (estado.modo === 'conteudo') buscarConteudo(termo);
  else if (estado.modo === 'semantica') buscarSemantica(termo);
}

function filtrarPorNome(termo) {
  const procurado = termo.trim().toLowerCase();
  estado.buscaAtual += 1;
  if (!procurado) return fecharBuscaNoCodigo();
  const achados = itensDaArvore().filter((item) => item.caminho.toLowerCase().includes(procurado));
  mostrarBuscaNoCodigo(achados, { vazio: t('comum.nenhum_arquivo_ou_pasta_com') });
}

// Pastas (de qualquer nível) e arquivos do projeto, como itens de busca.
function itensDaArvore() {
  const pastas = new Set();
  for (const item of estado.projeto.arvore) {
    const partes = item.caminho.split('/');
    for (let i = 1; i < partes.length; i += 1) pastas.add(partes.slice(0, i).join('/'));
  }
  const itensDePastas = [...pastas].sort().map((caminho) => ({ nome: nomeBase(caminho), caminho, ehPasta: true }));
  const itensDeArquivos = estado.projeto.arvore.map((item) => ({ nome: nomeBase(item.caminho), caminho: item.caminho, ehPasta: false }));
  return [...itensDePastas, ...itensDeArquivos];
}

async function buscarConteudo(termo) {
  const procurado = termo.trim();
  const numero = ++estado.buscaAtual;
  if (!procurado) return fecharBuscaNoCodigo();
  mostrarBuscaNoCodigo([], { vazio: t('analise.codigo.arvore.procurando') });
  const resposta = await chamar('get_codigo_buscar', procurado);
  if (numero !== estado.buscaAtual) return;  // a busca mudou enquanto procurava
  if (!resposta.ok) return mostrarBuscaNoCodigo([], { vazio: resposta.erro });
  const achados = resposta.dados.map((achado) => ({
    nome: nomeBase(achado.caminho), caminho: achado.caminho, linha: achado.linha, trecho: achado.trecho, ehPasta: false,
  }));
  const avisoDoLimite = achados.length >= LIMITE_DA_BUSCA_DE_CONTEUDO
    ? `${t('analise.codigo.arvore.mostrando_os_primeiros_resultados_re', [achados.length])}`
    : '';
  mostrarBuscaNoCodigo(achados, { vazio: t('analise.codigo.arvore.nada_encontrado'), aviso: avisoDoLimite });
}

// O Semântico usa o índice de embeddings da Documentação técnica e do Resumo de pastas (mesmo critério).
async function buscarSemantica(termo) {
  const procurado = termo.trim();
  const numero = ++estado.buscaAtual;
  if (!procurado) return fecharBuscaNoCodigo();
  mostrarBuscaNoCodigo([], { vazio: t('analise.codigo.arvore.buscando') });
  const resposta = await chamar('get_codigo_semantico', procurado);
  if (numero !== estado.buscaAtual) return;
  if (!resposta.ok) return mostrarBuscaNoCodigo([], { vazio: resposta.erro });
  if (resposta.dados.mensagem) return mostrarBuscaNoCodigo([], { vazio: resposta.dados.mensagem });
  const achados = resposta.dados.itens.map((achado) => ({
    nome: nomeBase(achado.caminho), caminho: achado.caminho, ehPasta: achado.ehPasta,
    trecho: achado.trecho, detalhe: `${t('analise.codigo.arvore.de_semelhanca', [achado.score])}`,
  }));
  mostrarBuscaNoCodigo(achados, { vazio: t('analise.codigo.arvore.nada_parecido_com_isso_no') });
}

// Mostra a lista de resultados no meio, no lugar do código, como na Documentação técnica.
// O raio-x da direita não muda, e a árvore também não.
function mostrarBuscaNoCodigo(itens, { vazio, aviso = '' }) {
  document.querySelector('.painel-codigo > .doc-viewer-toolbar')?.classList.add('hidden');
  document.querySelector('.painel-codigo > .codigo-area')?.classList.add('hidden');
  $('busca-resultados').classList.remove('hidden');
  mostrarResultadosDaBusca($('busca-resultados'), itens, {
    vazio, aviso, aoAbrir: abrirItemDaBusca, aoFechar: fecharBuscaNoCodigo,
  });
}

// Volta o código ao lugar, com o arquivo que estava aberto e selecionado na árvore.
function fecharBuscaNoCodigo() {
  esquecerResultadosDaBusca();
  $('busca-resultados').classList.add('hidden');
  $('busca-resultados').innerHTML = '';
  document.querySelector('.painel-codigo > .doc-viewer-toolbar')?.classList.remove('hidden');
  document.querySelector('.painel-codigo > .codigo-area')?.classList.remove('hidden');
  destacarArquivoNaArvore();
}

// Clique num resultado: fecha o painel, expande as pastas até o item e abre o arquivo ou mostra a pasta.
function abrirItemDaBusca(item) {
  fecharBuscaNoCodigo();
  expandirAte(item.caminho);
  if (item.ehPasta) abrirPasta(item.caminho);
  else abrirArquivo(item.caminho, item.linha || 0);
}


function expandirAte(caminho) {
  const partes = caminho.split('/');
  for (let i = 1; i <= partes.length; i += 1) estado.abertas.add(partes.slice(0, i).join('/'));
  renderizarArvore();
}

