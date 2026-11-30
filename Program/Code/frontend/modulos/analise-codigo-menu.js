// ── Menu do botão direito numa marcação do código ───────────────────────

let menuAberto = null;

function fecharMenu() {
  if (menuAberto) menuAberto.remove();
  menuAberto = null;
}

// Um quadro flutuante junto do mouse: título, texto opcional e os itens clicáveis.
// Fecha ao clicar fora, com Esc, ou ao escolher um item.
function abrirMenu(x, y, { titulo, texto = '', itens = [] }) {
  fecharMenu();
  const quadro = criar('div', 'menu-flutuante');
  quadro.append(criar('div', 'menu-titulo', titulo));
  if (texto) quadro.append(criar('div', 'menu-texto', texto));
  for (const item of itens) {
    const botao = criar('button', 'menu-item', item.rotulo);
    if (item.icone) botao.prepend(iconeSvg(item.icone));
    botao.type = 'button';
    botao.onclick = () => {
      fecharMenu();
      item.acao();
    };
    quadro.append(botao);
  }
  document.body.append(quadro);
  const margem = 8;
  quadro.style.left = `${Math.max(margem, Math.min(x, window.innerWidth - quadro.offsetWidth - margem))}px`;
  quadro.style.top = `${Math.max(margem, Math.min(y, window.innerHeight - quadro.offsetHeight - margem))}px`;
  menuAberto = quadro;
}

// As linhas do arquivo em que a mesma marca aparece (mesmo tipo e mesmo nome), em ordem.
function linhasDaMarca(classe, nome) {
  const achadas = [];
  for (const [numero, info] of (estado.marcasPorLinha || new Map()).entries()) {
    if (info.marcas.some((marca) => marca.classe === classe && marca.nome === nome)) achadas.push(numero);
  }
  return achadas.sort((a, b) => a - b);
}

// Um menu com uma linha por lugar: clicar leva à linha (ou ao arquivo, se o lugar for de outro arquivo).
function menuDeLinhas(x, y, titulo, lugares) {
  abrirMenu(x, y, {
    titulo,
    texto: lugares.length ? '' : t('analise.codigo.menu.nenhum_lugar_encontrado'),
    itens: lugares.map((lugar) => ({ rotulo: lugar.rotulo, acao: lugar.acao, icone: lugar.icone })),
  });
}

function menuDosUsosDaDefinicao(x, y, nome) {
  const usos = (estado.raioX.usos_definicoes || {})[nome] || [];
  menuDeLinhas(x, y, `${t('analise.codigo.menu.usado_em', [usos.length, usos.length === 1 ? t('analise.codigo.menu.lugar') : t('analise.codigo.menu.lugares')])}`,
    usos.map((uso) => ({ rotulo: `${t('comum.linha', [nomeBase(uso.arquivo), uso.linha])}`, acao: () => abrirArquivo(uso.arquivo, uso.linha), icone: svgDoArquivo(nomeBase(uso.arquivo)) })));
}

// Cada lugar do menu mostra só a linha.
function rotuloDaLinha(linha) {
  return t('comum.linha_n', [linha]);
}

// O que o botão direito oferece depende do tipo da marca: termo, definição ou uso.
function menuDaMarca(marca, numero, x, y) {
  const linhasIguais = linhasDaMarca(marca.classe, marca.nome);
  if (marca.classe === 'mk-termo') {
    const proximaLinha = linhasIguais.find((linha) => linha > numero) ?? linhasIguais[0];
    const proxima = () => irParaLinha(proximaLinha, true);
    abrirMenu(x, y, {
      titulo: `${t('analise.codigo.menu.termo', [marca.nome])}`,
      texto: [marca.topico && `${t('analise.codigo.menu.topico', [marca.topico])}`, marca.definicaoTermo || t('analise.codigo.menu.sem_definicao_no_glossario')].filter(Boolean).join('\n'),
      itens: [
        { rotulo: `${t('analise.codigo.menu.proxima_ocorrencia_linha', [proximaLinha])}`, acao: proxima },
        { rotulo: `${t('analise.codigo.menu.todas_as_ocorrencias', [linhasIguais.length])}`, acao: () => menuDeLinhas(x, y, `${t('analise.codigo.menu.ocorrencias_de', [marca.nome])}`,
          linhasIguais.map((linha) => ({ rotulo: rotuloDaLinha(linha), acao: () => irParaLinha(linha, true) }))) },
        { rotulo: t('analise.codigo.menu.copiar_o_termo'), acao: () => copiar(marca.nome) },
      ],
    });
  } else if (marca.classe === 'mk-def') {
    abrirMenu(x, y, {
      titulo: `${t('analise.codigo.menu.definicao', [marca.nome])}`,
      texto: t('comum.linha_n', [numero]),
      itens: [
        { rotulo: t('analise.codigo.menu.onde_outros_arquivos_usam_este'), acao: () => menuDosUsosDaDefinicao(x, y, marca.nome) },
        { rotulo: t('analise.codigo.menu.copiar_o_nome'), acao: () => copiar(marca.nome) },
      ],
    });
  } else {
    const definidoEm = marca.definidoEm || [];
    abrirMenu(x, y, {
      titulo: `${t('analise.codigo.menu.uso', [marca.nome])}`,
      texto: `${t('analise.codigo.menu.definido_em', [definidoEm.map((d) => `${nomeBase(d.arquivo)}:${d.linha}`).join(', ') || t('analise.codigo.menu.lugar_desconhecido')])}`,
      itens: [
        ...definidoEm.map((d) => ({ rotulo: `${t('analise.codigo.menu.ir_para_linha', [nomeBase(d.arquivo), d.linha])}`, acao: () => abrirArquivo(d.arquivo, d.linha), icone: svgDoArquivo(nomeBase(d.arquivo)) })),
        { rotulo: `${t('analise.codigo.menu.todos_os_usos_deste_nome', [linhasIguais.length])}`, acao: () => menuDeLinhas(x, y, `${t('analise.codigo.menu.usos_de', [marca.nome])}`,
          linhasIguais.map((linha) => ({ rotulo: rotuloDaLinha(linha), acao: () => irParaLinha(linha, true) }))) },
        { rotulo: t('analise.codigo.menu.copiar_o_nome'), acao: () => copiar(marca.nome) },
      ],
    });
  }
}

function ligarMenuDeContexto() {
  $('codigo').addEventListener('contextmenu', (evento) => {
    const alvo = evento.target.closest ? evento.target.closest('.mk-termo, .mk-def, .mk-uso') : null;
    if (!alvo || !alvo._marca) {
      fecharMenu();
      return;
    }
    evento.preventDefault();
    menuDaMarca(alvo._marca, alvo._linha, evento.clientX, evento.clientY);
  });
  document.addEventListener('pointerdown', (evento) => {
    if (menuAberto && !menuAberto.contains(evento.target)) fecharMenu();
  }, true);
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') fecharMenu();
  });
}

