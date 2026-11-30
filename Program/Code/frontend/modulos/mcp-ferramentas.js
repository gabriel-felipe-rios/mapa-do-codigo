// ══════════════════════════════════════════ ABA MCP: Ferramentas e Partes ══
// Duas sub-abas da aba MCP (D40, D41, D45, D46). `mcpMontarExplicacao`, em
// `mcp-explica.js`, chama as duas funções daqui depois de montar «Como funciona».
//
// Ferramentas: escolhe o grupo, a ferramenta e a parte, e vê a conversa de exemplo
// e o erro dessa ferramenta. Partes: a tabela de quais ferramentas dividem a
// resposta em partes, e as 11 que não dividem.
//
// Os dados de exemplo ficam em `mcp-ferramentas-dados.js` (`MCP_EXEMPLOS`); o que é
// fixo do catálogo (comando, base, retorna…) vem de `ferramentas`, passado por quem chama.

const _mcpCampo = (rotulo, texto) =>
  `<div class="mcpx-campo"><b>${rotulo}</b><span>${escapeHtml(texto || '')}</span></div>`;

function mcpMontarFerramentas(ferramentas, grupos) {
  const alvo = document.getElementById('mcp-ferramentas');
  if (!alvo) return;
  alvo.innerHTML = `<div class="mcpx-pilha"><div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.ferramentas.ferramentas_escolha_e_veja_como')}</span>
      <p class="mcpx-nota">${t('mcp.ferramentas.escolha_o_grupo_a_ferramenta')}</p>
      <div class="mcp-barra">
        <select class="mcp-caixa" id="t-grupo"></select>
        <select class="mcp-caixa" id="t-ferr"></select>
        <select class="mcp-caixa" id="t-parte"></select>
      </div></div>
    <div id="t-saida"></div></div>`;
  const tG = document.getElementById('t-grupo');
  const tF = document.getElementById('t-ferr');
  const tP = document.getElementById('t-parte');
  const tS = document.getElementById('t-saida');

  const opcoes = (sel, lista, vazio) => {
    sel.innerHTML = '';
    if (vazio) sel.add(new Option(vazio, ''));
    lista.forEach(([valor, texto]) => sel.add(new Option(texto, valor)));
  };
  const catalogo = nome => (ferramentas || []).find(f => f.name === nome) || {};
  const doGrupo = nome => ((grupos || []).find(g => g.nome === nome) || {}).ferramentas || [];

  function preencherFerr() {
    opcoes(tF, doGrupo(tG.value).map(n => [n, n]));
    preencherParte();
  }
  function preencherParte() {
    const ex = MCP_EXEMPLOS[tF.value] || {};
    if (ex.partes) {
      opcoes(tP, Object.entries(ex.partes).map(([k, p]) => [k, p.nome]));
      tP.disabled = false;
    } else {
      opcoes(tP, [], t('mcp.ferramentas.sem_partes_uma_resposta'));
      tP.disabled = true;
    }
    desenhar();
  }
  function desenhar() {
    const nome = tF.value;
    const f = catalogo(nome);
    const ex = MCP_EXEMPLOS[nome] || {};
    const parte = ex.partes && tP.value ? ex.partes[tP.value] : null;
    const passos = parte ? parte.passos : (ex.passos || []);

    const box = `<div class="mcpx-card"><div class="mcpx-cmd">${escapeHtml(f.comando || nome)}</div>
      ${_mcpCampo(t('comum.comando'), f.comando)}${_mcpCampo(t('mcp.ferramentas.grupo'), f.grupo_rotulo || f.grupo)}${_mcpCampo(t('comum.base'), f.base)}${_mcpCampo(t('comum.retorna'), f.retorna)}${_mcpCampo(t('comum.quando_usa'), f.usar)}${_mcpCampo(t('comum.quando_nao_usar'), f.nao)}
      ${parte ? _mcpCampo(t('mcp.ferramentas.parte'), parte.nome + ' · ' + parte.oque) : ''}</div>`;
    const c1 = `<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.ferramentas.para_que_serve', [escapeHtml(nome)])}</span>${box}</div>`;

    const trocas = passos.map((p, i) => `<div class="mcpx-troca-passo"><div class="h">${passos.length > 1 ? (t('mcp.ferramentas.chamada') + ' ') + t('comum.n_de_m', [i + 1, passos.length]) : t('mcp.ferramentas.uma_chamada')}</div>
        <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.ferramentas.a_ia_envia')}</span><pre>${escapeHtml(JSON.stringify(p.pede))}</pre></div>
        <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.ferramentas.texto_que_o_servidor_envia')}</span><pre>${escapeHtml(p.responde)}</pre></div></div>`).join('');
    const c2 = `<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.ferramentas.conversa_de_exemplo')}</span>
      ${ex.nota ? `<p class="mcpx-nota">${escapeHtml(ex.nota)}</p>` : ''}
      <div class="mcpx-troca">${trocas}</div></div>`;

    let c3 = '';
    const e = ex.erro;
    if (e) {
      const cor = e.log === 'erro' ? 'mcpx-erro-txt' : 'mcpx-sem-txt';
      c3 = `<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.ferramentas.quando_a_ia_erra_com')}</span>
        <div class="mcpx-troca"><div class="mcpx-troca-passo">
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.ferramentas.a_ia_envia')}</span><pre>${escapeHtml(JSON.stringify(e.pede))}</pre></div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.ferramentas.texto_que_o_servidor_envia')}</span><pre class="${cor}">${escapeHtml(e.responde)}</pre></div>
          <p class="mcpx-nota">${t('mcp.ferramentas.no_log')} <span class="mcp-st ${e.log === 'erro' ? 'erro' : 'vel'}">${e.log === 'erro' ? 'ERRO' : t('comum.sem_resultado')}</span></p>
        </div></div>
        <p class="mcpx-nota">${t('mcp.ferramentas.as_respostas_de_erro_seguem')}</p></div>`;
    }
    tS.innerHTML = `<div class="mcpx-pilha">${c1 + c2 + c3}</div>`;
  }

  tG.addEventListener('change', preencherFerr);
  tF.addEventListener('change', preencherParte);
  tP.addEventListener('change', desenhar);
  // O valor é o nome do grupo (identificador, em português); o texto é o rótulo da língua da tela.
  opcoes(tG, (grupos || []).map(g => [g.nome, g.rotulo || g.nome]));
  tG.value = (grupos || []).some(g => g.nome === 'Achar') ? 'Achar' : (grupos[0] || {}).nome;
  preencherFerr();
}

