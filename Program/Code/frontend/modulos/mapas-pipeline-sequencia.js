// ═══════════════════ PIPELINE › LEITURAS — LEITURA «SEQUÊNCIA» ══
// Quem chama quem, e em que ordem: uma linha por passo, com o arquivo que chama,
// a função (o texto sobre a seta), o arquivo chamado e a frase do que acontece.
//
// Desenha UMA cadeia por vez — a escolhida na lista; com «Todas as cadeias», a
// primeira. Uma chamada de um arquivo para ele mesmo aparece como retorno ao
// próprio arquivo, e não como seta para lugar nenhum.

function vpLeituraSequencia(cadeia) {
  const linhas = cadeia.passos.map(p => {
    const proprio = p.de === p.para;
    return `
      <div class="sq-linha">
        <div class="sq-n">${p.n}</div>
        <div class="sq-ator">${vpArq(p.de)}</div>
        <div class="sq-meio">
          <div class="sq-via">${escapeHtml(p.via)}</div>
          <div class="sq-seta${proprio ? ' eu' : ''}">${proprio ? t('mapas.pipeline.sequencia.o_proprio_arquivo') : ''}</div>
        </div>
        <div class="sq-ator">${vpArq(p.para)}</div>
        ${p.frase ? `<div class="sq-frase">${escapeHtml(p.frase)}</div>` : ''}
      </div>`;
  }).join('');
  return `${vpCabCadeia(cadeia)}<div class="sq-lista" style="--cor:${vpCorDaCadeia(cadeia)}">${linhas}</div>`;
}
