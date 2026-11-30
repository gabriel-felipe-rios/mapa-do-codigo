function desenharPipeline(dados, corpo) {
  const pipeline = dados.pipeline;
  corpo.append(criar('div', 'raiox-titulo', pipeline.hub ? t('analise.codigo.pipeline.blocos_deste_arquivo_e_hub') : t('analise.codigo.pipeline.blocos_deste_arquivo')));
  if (!pipeline.blocos.length) corpo.append(aviso(t('analise.codigo.pipeline.nenhum_bloco_do_pipeline_tem')));
  const chips = criar('div', 'legenda');
  for (const bloco of pipeline.blocos) {
    const chip = criar('span', 'raiox-chip grande', `${bloco.area} › ${bloco.nome}`);
    chip.style.setProperty('--cor', corDeTexto(bloco.area));
    chips.append(chip);
  }
  corpo.append(chips);

  const cadeias = pipeline.cadeias;
  corpo.append(criar('div', 'raiox-titulo', `${t('analise.codigo.pipeline.cadeias_que_passam_por_este', [cadeias.length])}`));
  if (!cadeias.length) {
    corpo.append(aviso(t('analise.codigo.pipeline.nenhuma_cadeia_passa_por_este')));
    return;
  }
  const aberta = cadeias.find((cadeia) => cadeia.cadeia === estado.fluxoCadeia) || cadeias[0];
  estado.fluxoCadeia = aberta.cadeia;
  for (const cadeia of cadeias) {
    const ativa = cadeia === aberta;
    const linha = criar('div', ativa ? 'cadeia-linha ativa' : 'cadeia-linha clicavel');
    linha.append(
      criar('div', 'cadeia-nome', `${cadeia.emoji} ${cadeia.nome}`),
      criar('div', 'cadeia-info', `${cadeia.bloco} · ${cadeia.area}`),
      trilhaDaCadeia(cadeia),
      criar('div', 'cadeia-info', cadeia.passo === null
        ? t('analise.codigo.pipeline.o_arquivo_e_a_cabeca')
        : `${t('analise.codigo.pipeline.o_arquivo_esta_no_passo', [cadeia.passo, cadeia.passos])}`),
    );
    if (!ativa) {
      linha.onclick = () => {
        estado.fluxoCadeia = cadeia.cadeia;
        renderizarRaioX({ manterRolagem: true });
      };
    }
    corpo.append(linha);
  }

  corpo.append(criar('div', 'raiox-titulo', `${t('analise.codigo.pipeline.fluxo', [aberta.nome])}`));
  desenharFluxoDaCadeia(dados, aberta, corpo);
}

// Os passos da cadeia como quadradinhos; cada um mostra a frase do passo na dica.
function trilhaDaCadeia(cadeia) {
  const trilha = criar('div', 'trilha');
  const atual = cadeia.passo === null ? 1 : cadeia.passo;
  for (let numero = 1; numero <= cadeia.passos; numero += 1) {
    const passo = criar('span', numero === atual ? 'passo atual' : 'passo');
    passo.dataset.dica = numero === atual && cadeia.frase
      ? `${t('analise.codigo.pipeline.passo_de', [numero, cadeia.passos, cadeia.frase])}`
      : `${t('analise.codigo.pipeline.passo_de_2', [numero, cadeia.passos])}`;
    trilha.append(passo);
  }
  return trilha;
}

