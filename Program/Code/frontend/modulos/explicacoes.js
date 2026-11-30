// ═══════════════════════════════════════════════════ ABA: EXPLICAÇÕES ══
// A lógica da aba (o markup mora em `explicacoes-template.js`). Ela não depende
// de projeto aberto: tudo aqui é explicação do programa.
//
// As sub-abas usam a marcação `.agentes-subtab-btn` e o mesmo ligador da
// Automação (`_wireSubtabBar`, em `agentes/execucao/rotinas.js`), com o escopo
// desta aba — as duas barras não apagam o estado uma da outra.
//
// Cada sub-aba monta na primeira vez que abre:
//   Automação       `initReferenciaTab` (agentes/referencia.js) — a mesma tela
//                   que morava em Automação › Explicações;
//   Linguagens      `explicacoesDesenharLinguagens` (explicacoes-linguagens.js);
//   Não é código    `explicacoesDesenharNaoCodigo` (o mesmo arquivo);
//   Como adicionar  `cadMontarPainel` (explicacoes-como-adicionar.js), que relê
//                   `Program/Idiomas/` a cada abertura.
//   MCP             `mcpMontarExplicacao` (mcp-explica.js), que preenche
//                   `#mcp-funciona` e pede a `mcp-ferramentas.js` as outras duas.
//                   Os três contêineres guardam os ids que tinham na aba MCP, de
//                   onde vieram (discussão «Ícones de arquivo e de pasta», D15).
//
// Ciclo da Automação, Tratamento e Proteção de arquivo grande e IA local são
// HTML fixo, montado no template: não passam por aqui.

function _explicacoesDespachar(id) {
  if (id === 'explicacoes-automacao' && typeof initReferenciaTab === 'function') initReferenciaTab();
  if (id === 'explicacoes-linguagens') explicacoesDesenharLinguagens();
  if (id === 'explicacoes-nao-codigo') explicacoesDesenharNaoCodigo();
  if (id === 'explicacoes-mcp' && typeof mcpMontarExplicacao === 'function') mcpMontarExplicacao();
  if (id === 'explicacoes-como-adicionar' && typeof cadMontarPainel === 'function') cadMontarPainel();
}

// Chamada a cada clique na aba Explicações (projetos.js). Liga a barra uma vez
// só (o ligador marca cada botão) e redesenha a sub-aba que está aberta.
// Explicações › MCP: a barra Como funciona · Ferramentas · Partes. Faz o que
// `_mcpClique` fazia na aba MCP antes de a explicação mudar para cá.
function _explicacoesMcpTrocar(nome) {
  document.querySelectorAll('#explicacoes-mcp-toggle .mapa-toggle-btn')
    .forEach(b => b.classList.toggle('active', b.dataset.exmcp === nome));
  ['funciona', 'ferramentas', 'partes'].forEach(n => {
    const el = document.getElementById('mcp-' + n);
    if (el) el.classList.toggle('hidden', n !== nome);
  });
}

function initExplicacoesTab() {
  const raiz = document.getElementById('ptab-explicacoes');
  if (!raiz) return;
  if (!raiz.dataset.exMcpLigado) {
    raiz.dataset.exMcpLigado = '1';
    raiz.addEventListener('click', ev => {
      const b = ev.target.closest('#explicacoes-mcp-toggle [data-exmcp]');
      if (b) _explicacoesMcpTrocar(b.dataset.exmcp);
    });
  }
  if (typeof _wireSubtabBar === 'function') _wireSubtabBar(raiz, _explicacoesDespachar);
  const aberta = raiz.querySelector('.agentes-subtab-btn.active');
  if (aberta) _explicacoesDespachar(aberta.dataset.asubtab);
}

// Abre Explicações › Automação de qualquer lugar do programa — é para onde vão
// os atalhos que levavam à antiga Automação › Explicações (o link «Detalhes em
// Explicações.» dos cards de Rotinas). Dentro de um projeto, volta primeiro à
// tela principal, onde a aba mora.
// ⚠️ PELO `goBackToProjects`, e não por `showScreen`: sair do projeto tem o
// aviso de «tem coisa rodando», e quem cancela fica onde estava.
async function abrirExplicacoesAutomacao() {
  const tela = document.getElementById('projects-screen');
  if (tela && !tela.classList.contains('active') && typeof goBackToProjects === 'function') {
    await goBackToProjects();
    if (!tela.classList.contains('active')) return;
  }
  const aba = document.querySelector('.main-tab-btn[data-ptab="ptab-explicacoes"]');
  if (aba) aba.click();
  const sub = document.querySelector('#ptab-explicacoes .agentes-subtab-btn[data-asubtab="explicacoes-automacao"]');
  if (sub) sub.click();
}
