function listasDeMarcas() {
  const listas = { termo: [], definicao: [], uso: [] };
  const grupoDe = { 'mk-termo': 'termo', 'mk-def': 'definicao', 'mk-uso': 'uso' };
  for (const [numero, info] of (estado.marcasPorLinha || new Map()).entries()) {
    const temDefinicaoMarcada = info.marcas.some((marca) => marca.classe === 'mk-def');
    if (info.tipoDefinicao && !temDefinicaoMarcada) {
      listas.definicao.push({ numero, nome: info.nomeDefinicao || '', inicio: 0, fim: 0, cor: corDoTipo(info.tipoDefinicao),
        dica: `${t('analise.codigo.marcas.definicao', [info.nomeDefinicao || ''])}`, topico: '', tipo: rotuloDoTipo(info.tipoDefinicao) });
    }
    for (const marca of info.marcas) {
      const grupo = grupoDe[marca.classe];
      if (grupo) listas[grupo].push({ numero, nome: marca.nome, inicio: marca.inicio, fim: marca.fim, cor: marca.cor, dica: marca.dica, topico: marca.topico, tipo: '' });
    }
  }
  return listas;
}

// Ordem da lista: a do código (linha e posição na linha). Sem ordem alfabética.
function ordenarMarcas(lista) {
  return [...lista].sort((a, b) => a.numero - b.numero || a.inicio - b.inicio);
}

// Marcações: três listas recolhidas (termos, definições e usos). Cada item mostra a linha do código com o trecho marcado.
// Clicar leva à linha. A ordem é a do código ou de A a Z, escolhida no topo.
// Dois modos. 'codigo': uma lista só, na ordem do arquivo, com o tipo de cada marca escrito.
// 'tipo': termo, definição e uso em grupos, cada grupo na ordem do arquivo.
const MODOS_DE_MARCACAO = [['codigo', t('analise.codigo.marcas.ordem_no_codigo')], ['tipo', t('analise.codigo.marcas.por_tipo')]];
const ROTULO_DA_MARCA = { termo: t('analise.codigo.marcas.rotulo.termo'), definicao: t('analise.codigo.marcas.rotulo.definicao'), uso: t('analise.codigo.marcas.rotulo.uso') };

// Um item da lista: a linha do código com o trecho marcado. No modo em lista única, mostra também o tipo.
function itemDeMarca(marca, linhas, mostrarTipo) {
  const texto = linhas[marca.numero - 1] || '';
  const recuo = texto.length - texto.trimStart().length;
  const visivel = texto.slice(recuo);
  const trecho = criar('div', 'marca-linha');
  // Uma linha pode ter a mesma palavra mais de uma vez: o cartão mostra a linha uma vez, com todas as marcas dela.
  let posicao = 0;
  for (const destaque of (marca.destaques || [marca]).filter((m) => m.fim > m.inicio).sort((a, b) => a.inicio - b.inicio)) {
    const inicio = Math.max(0, destaque.inicio - recuo);
    const fim = destaque.fim - recuo;
    if (inicio < posicao) continue;
    trecho.append(visivel.slice(posicao, inicio));
    const span = criar('span', 'marca-destaque', visivel.slice(inicio, fim));
    span.style.setProperty('--cor', destaque.cor);
    trecho.append(span);
    posicao = fim;
  }
  trecho.append(visivel.slice(posicao));
  const item = criar('div', 'raiox-item clicavel');
  item.dataset.linha = String(marca.numero);
  item.style.setProperty('--cor', marca.cor);
  const cabeca = criar('div', 'raiox-item-nome');
  if (mostrarTipo) {
    const etiqueta = criar('span', 'marca-tipo borda-referencia', ROTULO_DA_MARCA[marca.grupo]);
    etiqueta.style.setProperty('--cor', marca.cor);
    cabeca.append(etiqueta);
  }
  cabeca.append(criar('span', 'raiox-item-texto', marca.nome));
  const info = [t('comum.linha_n', [marca.numero]), marca.topico, marca.tipo].filter(Boolean).join(' · ');
  item.append(cabeca, trecho, criar('div', 'raiox-item-info', info));
  item.onclick = () => irParaLinha(marca.numero, true);
  return item;
}

