// ── Visor: código com marcações ─────────────────────────────────────────

async function abrirArquivo(caminho, linhaDestaque = 0) {
  estado.pastaAtual = null;
  mostrarCodigo();
  estado.arquivo = caminho;
  estado.linhaDestaque = linhaDestaque;
  estado.fluxoCadeia = null;
  destacarArquivoNaArvore();
  $('visor-nome').textContent = caminho;
  $('btn-copiar-caminho').hidden = false;
  $('btn-copiar-codigo').hidden = false;
  const [codigo, raio] = await Promise.all([
    chamar('get_codigo_arquivo', caminho),
    chamar('get_codigo_raio_x', caminho),
  ]);
  if (estado.arquivo !== caminho) return;  // outro arquivo foi escolhido enquanto este carregava
  estado.raioX = raio.ok ? raio.dados : { erro: raio.erro };
  if (!codigo.ok) {
    estado.texto = '';
    estado.tipos = [];
    estado.marcasPorLinha = null;
    renderizarCodigo(0, codigo.erro);
  } else {
    estado.texto = codigo.dados.texto;
    estado.tipos = tokensDoTexto(estado.texto, linguagemDe(caminho));
    estado.marcasPorLinha = raio.ok ? calcularMarcas(raio.dados, estado.texto) : null;
    renderizarCodigo(linhaDestaque);
  }
  desenharMinimapa();
  atualizarContagemMarcas();
  renderizarRaioX();
}

function limparVisor() {
  estado.pastaAtual = null;
  mostrarCodigo();
  $('visor-nome').textContent = t('analise.codigo.visor.escolha_um_arquivo_na_arvore');
  $('btn-copiar-caminho').hidden = true;
  $('btn-copiar-codigo').hidden = true;
  $('codigo').innerHTML = '';
  estado.texto = '';
  estado.tipos = [];
  desenharMinimapa();
  atualizarContagemMarcas();
  estado.raioX = null;
  renderizarRaioX();
}

