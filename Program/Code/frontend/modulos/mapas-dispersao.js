// Dispersão — scatter onde cada ponto é um arquivo, cruzando linhas de código
// (eixo vertical) com uma métrica de acoplamento (eixo horizontal, trocável).
// Marcador uniforme + nome do arquivo; ⚠ marca o caso fora da curva. A busca por
// nome lista os arquivos que batem, como a Matriz: escolher um marca o ponto.
// Usa _buscarDeps e _calcularAcoplamento (mapas.js).

let _dispersaoModo = 'dependencias';   // 'dependencias' (fan-out) | 'dependentes' (fan-in)

async function renderDispersao() {
  const container = document.getElementById('dispersao-container');
  container.innerHTML = ('<div class="mapa-loading">' + t('comum.analisando') + '</div>');

  let dados;
  try {
    dados = await _buscarDeps();
  } catch (err) {
    container.innerHTML = `<div class="mapa-placeholder">${t('comum.erro_4', [err.message])}</div>`;
    return;
  }

  const acoplamento = _calcularAcoplamento(dados);
  const pontos = dados.nodes
    .filter(n => (n.lines || 0) > 0)
    .map(n => ({
      caminho: n.id,
      linhas: n.lines || 0,
      metrica: acoplamento[n.id] ? acoplamento[n.id][_dispersaoModo] : 0,
    }));

  if (!pontos.length) {
    container.innerHTML = ('<div class="mapa-placeholder">' + t('mapas.dispersao.nenhum_arquivo_com_dependencias_para') + '</div>');
    return;
  }

  const linhasMax = Math.max(...pontos.map(p => p.linhas));
  const metricaMax = Math.max(1, ...pontos.map(p => p.metrica));
  const eixoX = _dispersaoModo === 'dependencias'
    ? t('mapas.dispersao.dependencias_fan_out')
    : t('mapas.dispersao.chamado_por_fan_in');

  container.innerHTML = `
    <div class="scatter-row">
      <div class="scatter-axis-y">${t('mapas.dispersao.linhas_de_codigo')}</div>
      <div class="scatter-main">
        <div class="scatter-plot" id="dispersao-plot"></div>
        <div class="scatter-axis-x">${eixoX}</div>
      </div>
    </div>`;

  // Posição horizontal por ranking (fila), não pelo valor absoluto: como poucos
  // arquivos concentram quase todas as dependências, uma escala linear amontoaria
  // todo o resto na esquerda. Ordenar por métrica e espalhar por índice distribui
  // os pontos por toda a largura, mantendo a ordem (esquerda = menos, direita = mais).
  const ordenados = [...pontos].sort((a, b) => a.metrica - b.metrica);
  const total = ordenados.length;

  const plot = document.getElementById('dispersao-plot');
  ordenados.forEach((p, i) => {
    // Ponto-fora-da-curva: muitas linhas E muito acoplado ao mesmo tempo
    const foraCurva = p.linhas > 0.7 * linhasMax && p.metrica > 0.7 * metricaMax;
    const nome = p.caminho.split('/').pop();
    const el = document.createElement('div');
    el.className = 'scatter-point' + (foraCurva ? ' scatter-point--alerta' : '');
    el.dataset.file = p.caminho.toLowerCase();
    el.style.left = `${5 + 90 * (total === 1 ? 0.5 : i / (total - 1))}%`;
    el.style.top  = `${5 + 85 * (1 - p.linhas / linhasMax)}%`;
    el.innerHTML = `<span>${nome}${foraCurva ? ' ⚠' : ''}</span>`;
    el.title = `${t('mapas.dispersao.linhas', [p.caminho, p.linhas, p.metrica, _dispersaoModo === 'dependencias' ? t('mapas.dispersao.dependencias_min') : t('mapas.dispersao.dependentes_min')])}`;
    plot.appendChild(el);
  });

  // `oninput`/`onclick` (e não addEventListener): a busca é fixa na barra de cima, e cada desenho
  // troca o tratador em vez de empilhar mais um.
  const busca = document.getElementById('dispersao-busca');
  const caixa = document.getElementById('dispersao-sugestoes');
  busca.value = '';
  caixa.classList.add('hidden');
  busca.oninput = e => _dispersaoSugerir(pontos, e.target.value);
  caixa.onclick = e => {
    const b = e.target.closest('[data-caminho]');
    if (b) _dispersaoEscolher(b.dataset.caminho);
  };

  // Passar o mouse faz o mesmo que a busca: apaga os outros e traz o nome do
  // ponto para a frente. Num aglomerado, é a única forma de ler um nome sem
  // saber de antemão o que procurar — e digitar para descobrir o que está ali
  // é justamente o que não dá para fazer.
  //
  // ⚠️ Classe própria (`--dim-hover`), e não a `--dim` da busca: as duas coisas
  // convivem, e reaproveitar a mesma classe faria sair do ponto limpar o filtro
  // que o usuário digitou.
  //
  // ⚠️ Um par de listeners delegado no plot, nunca um por ponto — aqui são
  // centenas de pontos.
  const todosPontos = plot.querySelectorAll('.scatter-point');
  plot.addEventListener('mouseover', e => {
    const alvo = e.target.closest('.scatter-point');
    if (!alvo) return;
    todosPontos.forEach(pt => {
      pt.classList.toggle('scatter-point--foco', pt === alvo);
      pt.classList.toggle('scatter-point--dim-hover', pt !== alvo);
    });
  });
  plot.addEventListener('mouseout', e => {
    const alvo = e.target.closest('.scatter-point');
    // Sair para dentro do próprio ponto (do marcador para o rótulo) não é sair.
    if (!alvo || (e.relatedTarget && alvo.contains(e.relatedTarget))) return;
    todosPontos.forEach(pt => {
      pt.classList.remove('scatter-point--foco', 'scatter-point--dim-hover');
    });
  });

  document.getElementById('dispersao-stat').textContent = t('comum.n_arquivos', [pontos.length]);
}

