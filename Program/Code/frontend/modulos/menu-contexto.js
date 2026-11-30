// ══════════════════════════════════ COMPONENTE: MENU DE CONTEXTO ══
// O menu que abre no botão direito, posicionado no cursor. Compartilhado: a
// próxima tela que precisar não deve escrever o segundo.
//
// ⚠️ CLASSE PRÓPRIA (`.menu-ctx`), E NÃO `.dropdown-menu`. Há um ouvinte global
// em `app.js:81` que esconde TODO `.dropdown-menu` a cada clique no documento.
// Reusar aquela classe daria o "fechar ao clicar fora" de graça e cobraria caro:
// o menu fecharia antes de o clique no próprio item ser processado. Com classe
// própria, o ouvinte global não o alcança — e este componente instala os
// fechadores dele, que é o que permite tratar o clique de dentro.
//
// ⚠️ TODO OUVINTE QUE ELE INSTALA, ELE REMOVE. Um `document.addEventListener`
// esquecido a cada abertura é o defeito clássico deste componente: depois de
// cinquenta menus a página fica com cinquenta ouvintes de rolagem e engasga.
// `_mctxFechar` é o único caminho de saída, e ele desfaz tudo.

let _mctxAberto = null;      // { elemento, desligar, aoFechar }

function _mctxFechar() {
  if (!_mctxAberto) return;
  const { elemento, desligar, aoFechar } = _mctxAberto;
  _mctxAberto = null;        // antes de tudo: `aoFechar` pode reabrir o menu
  desligar();
  elemento.remove();
  if (aoFechar) aoFechar();
}

function _mctxLinha(item) {
  if (item.separador) {
    const hr = document.createElement('div');
    hr.className = 'menu-ctx-sep';
    return hr;
  }
  if (item.grupo) {
    const g = document.createElement('div');
    g.className = 'menu-ctx-grupo';
    g.textContent = item.grupo;
    return g;
  }
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'menu-ctx-item'
    + (item.perigo ? ' menu-ctx-perigo' : '')
    + (item.ativo === false ? ' menu-ctx-inerte' : '');
  b.disabled = item.ativo === false;
  // `title` no item desabilitado é obrigatório: um item cinza sem explicação
  // não ensina nada. Quem não se aplica ao alvo não entra na lista — cinza é
  // só para "se aplica, mas não agora".
  if (item.motivo) b.title = item.motivo;
  b.innerHTML = `<span class="menu-ctx-icone">${item.icone ? escapeHtml(item.icone) : ''}</span>`
    + `<span class="menu-ctx-rotulo">${escapeHtml(item.rotulo)}</span>`
    + `<span class="menu-ctx-atalho">${item.atalho ? escapeHtml(item.atalho) : ''}</span>`;
  if (item.ativo !== false) {
    b.addEventListener('click', () => {
      _mctxFechar();
      // Depois de fechar: a ação pode abrir um modal, e o menu por cima dele
      // ficaria preso.
      if (item.fazer) item.fazer();
    });
  }
  return b;
}

// eslint-disable-next-line no-unused-vars
function abrirMenuDeContexto({ x, y, itens, aoFechar, ponto, contexto }) {
  _mctxFechar();
  // ⚠️ A LISTA VAZIA NÃO ABRE MENU. A guarda mora aqui, e o chamador pode
  // chamar sempre.
  const linhas = (itens || []).filter(Boolean);
  if (!linhas.length) return null;

  const el = document.createElement('div');
  el.className = 'menu-ctx';
  linhas.forEach((i) => { if (i) el.appendChild(_mctxLinha(i)); });

  // ⚠️ Medir ANTES de mostrar. Anexar visível e corrigir a posição depois faz o
  // menu piscar no canto errado — dá para ver, e parece defeito.
  el.style.visibility = 'hidden';
  document.body.appendChild(el);
  const { width, height } = el.getBoundingClientRect();
  const margem = 8;
  let esq = x;
  let topo = y;
  // Perto da borda, o menu VIRA para o outro lado do cursor em vez de só
  // encostar: encostado, ele cobriria justamente o item clicado.
  if (esq + width > window.innerWidth - margem) esq = Math.max(margem, x - width);
  if (topo + height > window.innerHeight - margem) topo = Math.max(margem, y - height);
  el.style.left = `${esq}px`;
  el.style.top = `${topo}px`;
  el.style.visibility = 'visible';

  // Os fechadores. `capture: true` no pointerdown e no scroll para chegarem
  // antes de quem estiver ouvindo dentro da tela.
  const foraDoMenu = (e) => { if (!el.contains(e.target)) _mctxFechar(); };
  const naTecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); _mctxFechar(); } };
  const noScroll = () => _mctxFechar();
  // Segundo botão direito reposiciona em vez de empilhar dois menus.
  const noContexto = (e) => { if (!el.contains(e.target)) _mctxFechar(); };

  document.addEventListener('pointerdown', foraDoMenu, true);
  document.addEventListener('keydown', naTecla);
  document.addEventListener('scroll', noScroll, true);
  document.addEventListener('contextmenu', noContexto, true);
  window.addEventListener('resize', noScroll);
  window.addEventListener('blur', noScroll);

  _mctxAberto = {
    elemento: el,
    aoFechar,
    desligar() {
      document.removeEventListener('pointerdown', foraDoMenu, true);
      document.removeEventListener('keydown', naTecla);
      document.removeEventListener('scroll', noScroll, true);
      document.removeEventListener('contextmenu', noContexto, true);
      window.removeEventListener('resize', noScroll);
      window.removeEventListener('blur', noScroll);
    },
  };
  return { fechar: _mctxFechar };
}
