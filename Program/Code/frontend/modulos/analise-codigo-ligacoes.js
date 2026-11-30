function desenharUsos(dados, corpo) {
  const colunas = criar('div', 'usos-colunas');
  colunas.append(
    colunaDeLigacoes(t('analise.codigo.ligacoes.usa'), dados.ligacoes.filter((l) => l.usa)),
    colunaDeLigacoes(t('analise.codigo.ligacoes.usado_por'), dados.ligacoes.filter((l) => l.usado_por)),
  );
  corpo.append(colunas);
}

function colunaDeLigacoes(titulo, ligacoes) {
  const bloco = criar('div', 'coluna-usos');
  bloco.append(criar('div', 'raiox-titulo', `${titulo} · ${ligacoes.length}`));
  if (!ligacoes.length) bloco.append(aviso(t('comum.nenhum')));
  const maior = Math.max(...ligacoes.map((l) => l.peso), 1);
  // Cada arquivo é um cartão, sem chips: a ligação já diz que usa ou é usado. Só o botão «abrir» leva ao arquivo.
  for (const ligacao of ligacoes) {
    const cartao = criar('div', 'ligacao');
    cartao.title = ligacao.arquivo;
    cartao.style.setProperty('--cor', corVar(ligacao.direcao === 'ambos' ? COR_DA_LIGACAO.ambos : ligacao.direcao === 'usa' ? COR_DA_LIGACAO.usa : COR_DA_LIGACAO.usado_por));
    const abrir = criar('button', 'ligacao-abrir', t('comum.abrir_min'));
    abrir.type = 'button';
    abrir.onclick = () => abrirArquivo(ligacao.arquivo);
    const cabeca = criar('div', 'ligacao-cabeca');
    cabeca.append(criar('span', 'ligacao-nome', nomeBase(ligacao.arquivo)), abrir);
    cartao.append(cabeca, criar('span', 'ligacao-caminho', ligacao.arquivo), barraMini(ligacao.peso / maior, cartao.style.getPropertyValue('--cor')));
    bloco.append(cartao);
  }
  return bloco;
}

// Zoom com a roda e arrastar com o mouse. O clique do meio volta à vista inicial.
// Devolve uma função que troca a vista inicial depois (o grafo de ligações se encaixa quando a simulação termina).
function ligarZoom(svg, grupo, vistaInicial = d3.zoomIdentity, minimo = 0.4) {
  const zoom = d3.zoom().scaleExtent([minimo, 3]).on('zoom', (evento) => grupo.attr('transform', evento.transform));
  let inicial = vistaInicial;
  svg.call(zoom);
  svg.call(zoom.transform, inicial);
  svg.on('mousedown.enquadrar', (evento) => {
    if (evento.button !== 1) return;
    evento.preventDefault();
    svg.transition().duration(350).call(zoom.transform, inicial);
  });
  svg.on('auxclick', (evento) => evento.preventDefault());
  return (nova) => {
    inicial = nova;
    svg.call(zoom.transform, nova);
  };
}

// A vista que mostra o grafo inteiro dentro da caixa, com folga para os nomes. No máximo 1,8 vez o tamanho normal.
function vistaQueEncaixa(nos, largura, altura) {
  const folga = 70;
  const xs = nos.map((no) => no.x);
  const ys = nos.map((no) => no.y);
  const x0 = Math.min(...xs) - folga;
  const x1 = Math.max(...xs) + folga;
  const y0 = Math.min(...ys) - folga;
  const y1 = Math.max(...ys) + folga;
  const escala = Math.min(largura / (x1 - x0), altura / (y1 - y0), 1.8);
  return d3.zoomIdentity
    .translate(largura / 2, altura / 2)
    .scale(Math.max(escala, 0.4))
    .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
}

