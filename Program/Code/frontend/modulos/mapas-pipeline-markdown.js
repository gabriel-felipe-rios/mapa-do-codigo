// ══════════════════ VISUALIZAR PIPELINE — LEITURA "MARKDOWN" ══
// A quinta leitura: o `pipeline.md` como está no disco. É a origem das outras
// quatro, e é por isso que ela continua existindo mesmo depois de a tela ficar
// gráfica — quando o desenho não bate com o que se esperava, o arquivo é onde
// se confere.
//
// Era um `<pre>` cru. Ganhou a barra com o caminho e o tamanho, a numeração de
// linha e o botão de copiar. O realce é mínimo de propósito: título, citação
// (os avisos do agente), caminho de arquivo e o "por onde". Não é um
// renderizador de Markdown — é o arquivo cru, legível.

// É a ÚNICA leitura que não vem do `_niveis.json`: o texto é lido do mesmo montador
// que a rotina usa para escrever o arquivo, e só quando esta leitura abre.
async function vpMontarMarkdown() {
  if (_vpMarkdown === null) {
    const projeto = currentProject;
    const r = await window.pywebview.api.get_visualizar_pipeline_result(projeto);
    if (projeto !== currentProject) return;
    _vpMarkdown = r.success
      ? { texto: r.markdown || '', passos: r.passos || 0 }
      : { texto: '', passos: 0, erro: r.error };
  }
  const linhas = String(_vpMarkdown.texto).split('\n');
  document.getElementById('vp-md-caminho').textContent =
    'Automação/Rotinas/Pipeline/pipeline.md';
  document.getElementById('vp-md-tamanho').textContent =
    `${t('mapas.pipeline.markdown.passos_linhas', [_vpMarkdown.passos, linhas.length])}`;
  document.getElementById('vp-md-gutter').innerHTML = linhas.map((_, i) => i + 1).join('<br>');
  document.getElementById('vp-md-texto').innerHTML = _vpMarkdown.erro
    ? escapeHtml(_vpMarkdown.erro)
    : linhas.map(vpRealcarLinha).join('\n');
}

// Realce mínimo: título, citação (os avisos do agente), caminho de arquivo e o
// "por onde". Não é um renderizador de Markdown — é o arquivo cru, legível.
function vpRealcarLinha(linha) {
  let texto = escapeHtml(linha)
    .replace(/`([^`]*)`/g, '<span class="vp-md-arq">`$1`</span>')
    .replace(/\*\*via\*\*/g, '<span class="vp-md-via">**via**</span>');
  if (linha.startsWith('#')) return `<span class="vp-md-h">${texto}</span>`;
  if (linha.startsWith('&gt;') || linha.startsWith('>')) return `<span class="vp-md-cmt">${texto}</span>`;
  return texto || '&nbsp;';
}

function vpCopiarMarkdown() {
  if (!_vpMarkdown || !_vpMarkdown.texto) return;
  navigator.clipboard.writeText(_vpMarkdown.texto)
    .then(() => showToast(t('mapas.pipeline.markdown.pipeline_md_copiado')));
}
