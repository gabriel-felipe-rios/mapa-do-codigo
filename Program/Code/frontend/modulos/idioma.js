// ═══════════════════════════════════════════════ IDIOMA: os textos da tela ══
// Todo texto que aparece na tela vem daqui, por chave: `t('botao.salvar')`.
// O texto mora em `Program/Idiomas/Textos/<língua>.json` — nunca no código
// (regra «Texto de tela nunca se escreve no código», D32).
//
// De onde vêm os textos: `backend/modulos/idioma.py` grava, ao abrir o
// programa e ao trocar a língua, `Program/Internal/cache/idioma/textos-da-tela.js`
// com o dicionário da língua escolhida JÁ MESCLADO por cima do português. O
// `index.html` carrega esse arquivo antes deste. Por isso `t()` responde na
// hora, no carregamento dos `*-template.js`, sem esperar a ponte — que só
// fica pronta depois (`pywebviewready`).
//
// ⚠️ Chave que não existe nem no português volta como `[chave]`: o erro tem
// de aparecer na tela, não sumir.
//
// Valores: `t('x.y', [n, nome])` troca `{0}`, `{1}`…; `t('x.y', {n: 3})`
// troca `{n}`.
const TEXTOS_DA_TELA = window.TEXTOS_DA_TELA || {};
const LINGUA_DA_TELA = window.LINGUA_DA_TELA || 'pt-BR';
// A língua da página acompanha a da tela (hifenização, leitor de tela, corretor).
document.documentElement.lang = LINGUA_DA_TELA;

function t(chave, valores) {
  if (!Object.prototype.hasOwnProperty.call(TEXTOS_DA_TELA, chave)) return '[' + chave + ']';
  let s = TEXTOS_DA_TELA[chave];
  if (valores == null) return s;
  if (Array.isArray(valores)) {
    return s.replace(/\{(\d+)\}/g, (m, i) => (+i < valores.length ? String(valores[+i]) : m));
  }
  return s.replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(valores, k) ? String(valores[k]) : m));
}

// O sufixo de plural que alguns textos recebem num `{n}` («rotina{1}»): vem da
// própria língua (`comum.sufixo_plural`) — «s» em português, inglês, espanhol e
// francês; vazio onde a palavra não muda assim (alemão, italiano, japonês,
// chinês, coreano), e nessas línguas o texto é escrito sem depender dele.
// `maisDeUm` = o plural só a partir de 2 (o «0» fica no singular).
function tPlural(n, maisDeUm) {
  const plural = maisDeUm ? n > 1 : n !== 1;
  return plural ? t('comum.sufixo_plural') : '';
}

// Os textos já chegaram quando este arquivo roda; existe para quem precisar
// esperar por eles sem saber disso.
function aoCarregarTextos(fn) { fn(); }

// A marcação fixa do `index.html` leva a chave num atributo e o texto em
// português dentro (que vale se este arquivo faltar):
//   data-t="chave"            → o texto do elemento
//   data-t-title="chave"      → title     · data-t-placeholder → placeholder
//   data-t-aria-label="chave" → aria-label
//   data-t-data-taborder-label / -dica → o título e a dica da barra em Configurações › Ordem das abas
function traduzirMarcacao(raiz) {
  (raiz || document).querySelectorAll('[data-t]').forEach(el => {
    el.innerHTML = t(el.dataset.t);
  });
  for (const attr of ['title', 'placeholder', 'aria-label', 'data-taborder-label', 'data-taborder-dica']) {
    (raiz || document).querySelectorAll(`[data-t-${attr}]`).forEach(el => {
      el.setAttribute(attr, t(el.getAttribute(`data-t-${attr}`)));
    });
  }
}

traduzirMarcacao(document);
