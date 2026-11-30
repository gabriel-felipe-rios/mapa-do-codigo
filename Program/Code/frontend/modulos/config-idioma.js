// ═══════════════════════════════════════ Configurações → Idioma ══
// Escolhe a língua da tela. Markup em `config-idioma-template.js`; os textos
// moram em `Program/Idiomas/Textos/<língua>.json` (ver `idioma.js`).
//
// Clicar numa língua só a marca — a tela inteira troca quando se clica
// «Salvar idioma»: grava `Internal/config/idioma.json` e recarrega a janela,
// porque os templates já montaram as telas com os textos da língua anterior.
//
// A etiqueta de cada língua é calculada, nunca escrita: «idioma original» no
// português; «✓ completo» quando todas as chaves do português estão
// traduzidas; «N% traduzido» nas outras.

let _idiLinguas = [];
let _idiEscolhida = LINGUA_DA_TELA;

function _idiEtiqueta(l) {
  if (l.cod === 'pt-BR') return { texto: t('config.idioma.original'), ok: true };
  if (l.total && l.traduzidas >= l.total) return { texto: t('config.idioma.completo'), ok: true };
  const pct = l.total ? Math.floor(100 * l.traduzidas / l.total) : 0;
  return { texto: t('config.idioma.traduzido_pct', [pct]), ok: false };
}

function _idiDesenharGrade() {
  const grade = document.getElementById('idi-grade');
  if (!grade) return;
  grade.innerHTML = _idiLinguas.map(l => {
    const et = _idiEtiqueta(l);
    // A etiqueta do pt-BR já diz «idioma original»; aqui vai a contagem, igual às outras.
    const sub = t('config.idioma.textos_de', [l.traduzidas, l.total]);
    return `<button type="button" class="idi-op${l.cod === _idiEscolhida ? ' ativa' : ''}" data-cod="${escapeHtml(l.cod)}">
        <span class="idi-cod">${escapeHtml(l.cod)}</span>
        <span><span class="idi-nome">${escapeHtml(l.nome)}</span><span class="idi-sub">${escapeHtml(sub)}</span></span>
        <span class="idi-st${et.ok ? ' ok' : ''}">${escapeHtml(et.texto)}</span>
      </button>`;
  }).join('');
}

async function initConfigIdioma() {
  try {
    const r = await window.pywebview.api.get_idiomas();
    if (r && r.success) {
      _idiLinguas = r.idiomas || [];
      _idiEscolhida = r.atual || LINGUA_DA_TELA;
    }
  } catch (e) { console.error(e); }
  _idiDesenharGrade();

  const grade = document.getElementById('idi-grade');
  if (grade && !grade._wired) {
    grade._wired = true;
    grade.addEventListener('click', ev => {
      const b = ev.target.closest('.idi-op');
      if (!b) return;
      _idiEscolhida = b.dataset.cod;
      _idiDesenharGrade();
    });
  }
  const btn = document.getElementById('btn-save-idioma');
  if (btn && !btn._wired) {
    btn._wired = true;
    btn.addEventListener('click', salvarConfigIdioma);
  }
}

async function salvarConfigIdioma() {
  let r = null;
  try { r = await window.pywebview.api.set_idioma(_idiEscolhida); } catch (e) { r = { success: false, error: String(e) }; }
  if (!r || !r.success) { showToast((r && r.error) || t('config.idioma.nao_salvou'), true); return; }
  // A tela inteira troca: os templates remontam com a língua nova.
  location.reload();
}
