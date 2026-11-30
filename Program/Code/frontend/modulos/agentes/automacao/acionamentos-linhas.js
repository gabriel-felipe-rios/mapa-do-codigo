// ═══════════════════════════ AUTOMAÇÃO › ACIONAMENTOS: LINHAS, FILTROS, ATALHOS
// O que cada linha de rotina ganhou ao absorver a aba Rotinas (D144):
//   · o botão «Visualizar», que leva ao desenho de Automação › Visualizar e
//     realça o nó da rotina;
//   · os chips de Tipo e Destino, que escondem as linhas (a legenda que ficava
//     em Rotinas).
// O botão «Processar» (`.ac-run-once`) continua sendo ligado por
// `_acWireRunOnce`, em acionamentos.js.
//
// Tipo e destino de cada rotina moram em `EXPLICACOES_ROTINAS`
// (explicacoes-dados.js), uma fonte só; aqui só se marca a linha com eles.
//
// ⚠️ Script clássico; carrega depois de acionamentos.js.

// Marca cada linha com `data-tipo` e `data-destino` (listas separadas por
// espaço). Rotina sem `destino` declarado (Índice do código) fica sem o
// atributo — e o filtro de Destino não a esconde.
function _acMarcarLinhas() {
  document.querySelectorAll('.ac-agent-row[data-agent-linha]').forEach(linha => {
    const e = (typeof EXPLICACOES_ROTINAS !== 'undefined') && EXPLICACOES_ROTINAS[linha.dataset.agentLinha];
    if (!e) return;
    if (e.tipo) linha.dataset.tipo = e.tipo;
    if (e.destino) linha.dataset.destino = e.destino;
  });
}

// Esconde a linha só quando NENHUM dos valores dela está ligado.
function _acAplicarFiltros() {
  const ligados = filtro => new Set(
    Array.from(document.querySelectorAll(`#ac-filtros .agente-chip[data-ac-filtro="${filtro}"].on`))
      .map(c => c.dataset.valor));
  const tipos = ligados('tipo'), destinos = ligados('destino');
  const vals = s => (s || '').trim().split(/\s+/).filter(Boolean);
  document.querySelectorAll('.ac-agent-row[data-agent-linha]').forEach(linha => {
    const t = vals(linha.dataset.tipo), d = vals(linha.dataset.destino);
    const tipoOk = !t.length || t.some(v => tipos.has(v));
    const destinoOk = !d.length || d.some(v => destinos.has(v));
    linha.classList.toggle('agente-oculto', !(tipoOk && destinoOk));
  });
}

function _acWireFiltros() {
  document.querySelectorAll('#ac-filtros .agente-chip[data-ac-filtro]').forEach(chip => {
    if (chip._acWired) return;
    chip._acWired = true;
    chip.addEventListener('click', () => {
      chip.classList.toggle('on');
      _acAplicarFiltros();
    });
  });
}

// «Visualizar»: abre a sub-aba Visualizar e realça, por 2 s, o nó da rotina.
// O desenho monta depois do clique (initVisualizarAcionamentosTab é assíncrona),
// então o nó é procurado por alguns instantes.
function _acWireVisualizar() {
  document.querySelectorAll('[data-visualizar-rotina]').forEach(btn => {
    if (btn._acWired) return;
    btn._acWired = true;
    btn.addEventListener('click', () => {
      const id = btn.dataset.visualizarRotina;
      const aba = document.querySelector('#tab-agentes .agentes-subtab-btn[data-asubtab="asubtab-visualizar"]');
      if (aba) aba.click();
      let tentativas = 0;
      const procurar = () => {
        const no = document.getElementById('vis-x-' + id);
        if (no) {
          no.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
          no.classList.add('vis-no-foco');
          setTimeout(() => no.classList.remove('vis-no-foco'), 2000);
        } else if (++tentativas < 15) {
          setTimeout(procurar, 150);
        }
      };
      procurar();
    });
  });
}

function _acWireLinhas() {
  _acMarcarLinhas();
  _acWireFiltros();
  _acWireVisualizar();
}