// Um nome como palavra inteira (sem diferenciar maiúscula). Nome com acento ou número junto não conta como palavra.
function reDoNome(nome) {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escaparRegex(nome)}(?![\\p{L}\\p{N}_])`, 'giu');
}

// As marcações: cada uma é um trecho da linha, com a cor e a dica. Nenhuma muda o texto.
function calcularMarcas(raio, texto) {
  const linhas = texto.split(/\r?\n/);
  const porLinha = new Map();
  const entrada = (numero) => {
    if (!porLinha.has(numero)) porLinha.set(numero, { marcas: [], tipoDefinicao: null, nomeDefinicao: null });
    return porLinha.get(numero);
  };
  const ocorrencias = (re, linha) => {
    const achados = [];
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(linha)) !== null) achados.push({ inicio: m.index, fim: m.index + m[0].length });
    return achados;
  };

  // Termos do glossário, onde o arquivo aparece
  for (const termo of raio.termos) {
    const re = reDoNome(termo.termo);
    const dica = `${t('analise.codigo.visor.termo_do_glossario', [termo.termo])}` + (termo.topico ? ` (${termo.topico})` : '')
      + (termo.definicao ? `\n${termo.definicao}` : '');
    linhas.forEach((linha, indice) => {
      for (const o of ocorrencias(re, linha)) {
        entrada(indice + 1).marcas.push({ ...o, classe: 'mk-termo', cor: corVar(COR_DA_MARCA.termo), dica, nome: termo.termo, topico: termo.topico || '', definicaoTermo: termo.definicao || '' });
      }
    });
  }

  // Imports: a linha do import leva o ponto da margem, como as definições (a cor é a do tipo import)
  for (const imp of importsDoArquivo(raio.arquivo)) entrada(imp.linha).importacao = true;

  // Definições do arquivo: o nome na linha em que ele é definido
  for (const definicao of raio.definicoes) {
    if (!definicao.nome) continue;
    const info = entrada(definicao.linha);
    info.tipoDefinicao = definicao.tipo;
    info.nomeDefinicao = definicao.nome;
    const linha = linhas[definicao.linha - 1] || '';
    const achados = ocorrencias(reDoNome(definicao.nome), linha);
    if (achados.length) {
      info.marcas.push({
        ...achados[0],
        classe: 'mk-def',
        cor: corDoTipo(definicao.tipo),
        dica: `${t('analise.codigo.visor.definicao_linha', [rotuloDoTipo(definicao.tipo), definicao.nome, definicao.linha])}`,
        nome: definicao.nome,
        topico: '',
      });
    }
  }

  // Usos por nome: um nome que este arquivo usa e foi definido em outro
  for (const uso of raio.usos_linha) {
    const linha = linhas[uso.linha - 1];
    if (linha === undefined) continue;
    const onde = uso.definido_em.map((d) => `${nomeBase(d.arquivo)}:${d.linha}`).join(', ');
    for (const o of ocorrencias(reDoNome(uso.nome), linha)) {
      entrada(uso.linha).marcas.push({ ...o, classe: 'mk-uso', cor: corVar(COR_DA_MARCA.uso), dica: `${t('analise.codigo.visor.usa_definido_em', [uso.nome, onde])}`, nome: uso.nome, topico: '', definidoEm: uso.definido_em });
    }
  }

  // Operações de disco: a chamada (open, os.makedirs…) leva a cor da operação, com borda preta no CSS (.mk-disco)
  for (const operacao of raio.operacoes_disco || []) {
    const config = OPERACOES_DE_DISCO[operacao.tipo];
    const inicio = config && operacao.chamada ? (linhas[operacao.linha - 1] || '').indexOf(operacao.chamada) : -1;
    if (inicio < 0) continue;
    entrada(operacao.linha).marcas.push({
      inicio, fim: inicio + operacao.chamada.length, classe: 'mk-disco', cor: corVar(config.cor),
      dica: `${t('analise.codigo.visor.linha', [config.rotulo, operacao.chamada, operacao.linha])}`, nome: operacao.chamada, topico: '',
    });
  }

  // Trechos que se sobrepõem: fica o primeiro, para o texto não ser marcado duas vezes
  for (const info of porLinha.values()) {
    info.marcas.sort((a, b) => a.inicio - b.inicio || b.fim - a.fim);
    const limpas = [];
    let ultimoFim = 0;
    for (const marca of info.marcas) {
      if (marca.inicio >= ultimoFim) {
        limpas.push(marca);
        ultimoFim = marca.fim;
      }
    }
    info.marcas = limpas;
  }
  return porLinha;
}

// Cada arquivo inteiro passa pelo Prism uma vez; o resultado é um tipo por caractere.
// Assim um comentário ou string que abre numa linha e fecha em outra continua colorido.
const EXTENSOES_PRISM = {
  py: 'python', pyw: 'python', js: 'javascript', mjs: 'javascript', jsx: 'jsx',
  ts: 'typescript', tsx: 'tsx', css: 'css', html: 'markup', htm: 'markup',
  xml: 'markup', svg: 'markup', json: 'json', sh: 'bash', md: 'markdown',
  yml: 'yaml', yaml: 'yaml', sql: 'sql', java: 'java', c: 'c', cpp: 'cpp',
  cs: 'csharp', php: 'php', rb: 'ruby', go: 'go', rs: 'rust',
};

function linguagemDe(caminho) {
  return EXTENSOES_PRISM[extensaoDe(caminho)] || null;
}

function tokensDoTexto(texto, linguagem) {
  const tipos = new Array(texto.length).fill('');
  const gramatica = window.Prism && linguagem ? Prism.languages[linguagem] : null;
  if (!gramatica) return tipos;
  let posicao = 0;
  const percorrer = (itens, tipo) => {
    for (const item of itens) {
      if (typeof item === 'string') {
        for (let i = posicao; i < posicao + item.length; i++) tipos[i] = tipo;
        posicao += item.length;
      } else {
        percorrer(Array.isArray(item.content) ? item.content : [item.content], item.type);
      }
    }
  };
  percorrer(Prism.tokenize(texto, gramatica), '');
  return tipos;
}

// Pinta um trecho de texto sem marcação, um pedaço por tipo de sintaxe.
function escreverComCores(elemento, texto, tipos, inicio) {
  let i = 0;
  while (i < texto.length) {
    const tipo = tipos[inicio + i];
    let j = i + 1;
    while (j < texto.length && tipos[inicio + j] === tipo) j++;
    const pedaco = texto.slice(i, j);
    if (tipo) elemento.append(criar('span', `tk tk-${tipo}`, pedaco));
    else elemento.append(pedaco);
    i = j;
  }
}

// `numero` é a linha do código: o menu do botão direito precisa dela e da marca.
function escreverTrecho(elemento, texto, marcas, tipos, inicio, numero) {
  let posicao = 0;
  for (const marca of marcas) {
    if (marca.inicio > posicao) escreverComCores(elemento, texto.slice(posicao, marca.inicio), tipos, inicio + posicao);
    const span = criar('span', marca.classe);
    span.style.setProperty('--cor', marca.cor);
    span.dataset.dica = marca.dica;
    span._marca = marca;
    span._linha = numero;
    escreverComCores(span, texto.slice(marca.inicio, marca.fim), tipos, inicio + marca.inicio);
    elemento.append(span);
    posicao = marca.fim;
  }
  if (posicao < texto.length) escreverComCores(elemento, texto.slice(posicao), tipos, inicio + posicao);
}

function renderizarCodigo(destaque = 0, erro = '') {
  const corpo = $('codigo');
  corpo.innerHTML = '';
  if (erro) {
    corpo.append(aviso(erro, 'aviso erro'));
    return;
  }
  const porLinha = estado.marcas ? estado.marcasPorLinha : null;
  const linhas = estado.texto.split(/\r?\n/);
  const separadores = estado.texto.match(/\r?\n/g) || [];
  const fragmento = document.createDocumentFragment();
  let inicio = 0;  // posição, no texto inteiro, do começo desta linha
  linhas.forEach((texto, indice) => {
    const numero = indice + 1;
    const info = porLinha ? porLinha.get(numero) : null;
    const linha = criar('div', numero === destaque ? 'cod-linha destaque' : 'cod-linha');
    linha.dataset.numero = String(numero);
    const marca = criar('span', 'cod-marca');
    if (info && info.tipoDefinicao) {
      marca.classList.add('on');
      marca.style.setProperty('--cor', corDoTipo(info.tipoDefinicao));
    } else if (info && info.importacao) {
      marca.classList.add('on');
      marca.style.setProperty('--cor', corDoTipo('import'));
    }
    const trecho = criar('span', 'cod-texto');
    escreverTrecho(trecho, texto, info ? info.marcas : [], estado.tipos, inicio, numero);
    linha.append(criar('span', 'cod-num', String(numero)), marca, trecho);
    fragmento.append(linha);
    inicio += texto.length + (separadores[indice] || '').length;
  });
  corpo.append(fragmento);
  irParaLinha(destaque, false);
}

function irParaLinha(numero, destacar = true) {
  const corpo = $('codigo');
  const linha = corpo.querySelector(`.cod-linha[data-numero="${numero}"]`);
  corpo.querySelectorAll('.cod-linha.destaque').forEach((antiga) => antiga.classList.remove('destaque'));
  if (!linha) {
    corpo.scrollTop = 0;
  } else {
    if (destacar) {
      linha.classList.add('destaque');
      estado.linhaDestaque = numero;
    }
    corpo.scrollTop = linha.offsetTop - corpo.clientHeight / 2;
  }
  atualizarJanelaDoMapa();
  atualizarContagemMarcas();
  sincronizarListaDeMarcas();
}

// A janela de visão no minimapa tem a mesma proporção do código; o minimapa rola junto para mantê-la no meio.
function atualizarJanelaDoMapa() {
  const corpo = $('codigo');
  const caixa = $('minimapa');
  const total = corpo.scrollHeight || 1;
  const posicao = corpo.scrollTop / total;
  const tamanho = corpo.clientHeight / total;
  const janela = $('minimapa-janela');
  janela.style.top = `${posicao * 100}%`;
  janela.style.height = `${tamanho * 100}%`;
  caixa.scrollTop = (posicao + tamanho / 2) * $('minimapa-conteudo').offsetHeight - caixa.clientHeight / 2;
}

// Um clique em qualquer canto tira o destaque da linha. As setas e a lista de marcações são exceção.
function limparDestaque() {
  if (!estado.linhaDestaque) return;
  estado.linhaDestaque = 0;
  $('codigo').querySelectorAll('.cod-linha.destaque').forEach((linha) => linha.classList.remove('destaque'));
  atualizarContagemMarcas();
  sincronizarListaDeMarcas();
}

// O contador das setas: "3 de 12". Fora de uma marcação, mostra quantas já passaram.
function atualizarContagemMarcas() {
  const linhas = marcasOrdenadas();
  const posicao = linhas.indexOf(estado.linhaDestaque) + 1
    || linhas.filter((numero) => numero <= estado.linhaDestaque).length;
  $('marca-contagem').textContent = t('comum.n_de_m', [posicao, linhas.length]);
}

// Nas listas do raio-x, a linha destacada no código fica selecionada e aparece na tela.
function sincronizarListaDeMarcas() {
  document.querySelectorAll('#raiox-corpo [data-linha]').forEach((item) => {
    const selecionada = Number(item.dataset.linha) === estado.linhaDestaque;
    item.classList.toggle('selecionada', selecionada);
    if (selecionada) item.scrollIntoView({ block: 'nearest' });
  });
}

function alternarMarcas() {
  estado.marcas = !estado.marcas;
  const interruptor = $('toggle-marcas');
  interruptor.querySelector('.toggle-track').classList.toggle('on', estado.marcas);
  interruptor.querySelector('.toggle-label').classList.toggle('on', estado.marcas);
  $('marca-anterior').disabled = !estado.marcas;
  $('marca-proxima').disabled = !estado.marcas;
  if (!estado.texto) return;
  // Redesenhar volta ao destaque; aqui a rolagem do usuário é que deve continuar.
  const corpo = $('codigo');
  const rolagem = corpo.scrollTop;
  renderizarCodigo(estado.linhaDestaque);
  corpo.scrollTop = rolagem;
  atualizarJanelaDoMapa();
}

// Setas ‹ e › : pulam entre as linhas que têm marcação. Nas pontas, ficam na primeira ou na última.
function marcasOrdenadas() {
  if (!estado.marcasPorLinha) return [];
  return [...estado.marcasPorLinha.entries()]
    .filter(([, info]) => info.tipoDefinicao || info.marcas.length)
    .map(([numero]) => numero)
    .sort((a, b) => a - b);
}

function irMarca(direcao) {
  if (!estado.marcas) return;
  const linhas = marcasOrdenadas();
  if (!linhas.length) return;
  const atual = estado.linhaDestaque;
  let alvo;
  if (direcao > 0) {
    alvo = linhas.find((numero) => numero > atual) ?? linhas[linhas.length - 1];
  } else {
    const anteriores = linhas.filter((numero) => numero < atual);
    alvo = anteriores.length ? anteriores[anteriores.length - 1] : linhas[0];
  }
  irParaLinha(alvo, true);
}