// Gráfico local, como o do Obsidian: o arquivo no centro, as ligações ao redor. Arrastar move, a roda dá zoom.
function desenharLigacoes(dados, corpo) {
  const ligacoes = dados.ligacoes;
  const legenda = criar('div', 'legenda');
  // «este arquivo» é o nó do centro, com contorno branco; o chip dele tem fundo cinza-azulado e texto branco.
  for (const [rotulo, cor] of [[t('analise.codigo.ligacoes.este_arquivo'), '#475569'], [t('analise.codigo.ligacoes.usa_min'), COR_DA_LIGACAO.usa], [t('analise.codigo.ligacoes.usado_por_2'), COR_DA_LIGACAO.usado_por], [t('analise.codigo.ligacoes.usa_e_e_usado'), COR_DA_LIGACAO.ambos]]) {
    const chip = criar('span', 'raiox-chip borda-ligacao', rotulo);
    chip.style.setProperty('--cor', corVar(cor));
    legenda.append(chip);
  }
  corpo.append(legenda);
  if (!ligacoes.length) {
    corpo.append(aviso(t('analise.codigo.ligacoes.nenhuma_ligacao_deste_arquivo')));
    return;
  }
  const limite = 40;
  const mostrados = ligacoes.slice(0, limite);
  const caixa = criar('div', 'grafo-caixa');
  // A contagem fica embaixo da legenda, e o grafo ocupa o resto da aba.
  corpo.append(criar('div', 'raiox-frase', ligacoes.length > limite
    ? `${t('analise.codigo.ligacoes.mostrando_de_ligacoes_pelo_peso', [limite, ligacoes.length])}`
    : `${t('analise.codigo.ligacoes.ligacoes_clique_num_no_para', [ligacoes.length])}`));
  corpo.append(caixa);

  const largura = caixa.clientWidth || 380;
  const altura = caixa.clientHeight || 340;
  const corDaDirecao = (direcao) => corVar({ ...COR_DA_LIGACAO, centro: 'text' }[direcao] || 'cinza');
  const nos = [
    { id: dados.arquivo, rotulo: nomeBase(dados.arquivo), direcao: 'centro', peso: 10, centro: true },
    ...mostrados.map((l) => ({ id: l.arquivo, rotulo: nomeBase(l.arquivo), direcao: l.direcao, peso: l.peso })),
  ];
  const elos = mostrados.map((l) => ({ source: dados.arquivo, target: l.arquivo, direcao: l.direcao, peso: l.peso }));

  const svg = d3.select(caixa).append('svg').attr('width', largura).attr('height', altura);
  const grupo = svg.append('g');
  const encaixar = ligarZoom(svg, grupo);

  const linhas = grupo.append('g').selectAll('line').data(elos).join('line')
    .style('stroke', (d) => corDaDirecao(d.direcao))
    .style('stroke-opacity', 0.6)
    .attr('stroke-width', (d) => 1 + Math.min(d.peso, 6) * 0.35);
  const bolinhas = grupo.append('g').selectAll('g').data(nos).join('g')
    .style('cursor', 'pointer');
  bolinhas.append('circle')
    .attr('r', (d) => (d.centro ? 13 : 12))
    .style('fill', 'var(--surface-dark)')
    .style('stroke', (d) => corDaDirecao(d.direcao))
    .style('stroke-width', 2.5);
  bolinhas.append('image')
    .attr('href', (d) => uriDoIcone(d.id))
    .attr('x', -8).attr('y', -8).attr('width', 16).attr('height', 16);
  bolinhas.append('text')
    .attr('dy', -18)
    .attr('text-anchor', 'middle')
    .style('fill', 'var(--text)')
    .style('font-size', '11px')
    .style('paint-order', 'stroke')
    .style('stroke', 'var(--surface-dark)')
    .style('stroke-width', 3)
    .text((d) => d.rotulo);
  bolinhas.append('title').text((d) => d.id);

  const simulacao = d3.forceSimulation(nos)
    .force('ligacao', d3.forceLink(elos).id((d) => d.id).distance(92).strength(0.5))
    .force('carga', d3.forceManyBody().strength(-210))
    .force('centro', d3.forceCenter(largura / 2, altura / 2))
    .force('colisao', d3.forceCollide().radius((d) => (d.centro ? 16 : 10)))
    .on('tick', () => {
      linhas
        .attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
      bolinhas.attr('transform', (d) => `translate(${d.x},${d.y})`);
    })
    .on('end', () => encaixar(vistaQueEncaixa(nos, largura, altura)));

  bolinhas.call(d3.drag()
    .on('start', (evento, d) => {
      if (!evento.active) simulacao.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
      d.movido = false;
    })
    .on('drag', (evento, d) => {
      d.movido = true;
      d.fx = evento.x;
      d.fy = evento.y;
    })
    .on('end', (evento, d) => {
      if (!evento.active) simulacao.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }));
  bolinhas.on('click', (evento, d) => {
    if (d.movido) {  // soltou depois de arrastar: não é um clique
      d.movido = false;
      return;
    }
    if (!d.centro) abrirArquivo(d.id);
  });

  // Passar o mouse num nó deixa em destaque o nó e as ligações dele; o resto fica quase apagado.
  const idDe = (ponta) => (typeof ponta === 'object' ? ponta.id : ponta);
  const ligadoAo = (id, elo) => idDe(elo.source) === id || idDe(elo.target) === id;
  function realcar(id) {
    const vizinhos = new Set(id ? [id] : []);
    for (const elo of elos) {
      if (ligadoAo(id, elo)) {
        vizinhos.add(idDe(elo.source));
        vizinhos.add(idDe(elo.target));
      }
    }
    bolinhas.style('opacity', (d) => (!id || vizinhos.has(d.id) ? 1 : 0.12));
    linhas.style('stroke-opacity', (d) => (!id ? 0.6 : ligadoAo(id, d) ? 0.95 : 0.05));
  }
  bolinhas.on('mouseenter', (evento, d) => realcar(d.id)).on('mouseleave', () => realcar(null));

  estado.grafo = { parar: () => simulacao.stop() };
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch (erro) {
    console.warn('Área de transferência indisponível.', erro);
  }
}