// Fluxo de uma cadeia: o caminho até o arquivo (ou a cadeia inteira), em desenho e em texto. Arrastar move, a roda dá zoom.
function desenharFluxoDaCadeia(dados, escolhida, corpo) {
  const alternar = criar('button', 'btn btn-utility btn-sm', estado.fluxoAte ? t('analise.codigo.pipeline.mostrando_ate_este_arquivo') : t('analise.codigo.pipeline.mostrando_a_cadeia_inteira'));
  alternar.type = 'button';
  alternar.onclick = () => {
    estado.fluxoAte = !estado.fluxoAte;
    renderizarRaioX({ manterRolagem: true });
  };
  corpo.append(alternar);

  const passos = escolhida.passos_completos || [];
  const arquivo = dados.arquivo;
  const posicaoDoArquivo = passos.findIndex((passo) => passo.origem === arquivo || passo.destino === arquivo);
  const limite = estado.fluxoAte && posicaoDoArquivo >= 0 ? posicaoDoArquivo : passos.length - 1;
  // O desenho mostra só os passos que chegam ao arquivo (ou a cadeia toda); a lista de baixo mostra todos
  const desenhados = passos.slice(0, limite + 1);

  // Um nó por arquivo, na ordem em que aparecem na cadeia
  const nos = [];
  const posicaoDo = new Map();
  const garantir = (caminho) => {
    if (!posicaoDo.has(caminho)) {
      posicaoDo.set(caminho, nos.length);
      nos.push(caminho);
    }
  };
  if (escolhida.cabeca) garantir(escolhida.cabeca);
  desenhados.forEach((passo) => {
    garantir(passo.origem);
    garantir(passo.destino);
  });
  garantir(arquivo);

  const caixa = criar('div', 'fluxo-caixa');
  corpo.append(caixa);
  const largura = caixa.clientWidth || 380;
  const altura = caixa.clientHeight || 320;
  const NO_LARGURA = 170;
  const NO_ALTURA = 34;
  const ESPACO = 70;
  const xDoNo = (i) => 20 + i * (NO_LARGURA + ESPACO);
  const meio = altura / 2;
  const svg = d3.select(caixa).append('svg').attr('width', largura).attr('height', altura);
  svg.append('defs').append('marker')
    .attr('id', 'fluxo-seta').attr('viewBox', '0 0 10 10').attr('refX', 9).attr('refY', 5)
    .attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto')
    .append('path').attr('d', 'M0,0 L10,5 L0,10 z').style('fill', 'var(--text)');
  const grupo = svg.append('g');
  // Abre com a cadeia inteira cabendo na largura (ou no zoom mínimo, se for longa); a roda e o arrastar continuam.
  // Abre em zoom de leitura, com o arquivo aberto perto da direita e o caminho até ele à esquerda
  const escalaDeLeitura = 0.8;
  const deslocamento = Math.min(10, largura * 0.7 - (xDoNo(nos.indexOf(arquivo)) + NO_LARGURA / 2) * escalaDeLeitura);
  ligarZoom(svg, grupo, d3.zoomIdentity.translate(deslocamento, 0).scale(escalaDeLeitura), 0.2);

  // Da esquerda para a direita: passo para a frente faz arco por cima; passo para trás, arco por baixo
  desenhados.forEach((passo, i) => {
    const a = posicaoDo.get(passo.origem);
    const b = posicaoDo.get(passo.destino);
    if (a === b) return;
    const frente = b > a;
    const sx = frente ? xDoNo(a) + NO_LARGURA : xDoNo(a);
    const ex = frente ? xDoNo(b) : xDoNo(b) + NO_LARGURA;
    const bow = (30 + (i % 3) * 18) * (frente ? -1 : 1);
    const mx = (sx + ex) / 2;
    grupo.append('path')
      .attr('d', `M${sx},${meio} Q${mx},${meio + bow} ${ex},${meio}`)
      .style('fill', 'none')
      .style('stroke', 'var(--text)')
      .style('stroke-width', 1.5)
      .style('opacity', 0.8)
      .attr('marker-end', 'url(#fluxo-seta)')
      .append('title').text(passo.frase || '');
    grupo.append('text')
      .attr('x', mx)
      .attr('y', meio + bow / 2 + (frente ? -6 : 14))
      .attr('text-anchor', 'middle')
      .style('font-size', '10px')
      .style('fill', 'var(--text)')
      .text(`${passo.ordem} · ${passo.via || '—'}`);
  });

  const encurtar = (texto, maximo) => (texto.length > maximo ? `${texto.slice(0, maximo - 1)}…` : texto);
  nos.forEach((caminho, i) => {
    const atual = caminho === arquivo;
    const no = grupo.append('g')
      .attr('transform', `translate(${xDoNo(i)},${meio - NO_ALTURA / 2})`)
      .style('cursor', atual ? 'default' : 'pointer')
      .on('click', () => {
        if (!atual) abrirArquivo(caminho);
      });
    no.append('title').text(caminho);
    no.append('rect')
      .attr('width', NO_LARGURA).attr('height', NO_ALTURA).attr('rx', 6)
      .style('fill', 'var(--surface-dark)')
      .style('stroke', atual ? corVar('amber') : corVar('blue'))
      .style('stroke-width', atual ? 2.5 : 1.5);
    no.append('text')
      .attr('x', NO_LARGURA / 2).attr('y', NO_ALTURA / 2 + 4)
      .attr('text-anchor', 'middle')
      .style('fill', 'var(--text)')
      .style('font-size', '12px')
      .text(encurtar(nomeBase(caminho), 24));
  });

  // A mesma cadeia em texto, para ler passo a passo; cada passo mostra a frase dele na dica
  corpo.append(criar('div', 'raiox-titulo', t('analise.codigo.pipeline.passos_da_cadeia')));
  if (!passos.length) corpo.append(aviso(t('analise.codigo.pipeline.esta_cadeia_tem_so_a')));
  passos.forEach((passo, i) => {
    const linha = criar('div', i === posicaoDoArquivo ? 'fluxo-passo atual' : 'fluxo-passo',
      `${passo.ordem}. ${nomeBase(passo.origem)} → ${nomeBase(passo.destino)} · ${passo.via || '—'}`);
    linha.style.opacity = i <= limite ? '1' : '0.4';
    if (passo.frase) linha.dataset.dica = passo.frase;
    corpo.append(linha);
  });
}

// Todas as marcas do arquivo, separadas em termo, definição e uso. Cada uma leva ao número da linha e ao nome.