// Listas da variação (rodada 11). O Índice do código, as Marcações e as Operações de disco têm a mesma ordem:
// título com a contagem, os modos («Ordem no código» e «Por tipo»), a legenda, a faixa de posição no arquivo,
// os tipos e a lista. COM_BORDA: na versão com borda, a marca e o ponto da legenda levam contorno preto.
const COM_BORDA = false;
// Os tipos do índice: os 10 do original, na ordem dele (D51). O import vem antes, como antes (D48; A34 pendente).
// O import vai por último: a faixa de cores começa no vermelho (classe) e segue até o violeta.
const ORDEM_DOS_TIPOS = ['class', 'function', 'method', 'interface', 'struct', 'impl', 'enum', 'type', 'constant', 'variable', 'import'];
const MODOS_DA_LISTA = [['codigo', t('analise.codigo.marcas.ordem_no_codigo')], ['tipo', t('analise.codigo.marcas.por_tipo')], ['legenda', t('analise.codigo.marcas.legenda')]];
const ORDEM_ESCOLHIDA = {};  // o modo escolhido em cada aba
const TITULOS_DAS_MARCAS = { termo: t('analise.codigo.marcas.termos'), definicao: t('analise.codigo.marcas.definicoes'), uso: t('analise.codigo.marcas.usos_por_nome') };

