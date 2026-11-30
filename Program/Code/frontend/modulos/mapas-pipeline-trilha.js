// ═══════════════════════ PIPELINE › LEITURAS — LISTA DE CADEIAS ══
// A coluna da esquerda: lista as cadeias e diz o tamanho de cada uma.
//
// Ela existe porque as leituras não cabem em tela com todas as cadeias de uma vez
// (uma cadeia sozinha pode ter mais de cem passos). A lista escolhe qual desenhar;
// «Todas as cadeias» vale nas leituras que sabem desenhar várias — a Sequência
// desenha uma só, e por isso o botão fica apagado quando ela está na frente.
//
// A cor de cada item é a cor da cadeia nas leituras: a lista É a legenda.

function vpCadeiaSelecionada() {
  if (!_vpDados || !_vpDados.cadeias.length) return null;
  return _vpDados.cadeias.find(c => c.id === _vpCadeia) || _vpDados.cadeias[0];
}

// As cadeias que a leitura da vez desenha.
function vpCadeiasEmCena() {
  const todas = _vpDados.cadeias;
  if (_vpLeitura === 'sequencia') return [vpCadeiaSelecionada()];
  // O Quadro por fase sempre mostra todas (as outras ficam apagadas).
  if (_vpLeitura === 'quadro' || _vpCadeia === 'todas') return todas;
  return [vpCadeiaSelecionada()];
}

function vpDesenharTrilha() {
  const trilha = document.getElementById('vp-trilha');
  if (!trilha || !_vpDados) return;
  const umaSo = _vpLeitura === 'sequencia';
  const selecionada = umaSo && _vpCadeia === 'todas' ? vpCadeiaSelecionada().id : _vpCadeia;

  const itens = _vpDados.cadeias.map(c => `
    <div class="pl-trilha-item${c.id === selecionada ? ' sel' : ''}" style="--cor:${vpCorDaCadeia(c)}" data-cadeia="${escapeHtml(c.id)}">
      <div class="n">${c.icone ? escapeHtml(c.icone) + ' ' : ''}${escapeHtml(c.nome)}<span>${c.passos.length}</span></div>
      <div class="r">${escapeHtml(c.resumo)}</div>
    </div>`).join('');

  trilha.innerHTML = `
    <div class="vp-trilha-titulo">${t('comum.cadeias')}</div>
    <div class="pl-trilha-todas${selecionada === 'todas' ? ' sel' : ''}${umaSo ? ' apagada' : ''}" data-cadeia="todas">${t('mapas.pipeline.trilha.todas_as_cadeias')}</div>
    ${itens}`;
}

// Delegação num listener só: a lista é remontada a cada desenho, e ligar item por
// item empilharia listeners a cada troca de leitura.
function vpLigarTrilha() {
  const trilha = document.getElementById('vp-trilha');
  if (!trilha) return;
  trilha.addEventListener('click', evento => {
    const item = evento.target.closest('[data-cadeia]');
    if (!item) return;
    if (_vpLeitura === 'sequencia' && item.dataset.cadeia === 'todas') return;
    _vpCadeia = item.dataset.cadeia;
    vpDesenhar();
  });
}