function mcpMontarPartes() {
  const alvo = document.getElementById('mcp-partes');
  if (!alvo) return;
  const ordem = ['doc_tecnica', 'io', 'resumo_pastas', 'grafo_imports', 'arquivos_grandes', 'indice_navegacao', 'pipeline'];
  const linhas = ordem.flatMap(nome =>
    Object.values((MCP_EXEMPLOS[nome] || {}).partes || {}).map(p =>
      `<tr><td>${nome}</td><td>${escapeHtml(p.nome)}</td><td>${escapeHtml(p.oque)}</td></tr>`)).join('');
  const semPartes = [
    ['onde_esta', t('mcp.ferramentas.responde_um_nome_de_uma')],
    ['busca_semantica', t('mcp.ferramentas.devolve_os_candidatos_de_uma')],
    ['glossario', t('mcp.ferramentas.responde_um_termo')],
    ['comentarios', t('mcp.ferramentas.responde_a_lista_de_comentarios')],
    ['me_usam', t('mcp.ferramentas.responde_quem_depende_do_arquivo')],
    ['eu_uso', t('mcp.ferramentas.responde_do_que_o_arquivo')],
    ['relacoes_uso', t('mcp.ferramentas.ja_responde_em_cascata_numa')],
    ['grep', t('mcp.ferramentas.responde_as_ocorrencias_de_um')],
    ['ler_arquivo', t('mcp.ferramentas.ja_aceita_um_trecho_de')],
    ['listar_pasta', t('mcp.ferramentas.responde_o_que_a_pasta')],
    ['bibliotecas', t('mcp.ferramentas.responde_a_lista_de_bibliotecas')],
  ].map(([nome, porque]) => `<tr><td>${nome}</td><td>${escapeHtml(porque)}</td></tr>`).join('');
  alvo.innerHTML = `<div class="mcpx-pilha"><div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.ferramentas.quais_ferramentas_tem_partes_e')}</span>
      <p class="mcpx-nota">${t('mcp.ferramentas.uma_parte_e_um_pedaco')}</p>
      <table class="mcpx-tab"><thead><tr><th>${t('mcp.ferramentas.ferramenta')}</th><th>${t('mcp.ferramentas.parte')}</th><th>${t('mcp.ferramentas.o_que_a_parte_devolve')}</th></tr></thead><tbody>${linhas}</tbody></table></div>
    <div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.ferramentas.as_11_que_nao_tem')}</span>
      <p class="mcpx-nota">${t('mcp.ferramentas.uma_ferramenta_so_ganha_partes')}</p>
      <table class="mcpx-tab"><thead><tr><th>${t('mcp.ferramentas.ferramenta')}</th><th>${t('mcp.ferramentas.por_que')}</th></tr></thead><tbody>${semPartes}</tbody></table></div></div>`;
}
