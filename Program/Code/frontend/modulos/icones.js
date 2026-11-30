// ══════════════════════════════════════════════════════════════════ ÍCONES ══
// Único lugar que transforma um nome de arquivo ou de pasta no caminho de um
// SVG. O pacote é `Program/Assets/icons/` — `mapa.json` mais as pastas
// `arquivos/` e `pastas/`. Quem desenha lista chama daqui e não monta caminho
// por conta própria.
//
// O `mapa.json` não é lido por `fetch()` (o programa roda por `file://`, e ali
// a chamada é bloqueada): o backend o entrega em `load_mapa_icones`, no boot.
// O SVG entra por `<img src>`, então o CSS não alcança o interior dele — nada
// de `fill` ou `filter`. Todo ícone tem `onerror` voltando ao emoji: ícone que
// falta vira emoji, nunca imagem quebrada.

// A pasta dos SVGs, relativa ao `index.html`.
let iconesBase = '../../Assets/icons';
// Os ícones que o usuário trouxe (valor `@nome` no mapa somado): relativo ao
// `index.html` (`Program/Code/frontend/`): sobe até a raiz, onde mora `User data/`.
let iconesDoUsuario = '../../../User data/Assets';

/** A chave de um nome de pasta, segundo os dois interruptores (D4, D22). A
 *  mesma de `configuracoes.py::chave_de_pasta_para_icone`. */
function _iconesChavePasta(nome, opcoes) {
  let k = String(nome || '').trim();
  const o = opcoes || {};
  if (o.ignorar_maiusculas !== false) k = k.toLowerCase();
  if (o.ignorar_acentos !== false) k = k.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return k;
}

// O índice das chaves de pasta normalizadas — montado uma vez por mapa.
let _iconesIndicePastas = null;
let _iconesIndiceDe = null;
function _iconesPastasNormalizadas(mapa) {
  if (_iconesIndiceDe !== mapa) {
    _iconesIndiceDe = mapa;
    _iconesIndicePastas = {};
    for (const [k, v] of Object.entries(mapa.pastas || {})) {
      const n = _iconesChavePasta(k, mapa.opcoes);
      if (!(n in _iconesIndicePastas)) _iconesIndicePastas[n] = v;
    }
  }
  return _iconesIndicePastas;
}

// ── O desenho ───────────────────────────────────────────────────────────

/** Devolve o caminho do SVG, ou `null` quando a lista deve usar o emoji
 *  (o mapa não chegou, ou está torto). */
function iconePara(nome, ehPasta) {
  const mapa = (typeof mapaIcones === 'object' && mapaIcones) || null;
  if (!mapa || !mapa.padrao || !iconesBase) return null;

  const limpo = String(nome || '').trim();
  let tabela, padrao, subpasta, chave;

  if (ehPasta) {
    // Pasta: a chave é o nome inteiro. Não há regra de nome composto.
    tabela = _iconesPastasNormalizadas(mapa);
    padrao = mapa.padrao.pasta;
    subpasta = 'pastas';
    chave = _iconesChavePasta(limpo, mapa.opcoes);
  } else {
    // Arquivo: a chave é só o que vem depois do ÚLTIMO ponto. Extensão
    // composta não existe aqui — `algo.test.js` usa o ícone de `.js`.
    tabela = mapa.extensoes || {};
    padrao = mapa.padrao.arquivo;
    subpasta = 'arquivos';
    // Ponto na primeira posição é `.gitignore`: nome oculto, não extensão.
    const ponto = limpo.lastIndexOf('.');
    chave = ponto > 0 ? limpo.slice(ponto + 1).toLowerCase() : '';
  }

  const alvo = tabela[chave] || padrao;
  if (!alvo) return null;
  if (alvo.startsWith('@')) return `${iconesDoUsuario}/${encodeURIComponent(alvo.slice(1))}`;
  return `${iconesBase}/${subpasta}/${encodeURIComponent(alvo)}.svg`;
}

/** Pinta o ícone dentro de um `<span>` já existente. Para quem monta a linha
 *  com `createElement` — a maioria dos casos. */
function pintarIcone(span, nome, ehPasta, emojiReserva) {
  if (!span) return;
  // A marca de DE QUE NOME é este ícone — é por ela que `repintarIconesNaTela`
  // acha e repinta o span depois, sem redesenhar a lista.
  span.dataset.iconeNome = nome ?? '';
  span.dataset.iconePasta = ehPasta ? '1' : '';
  span.dataset.iconeEmoji = emojiReserva;
  const caminho = iconePara(nome, ehPasta);
  if (!caminho) {
    span.textContent = emojiReserva;
    return;
  }
  span.textContent = '';
  const img = document.createElement('img');
  img.className = 'icone-svg';
  img.alt = '';
  // O `onerror` precisa estar registrado ANTES do `src`: com o arquivo em
  // cache o erro dispara na hora, e um listener posto depois já perdeu o evento.
  img.onerror = () => { span.textContent = emojiReserva; };
  img.src = caminho;
  span.appendChild(img);
}

/** A mesma coisa, devolvendo texto HTML em vez de elemento. Só para os dois
 *  pontos que montam a linha inteira por `innerHTML` (`contexto.js` e
 *  `remover.js`), onde não há elemento para receber `pintarIcone`.
 *  Aqui o `onerror` vai inline no atributo — fora dele o fallback se perderia.
 *
 *  Sai embrulhado num `span.icone-slot` com a mesma marca de `pintarIcone`,
 *  para `repintarIconesNaTela` também achar estes. O `onerror` troca só o
 *  `<img>`: o emoji fica dentro do slot, e o slot continua achável. */
function iconeHTML(nome, ehPasta, emojiReserva) {
  const caminho = iconePara(nome, ehPasta);
  const miolo = caminho
    ? `<img class="icone-svg" alt="" src="${escapeHtml(caminho)}"`
      + ` data-emoji="${escapeHtml(emojiReserva)}"`
      + ` onerror="this.outerHTML=this.dataset.emoji">`
    : emojiReserva;
  return `<span class="icone-slot" data-icone-nome="${escapeHtml(nome ?? '')}"`
       + ` data-icone-pasta="${ehPasta ? '1' : ''}"`
       + ` data-icone-emoji="${escapeHtml(emojiReserva)}">${miolo}</span>`;
}

/** Repinta, no lugar, todo ícone que está na tela — sem redesenhar as
 *  listas, então rolagem e pastas abertas ficam como estão. Chamada por
 *  `app.js`, quando o mapa chega do backend. */
function repintarIconesNaTela() {
  document.querySelectorAll('[data-icone-nome]').forEach(el =>
    pintarIcone(el, el.dataset.iconeNome, el.dataset.iconePasta === '1', el.dataset.iconeEmoji));
}
