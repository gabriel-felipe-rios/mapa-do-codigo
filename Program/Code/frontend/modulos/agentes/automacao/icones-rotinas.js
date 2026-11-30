// ══════════════════════════════════════════ AUTOMAÇÃO: ÍCONES DAS ROTINAS ══
// Um ícone SVG por rotina (e os dois selos de Tipo), no lugar dos emojis —
// «um ícone de verdade, em vez de ser um emoji, né? Porque aí fica mais
// profissional» (D145). Traço simples, cor herdada do texto (`currentColor`).
//
// Os desenhos são arquivos em `Program/Assets/ui-icons/` (um `.svg` por id) —
// são os ícones da INTERFACE do programa, à parte do pacote de ícones de
// arquivo e pasta (`Program/Assets/icons/`). O programa roda por `file://` e
// não lê arquivo com `fetch`: o backend os entrega em `load_icones_interface`,
// no boot, e o SVG entra inline (é o que deixa `currentColor` funcionar).
//
// Quem usa: Acionamentos (linhas e selos), Visualizar (nó de cada rotina) e
// Explicações (primeira coluna).
//
// ⚠️ Script clássico: `ICONES_INTERFACE`, `rotinaIconeSvg` e
// `rotinaIconesPintar` são globais. Carrega antes de `acionamentos-template.js`.

// id → texto do `.svg`; vazio até o boot trazer do backend.
let ICONES_INTERFACE = {};

// O SVG de uma rotina. Id sem arquivo (ou boot ainda não chegou) devolve '' —
// o chamador mostra só o nome, em vez de um ícone errado.
function rotinaIconeSvg(id, tam = 18) {
  const svg = ICONES_INTERFACE[id];
  if (!svg) return '';
  return svg.replace(/ width="\d+" height="\d+"/, ` width="${tam}" height="${tam}"`)
            .replace('<svg ', '<svg aria-hidden="true" ');
}

// Pinta todo `[data-icone-rotina]` dentro de `raiz`. O tamanho vem de
// `data-icone-tam` (padrão 18).
function rotinaIconesPintar(raiz) {
  if (!raiz) return;
  raiz.querySelectorAll('[data-icone-rotina]').forEach(el => {
    el.innerHTML = rotinaIconeSvg(el.dataset.iconeRotina, +el.dataset.iconeTam || 18);
  });
}

// Chamada pelo boot (`app.js`) quando os arquivos chegam.
function iconesInterfaceReceber(mapa) {
  ICONES_INTERFACE = mapa || {};
  rotinaIconesPintar(document);
}
