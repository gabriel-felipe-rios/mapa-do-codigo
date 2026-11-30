// ══════════════════════════════════════════════════════ AJUDA DA ABA (ⓘ) ══
// O texto que explica uma tela — o que ela mostra, como ler — não fica solto no
// topo ocupando espaço: vira um botão ⓘ que abre um balão. Padrão de TODA aba de
// Mapas e de Análise (ver Padrões de interface › Componentes › Botão de ajuda).
//
// Uso no markup: `<button class="ajuda-btn" type="button" data-ajuda="texto"
// data-icone-rotina="info" data-icone-tam="20"></button>`. Para texto que muda com
// a tela, troque o `data-ajuda` (ou chame `ajudaDefinir`): o balão lê na hora do clique.
// O desenho do ícone é o `info.svg` de `Program/Assets/ui-icons/`; como os botões nascem
// em qualquer momento, um observador pinta os que ainda estão vazios.

const AJUDA_ICONE = 'info';

function ajudaBotaoHtml(texto, atributos = '', classe = '') {
  return `<button class="ajuda-btn${classe ? ' ' + classe : ''}" type="button" ${atributos} data-ajuda="${String(texto || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`
    + ` data-icone-rotina="${AJUDA_ICONE}" data-icone-tam="20" title="${t('comum.o_que_e_isto')}" aria-label="${t('comum.o_que_e_isto')}"></button>`;
}

function ajudaDefinir(botao, texto, aviso = '') {
  if (!botao) return;
  botao.dataset.ajuda = texto || '';
  botao.dataset.ajudaAviso = aviso || '';
  botao.classList.toggle('com-aviso', !!aviso);
  botao.classList.toggle('hidden', !texto && !aviso);
}

let _ajudaPop = null;
let _ajudaDono = null;

function _ajudaFechar() {
  if (_ajudaPop) _ajudaPop.remove();
  _ajudaPop = null; _ajudaDono = null;
}

function _ajudaAbrir(botao) {
  _ajudaFechar();
  const texto = botao.dataset.ajuda || '';
  const aviso = botao.dataset.ajudaAviso || '';
  if (!texto && !aviso) return;
  const pop = document.createElement('div');
  pop.className = 'ajuda-pop';
  if (texto) { const p = document.createElement('div'); p.textContent = texto; pop.appendChild(p); }
  // O aviso (o que ficou de fora, o que não é certo) vai em amarelo, abaixo do texto.
  if (aviso) { const a = document.createElement('div'); a.className = 'ajuda-pop-aviso'; a.textContent = aviso; pop.appendChild(a); }
  document.body.appendChild(pop);
  const b = botao.getBoundingClientRect();
  const larg = Math.min(pop.offsetWidth, window.innerWidth - 24);
  pop.style.left = Math.max(12, Math.min(b.left, window.innerWidth - larg - 12)) + 'px';
  const abaixo = b.bottom + 6;
  pop.style.top = (abaixo + pop.offsetHeight > window.innerHeight - 12
    ? Math.max(12, b.top - pop.offsetHeight - 6) : abaixo) + 'px';
  _ajudaPop = pop; _ajudaDono = botao;
}

document.addEventListener('click', ev => {
  const botao = ev.target.closest && ev.target.closest('.ajuda-btn');
  if (botao) {
    ev.preventDefault();
    if (_ajudaDono === botao) _ajudaFechar(); else _ajudaAbrir(botao);
    return;
  }
  // Clique fora fecha — conferido pelo caminho do evento, não por `contains`: o balão pode
  // sair do DOM no meio do clique (Padrões › Regras: Clique-fora confere composedPath).
  if (_ajudaPop && !ev.composedPath().includes(_ajudaPop)) _ajudaFechar();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') _ajudaFechar(); });

// Pinta o ícone dos botões que nasceram depois do boot (cada tela monta o seu markup quando abre).
let _ajudaPintando = false;
function _ajudaPintar() {
  _ajudaPintando = false;
  const vazios = [...document.querySelectorAll('.ajuda-btn[data-icone-rotina]')].filter(b => !b.firstChild);
  if (vazios.length && typeof rotinaIconeSvg === 'function') {
    vazios.forEach(b => { b.innerHTML = rotinaIconeSvg(b.dataset.iconeRotina, +b.dataset.iconeTam || 20); });
  }
}
new MutationObserver(() => {
  if (_ajudaPintando) return;
  _ajudaPintando = true;
  requestAnimationFrame(_ajudaPintar);
}).observe(document.documentElement, { childList: true, subtree: true });