// O ícone da extensão de cada arquivo nas ligações (a bolinha saiu, D46).
function uriDoIcone(caminho) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDoArquivo(nomeBase(caminho)))}`;
}

function faixaDePontos(pontos, total) {
  const faixa = criar('div', 'faixa-linhas');
  for (const ponto of pontos) {
    const tique = criar('span', 'faixa-tique');
    tique.style.left = `${(ponto.linha / total) * 100}%`;
    tique.style.setProperty('--cor', ponto.cor);
    tique.dataset.dica = ponto.dica;
    tique.onclick = () => irParaLinha(ponto.linha, true);
    faixa.append(tique);
  }
  return faixa;
}

function chipsDeGrupos(corpo, grupos) {
  const legenda = criar('div', 'legenda');
  for (const grupo of grupos) {
    const chip = criar('span', `raiox-chip ${grupo.classe || ''}`.trim(), `${grupo.rotulo} · ${numero(grupo.quantos)}`);
    chip.style.setProperty('--cor', grupo.cor);
    legenda.append(chip);
  }
  corpo.append(legenda);
}

// O modo Legenda: uma linha por tipo que a aba pode ter, com o nome, a cor e a contagem. Tipo sem nenhum aparece com 0.
function tabelaDaLegenda(legenda) {
  const tabela = criar('div', 'legenda-tabela');
  for (const tipo of legenda) {
    const linha = criar('div', 'legenda-tabela-linha');
    const amostra = criar('span', `marca-tipo ${tipo.classe || ''}`.trim(), tipo.rotulo);
    amostra.style.setProperty('--cor', tipo.cor);
    linha.append(amostra, criar('span', 'raiox-item-info', numero(tipo.quantos)));
    tabela.append(linha);
  }
  return tabela;
}

function itemDaLista(item) {
  const linha = criar('div', 'raiox-item clicavel');
  linha.dataset.linha = String(item.numero);
  linha.style.setProperty('--cor', item.cor);
  const cabeca = criar('div', 'raiox-item-nome');
  const etiqueta = criar('span', 'marca-tipo', item.rotulo);
  etiqueta.style.setProperty('--cor', item.cor);
  cabeca.append(etiqueta, criar('span', 'raiox-item-texto', item.nome));
  linha.append(cabeca, criar('div', 'raiox-item-info', [t('comum.linha_n', [item.numero]), item.info].filter(Boolean).join(' · ')));
  linha.onclick = () => irParaLinha(item.numero, true);
  return linha;
}

function itemDeOperacao(operacao) {
  const info = OPERACOES_DE_DISCO[operacao.tipo] || { rotulo: operacao.tipo, cor: 'cinza' };
  const item = criar('div', 'raiox-item clicavel');
  item.dataset.linha = String(operacao.linha);
  item.style.setProperty('--cor', corVar(info.cor));
  // O cartão segue o da Referência e o do Índice: o nome em cima, a etiqueta do tipo ao lado, o trecho com a chamada marcada.
  const cabeca = criar('div', 'raiox-item-nome');
  const etiqueta = criar('span', 'marca-tipo borda-disco', info.rotulo);
  etiqueta.style.setProperty('--cor', corVar(info.cor));
  cabeca.append(etiqueta, criar('span', 'raiox-item-texto', operacao.chamada || info.rotulo));
  const alvo = operacao.alvo ? t('analise.codigo.marcas.em_alvo', [operacao.alvo]) : '';
  item.append(cabeca, criar('div', 'raiox-item-info', [t('comum.linha_n', [operacao.linha]), alvo].filter(Boolean).join(' · ')));
  if (operacao.trecho) {
    const trecho = criar('div', 'marca-linha');
    const texto = operacao.trecho.trim();
    const posicao = operacao.chamada ? texto.indexOf(operacao.chamada) : -1;
    if (posicao < 0) {
      trecho.textContent = texto;
    } else {
      const destaque = criar('span', 'mk-disco', operacao.chamada);
      destaque.style.setProperty('--cor', corVar(info.cor));
      trecho.append(texto.slice(0, posicao), destaque, texto.slice(posicao + operacao.chamada.length));
    }
    item.append(trecho);
  }
  if (operacao.via && operacao.via.length) item.append(criar('div', 'raiox-frase', `${t('analise.codigo.marcas.depois', [operacao.via.join(' · ')])}`));
  item.onclick = () => irParaLinha(operacao.linha, true);
  return item;
}

function tituloDeTipo(chave) {
  const rotulo = rotuloDoTipo(chave);
  return rotulo.charAt(0).toUpperCase() + rotulo.slice(1);
}

// A aba de lista: a mesma ordem em todas. «antes» é a explicação que vem antes da faixa.
// «detalhes» (explicação, faixa e tipos) some no modo Legenda, que mostra só a tabela de tipos.
function abaDeLista(corpo, { chave, titulo, antes, legendaTexto, pontos, total, grupos, legenda, itens, vazio, grupoDe, tituloDoGrupo, ordemDosGrupos, desenharItem }) {
  corpo.append(criar('div', 'raiox-titulo', titulo));
  const modos = criar('div', 'segmento');
  const detalhes = criar('div', null);
  const lista = criar('div', null);
  const modoAtual = () => ORDEM_ESCOLHIDA[chave] || 'codigo';
  const desenharLista = () => {
    lista.innerHTML = '';
    for (const botao of modos.children) {
      botao.className = botao.dataset.modo === modoAtual() ? 'segmento-btn on' : 'segmento-btn';
    }
    detalhes.hidden = modoAtual() === 'legenda';
    if (modoAtual() === 'legenda') {
      if (legendaTexto) lista.append(criar('div', 'raiox-frase', legendaTexto));
      lista.append(tabelaDaLegenda(legenda));
      return;
    }
    if (modoAtual() === 'codigo') {
      for (const item of itens) lista.append(desenharItem(item, 'codigo'));
      return;
    }
    const porGrupo = new Map();
    for (const item of itens) {
      const grupo = grupoDe(item);
      if (!porGrupo.has(grupo)) porGrupo.set(grupo, []);
      porGrupo.get(grupo).push(item);
    }
    for (const grupo of ordemDosGrupos(porGrupo)) {
      const doGrupo = porGrupo.get(grupo);
      const bloco = criar('details', 'indice-grupo');
      bloco.open = true;
      bloco.append(criar('summary', null, `${tituloDoGrupo(grupo)} · ${numero(doGrupo.length)}`));
      for (const item of doGrupo) bloco.append(desenharItem(item, 'tipo'));
      lista.append(bloco);
    }
  };
  for (const [valor, rotulo] of MODOS_DA_LISTA) {
    const botao = criar('button', 'segmento-btn', rotulo);
    botao.type = 'button';
    botao.dataset.modo = valor;
    botao.onclick = () => {
      ORDEM_ESCOLHIDA[chave] = valor;
      desenharLista();
      sincronizarListaDeMarcas();
    };
    modos.append(botao);
  }
  corpo.append(modos);
  antes(detalhes);
  if (!itens.length) {
    detalhes.append(aviso(vazio));
  } else {
    detalhes.append(criar('div', 'raiox-titulo', t('analise.codigo.marcas.posicao_no_arquivo')), faixaDePontos(pontos, total),
      criar('div', 'faixa-legenda', `${t('analise.codigo.marcas.linha_1_a', [total])}`));
    chipsDeGrupos(detalhes, grupos);
  }
  corpo.append(detalhes, lista);
  desenharLista();
  sincronizarListaDeMarcas();
}

// Os imports do arquivo, com a linha de cada um. O grafo de imports não traz a linha, então a linha vem do próprio código.
// Só Python (.py) e JavaScript (.js); nos outros tipos de arquivo não há imports.
