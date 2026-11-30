// ══════════════════════════════════════════════ PAINEL DE RESULTADOS DA BUSCA
// O mesmo painel para Por nome, Por conteúdo e Semântico, em todas as abas com
// busca. Cada linha tem a miniatura à esquerda (`pintarIcone`, a mesma do resto
// do programa), o nome, o caminho e o trecho. Quem chama dá a lista e diz o que
// acontece no clique (`aoAbrir`) e no Esc (`aoFechar`). O painel não sabe de
// árvore nem de arquivo: só desenha.

// A busca que está na tela, com o que fazer no Esc. Uma por vez.
let _buscaNaTela = null;

// Desenha as linhas em `contêiner`. `itens`: [{nome, caminho, ehPasta, linha, trecho, detalhe}].
// `opcoes`: { vazio, aviso, aoAbrir, aoFechar }.
function mostrarResultadosDaBusca(contêiner, itens, opcoes) {
  contêiner.innerHTML = '';
  if (opcoes.aviso) contêiner.append(textoDoPainel('busca-aviso', opcoes.aviso));
  if (!itens.length) {
    contêiner.append(textoDoPainel('busca-vazia', opcoes.vazio || t('busca.resultados.nada_encontrado')));
  }
  for (const item of itens) {
    const linha = document.createElement('div');
    linha.className = 'busca-linha';
    linha.title = item.caminho || item.nome;
    linha.append(iconeDaBusca(item), textoDaBusca(item));
    linha.onclick = () => opcoes.aoAbrir(item);
    contêiner.append(linha);
  }
  _buscaNaTela = { fechar: opcoes.aoFechar };
}

// Fecha o painel se ele estiver aberto. Quem chamou decide o que volta a aparecer.
function esquecerResultadosDaBusca() {
  _buscaNaTela = null;
}

function iconeDaBusca(item) {
  const span = document.createElement('span');
  span.className = 'busca-icone';
  // Níveis (Pipeline, Glossário, Índice) não têm arquivo de ícone: usam o emoji que a árvore deles já usa.
  if (item.emoji) span.innerHTML = item.emoji;
  // O ícone sai do nome completo (com a extensão): um `.md` tem o próprio ícone, como na árvore.
  else pintarIcone(span, item.nomeArquivo || item.nome, !!item.ehPasta, item.ehPasta ? '📂' : '📄');
  return span;
}

function textoDaBusca(item) {
  const bloco = document.createElement('div');
  bloco.className = 'busca-texto';
  bloco.append(textoDoPainel('busca-nome', item.nome));
  if (item.caminho) {
    const local = item.linha ? `${t('comum.linha', [item.caminho, item.linha])}` : item.caminho;
    bloco.append(textoDoPainel('busca-caminho', local));
  }
  if (item.trecho) bloco.append(textoDoPainel('busca-trecho', item.trecho));
  if (item.detalhe) bloco.append(textoDoPainel('busca-detalhe', item.detalhe));
  return bloco;
}

function textoDoPainel(classe, texto) {
  const el = document.createElement('div');
  el.className = classe;
  el.textContent = texto;
  return el;
}

// Esc fecha o painel de resultados, como num editor de código. Só age se ele estiver aberto.
// Captura na fase de captura e corta a propagação: o Esc é da busca, e não chega aos outros
// ouvintes do programa (que desselecionariam o arquivo que estava aberto).
document.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Escape' || !_buscaNaTela) return;
  evento.stopImmediatePropagation();
  evento.preventDefault();
  const fechar = _buscaNaTela.fechar;
  _buscaNaTela = null;
  if (fechar) fechar();
}, true);
