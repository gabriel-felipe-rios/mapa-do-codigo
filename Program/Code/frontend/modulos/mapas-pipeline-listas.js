// ═══════════ PIPELINE › LEITURAS — TRILHO NUMERADO, CADEIAS E QUADRO ══
// Três das cinco leituras (a Sequência tem o arquivo dela, e o Markdown também).
// Moram juntas porque as três são listas sobre o mesmo dado e dividem as peças de
// `-pecas.js`: separá-las em três arquivos de cinquenta linhas só espalharia o
// vocabulário.
//
// Todas leem `_vpDados`, o `_niveis.json` que a rotina Pipeline gravou. Nenhuma
// pede dado novo (P4).

// ── Trilho numerado ──────────────────────────────────────────────────────────
// Cada passo com a função, a frase que a rotina Pipeline escreveu e os dois
// arquivos: de onde sai e para onde vai. Agrupado por fase.
function vpLeituraTrilho(cadeias) {
  return cadeias.map(cadeia => {
    const fases = vpFasesDe(cadeia).map(fase => {
      const passos = cadeia.passos.filter(p => p.fase === fase);
      const cartoes = passos.map(p => `
        <div class="tr-passo">
          <div class="tr-no">${p.n}</div>
          <div class="tr-card">
            <div class="tr-via">${escapeHtml(p.via)}</div>
            ${p.frase ? `<div class="tr-frase">${escapeHtml(p.frase)}</div>` : ''}
            <div class="tr-liga">${vpArq(p.de)}<span class="tr-seta">→</span>${vpArq(p.para)}</div>
          </div>
        </div>`).join('');
      return `<div class="tr-fase"><div class="tr-fase-t"><b>${t('mapas.pipeline.listas.fase', [fase])}</b><span>${t(passos.length > 1 ? 'comum.n_passos' : 'comum.1_passo', [passos.length])}</span></div>${cartoes}</div>`;
    }).join('');
    return `${vpCabCadeia(cadeia)}<div class="tr-trilho" style="--cor:${vpCorDaCadeia(cadeia)}">${fases}</div>`;
  }).join('<div class="tr-sep"></div>');
}

// ── Cadeias ──────────────────────────────────────────────────────────────────
// Uma ficha por cadeia: o que a dispara, onde ela começa e, na ordem, cada arquivo
// com o que ele faz. A frase do arquivo é a primeira da Síntese da Documentação
// Técnica dele, ou — se ainda não tem — a que a rotina montou por molde.
function vpLeituraCadeias(cadeias) {
  return cadeias.map(cadeia => {
    const quando = cadeia.gatilho || cadeia.comeca
      ? `<div class="ca-quando">${t('mapas.pipeline.listas.comeca_quando', [escapeHtml(cadeia.gatilho || '—'), cadeia.comeca ? `${t('mapas.pipeline.listas.em', [escapeHtml(vpNomeBase(cadeia.comeca))])}` : ''])}</div>`
      : '';
    const itens = cadeia.arquivos.map((a, i) => `
      <div class="ca-item">
        <div class="ca-num">${i + 1}</div>
        <div class="ca-corpo">
          <div class="ca-arq">${vpArq(a.arquivo)}<span>${escapeHtml(vpPastaDe(a.arquivo))}/</span></div>
          <div class="ca-desc">${escapeHtml(a.descricao)}</div>
        </div>
      </div>`).join('');
    return `${vpCabCadeia(cadeia)}<div class="ca-hist" style="--cor:${vpCorDaCadeia(cadeia)}">${quando}${itens}</div>`;
  }).join('<div class="ca-sep"></div>');
}

// ── Quadro por fase ──────────────────────────────────────────────────────────
// Colunas por fase, com os passos de TODAS as cadeias juntos; a cor da borda diz de
// qual cadeia é. Com uma cadeia escolhida na lista, as outras ficam apagadas — e
// não somem, para a coluna continuar mostrando o que acontece ao mesmo tempo.
function vpLeituraQuadro(cadeias) {
  const fases = vpTodasAsFases(cadeias);
  const colunas = fases.map(fase => {
    const cartoes = cadeias.flatMap(cadeia => cadeia.passos
      .filter(p => p.fase === fase)
      .map(p => `
        <div class="pl-qcard${_vpCadeia !== 'todas' && _vpCadeia !== cadeia.id ? ' dim' : ''}" style="--cor:${vpCorDaCadeia(cadeia)}"
             data-arquivo="${escapeHtml(p.de)}">
          <div class="via">${escapeHtml(p.via)}</div>
          ${p.frase ? `<div class="frase">${escapeHtml(p.frase)}</div>` : ''}
          <small>${escapeHtml(vpNomeBase(p.de))} → ${escapeHtml(vpNomeBase(p.para))}</small>
        </div>`));
    return `<div class="pl-qcol"><h4><span>${t('mapas.pipeline.listas.fase', [fase])}</span><span>${cartoes.length}</span></h4>${cartoes.join('')}</div>`;
  }).join('');
  return `<div class="pl-quadro" style="--n:${fases.length}">${colunas}</div>`;
}