// Digitar lista até 12 arquivos cujo nome bate (vírgula separa termos; sem acento nem caixa), como
// a Matriz. Não apaga os outros pontos: quem marca é a escolha (`_dispersaoEscolher`).
function _dispersaoSugerir(pontos, texto) {
  const caixa = document.getElementById('dispersao-sugestoes');
  const termos = mdTermos(texto);
  const achados = termos.length
    ? pontos
        .filter(p => termos.some(tt => mdSemAcento(p.caminho.split('/').pop()).includes(tt)))
        .sort((a, b) => a.caminho.localeCompare(b.caminho))
        .slice(0, 12)
    : [];
  if (!achados.length) { caixa.classList.add('hidden'); caixa.innerHTML = ''; return; }
  caixa.innerHTML = achados.map(p => {
    const partes = p.caminho.split('/');
    const nome = partes.pop();
    return `<button type="button" data-caminho="${escapeHtml(p.caminho)}">${escapeHtml(nome)}<small>${escapeHtml(partes.join('/'))}</small></button>`;
  }).join('');
  caixa.classList.remove('hidden');
}

// Marca o ponto escolhido (fica até escolher outro) e rola até ele. Limpa a busca, como a Matriz.
function _dispersaoEscolher(caminho) {
  document.getElementById('dispersao-sugestoes').classList.add('hidden');
  document.getElementById('dispersao-busca').value = '';
  const plot = document.getElementById('dispersao-plot');
  if (!plot) return;
  plot.querySelectorAll('.scatter-point--escolhido').forEach(pt => pt.classList.remove('scatter-point--escolhido'));
  const alvo = [...plot.querySelectorAll('.scatter-point')].find(pt => pt.dataset.file === caminho.toLowerCase());
  if (!alvo) return;
  alvo.classList.add('scatter-point--escolhido');
  alvo.scrollIntoView({ block: 'center', inline: 'center' });
}
