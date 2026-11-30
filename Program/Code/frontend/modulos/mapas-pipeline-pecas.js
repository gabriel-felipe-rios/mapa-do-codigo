// ═══════════════════ PIPELINE › LEITURAS — PEÇAS COMUNS ÀS LEITURAS ══
// O arquivo com ícone e o cabeçalho de cadeia. Ficam fora das leituras porque
// são as MESMAS peças nas cinco: se cada leitura tivesse a sua, o nome de
// arquivo teria cinco aparências para a mesma coisa.

// O arquivo: ícone do tipo (de `icones.js`) e o nome. O caminho inteiro vai no
// `title`, e `data-arquivo` é o que o filtro «Filtrar arquivo…» acende e apaga.
function vpArq(arquivo) {
  const nome = vpNomeBase(arquivo);
  return `<span class="vp-arq" data-arquivo="${escapeHtml(arquivo)}" title="${escapeHtml(arquivo)}">`
    + `${iconeHTML(nome, false, '📄')}<b>${escapeHtml(nome)}</b></span>`;
}

// O cabeçalho de uma cadeia: nome, resumo, a que área e bloco ela pertence (com o
// que cada um faz) e os números dela.
function vpCabCadeia(cadeia) {
  const bloco = _vpDados.blocos.find(b => b.id === cadeia.bloco) || null;
  const area = bloco ? _vpDados.areas.find(a => a.id === bloco.area) || null : null;
  const fases = vpFasesDe(cadeia);
  const onde = area && bloco
    ? `<div class="pl-desc"><b>${escapeHtml(area.nome)}:</b> ${escapeHtml(area.descricao)} <b>${escapeHtml(bloco.nome)}:</b> ${escapeHtml(bloco.descricao)}</div>`
    : '';
  const chips = [
    area && bloco ? `<span class="pl-chip">${escapeHtml(area.nome)} › ${escapeHtml(bloco.nome)}</span>` : '',
    cadeia.gatilho ? `<span class="pl-chip">${t('mapas.pipeline.pecas.disparada_por', [escapeHtml(cadeia.gatilho)])}</span>` : '',
    cadeia.comeca ? `<span class="pl-chip">${t('mapas.pipeline.pecas.comeca_em', [escapeHtml(vpNomeBase(cadeia.comeca))])}</span>` : '',
    `<span class="pl-chip">${t('comum.n_passos', ['<b>' + cadeia.passos.length + '</b>'])}</span>`,
    fases.length ? `<span class="pl-chip">${t('mapas.pipeline.pecas.fases', [fases[0], fases[fases.length - 1]])}</span>` : '',
  ].join('');
  return `<div class="pl-ch-cab" style="--cor:${vpCorDaCadeia(cadeia)}">
      <div class="t"><i></i>${cadeia.icone ? escapeHtml(cadeia.icone) + ' ' : ''}${escapeHtml(cadeia.nome)}</div>
      <div class="r">${escapeHtml(cadeia.resumo)}</div>
      ${onde}
      <div class="m">${chips}</div>
    </div>`;
}
