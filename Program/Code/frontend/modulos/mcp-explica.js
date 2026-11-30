// ══════════════════════════════════════════ ABA MCP: Como funciona e Partes ══
// A explicação do servidor MCP para quem for usar o programa (D25). Os textos de
// síntese e de lista vêm do servidor real (`get_mcp_sintese`), e não de texto fixo
// aqui: a tela nunca diverge do que a IA recebe. O resto é a explicação do preview
// «Referência · Preview MCP.html», com as correções da Fase 04.
//
// Chamada por `_explicacoesDespachar` (em `explicacoes.js`) quando a sub-aba
// Explicações › MCP abre (discussão «Ícones de arquivo e de pasta», D15). Preenche
// `#mcp-funciona`, e pede a `mcp-ferramentas.js` que preencha as abas Ferramentas e Partes.

async function mcpMontarExplicacao() {
  const alvo = document.getElementById('mcp-funciona');
  if (!alvo) return;
  let sint, cat;
  try {
    sint = await window.pywebview.api.get_mcp_sintese();
    cat = await window.pywebview.api.catalogo_ferramentas_mcp('mapa do código');
  } catch (e) {
    sint = null;
  }
  if (!sint || !sint.success || !cat || !cat.success) {
    alvo.innerHTML = ('<div class="tree-error">' + t('mcp.explica.nao_foi_possivel_ler_os') + '</div>');
    return;
  }
  const ferramentas = cat.ferramentas || [];
  const grupos = sint.grupos || [];
  const total = ferramentas.length;
  const ferr = nome => ferramentas.find(f => f.name === nome) || {};
  const campos = f => [[t('comum.comando'), f.comando], [t('comum.base'), f.base], [t('comum.retorna'), f.retorna],
                       [t('comum.quando_usa'), f.usar], [t('comum.quando_nao_usar'), f.nao]]
    .map(([rot, txt]) => `<div class="mcpx-campo"><b>${rot}</b><span>${escapeHtml(txt || '')}</span></div>`).join('');
  const passos = [];

  // Lista cortada: o cabeçalho e as duas primeiras ferramentas, como a IA a lê.
  const blocos = (sint.lista || '').split('\n\n');
  const listaCortada = blocos.slice(0, 3).join('\n\n') + `${t('mcp.explica.mais_ferramentas_no_mesmo_formato', [Math.max(0, total - 2)])}`;

  // (i) O caminho de um pedido
  const caminho = `<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.o_caminho_de_um_pedido')}</span>
      <div class="mcpx-fluxo">
        <div class="mcpx-cx"><b>${t('comum.assistente_externo')}</b><span>${t('mcp.explica.claude_code_cursor_antigravity_o')}</span></div>
        <div class="mcpx-sa">${t('mcp.explica.pede')}</div>
        <div class="mcpx-cx"><b>${t('mcp.explica.servidor_mcp_do_programa')}</b><span>${t('mcp.explica.ferramentas_esta_no_mcp_json', [total])}</span></div>
        <div class="mcpx-sa">${t('mcp.explica.le')}</div>
        <div class="mcpx-cx"><b>${t('mcp.explica.o_que_as_rotinas_ja')}</b><span>${t('mcp.explica.indice_de_simbolos_resumos_de')}</span></div>
        <div class="mcpx-sa">${t('mcp.explica.responde')}</div>
        <div class="mcpx-cx"><b>${t('mcp.explica.resposta')}</b><span>${t('mcp.explica.texto_curto_no_recorte_do')}</span></div>
      </div></div>`;
  passos.push(caminho);

  // (ii) Uma conversa, passo a passo · texto literal do servidor
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.uma_conversa_passo_a_passo')}</span>
      <div class="mcpx-troca">
        <div class="mcpx-troca-passo"><div class="h"><span>1</span>${t('mcp.explica.inicializar')}</div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.explica.a_ia_envia')}</span><pre>initialize</pre></div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.explica.o_servidor_envia')}</span><pre class="mcpx-literal">${escapeHtml(sint.sintese || '')}</pre></div></div>
        <div class="mcpx-troca-passo"><div class="h"><span>2</span>${t('mcp.explica.listar')}</div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.explica.a_ia_envia')}</span><pre>tools/list</pre></div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.explica.o_servidor_envia')}</span><pre>${escapeHtml(listaCortada)}</pre></div>
          <p class="mcpx-nota">${t('mcp.explica.comando_a_parte_a_ia')}</p></div>
        <div class="mcpx-troca-passo"><div class="h"><span>3</span>${t('mcp.explica.chamar')}</div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.explica.a_ia_envia')}</span><pre>onde_esta · nome: "carregar_dados"</pre></div>
          <div class="mcpx-linha"><span class="mcpx-quem">${t('mcp.explica.o_servidor_envia')}</span><pre>carregar_dados (função)
Program/Code/backend/modulos/dados.py:42</pre></div>
          <p class="mcpx-nota">${t('mcp.explica.se_a_resposta_vier_em')}</p></div>
      </div></div>`);

  // (iii) Quando a IA erra · o mesmo formato sempre
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.quando_a_ia_erra_o')}</span>
      <p class="mcpx-nota">${t('mcp.explica.todo_erro_diz_o_que')}</p>
      <div class="mcpx-colunas">
        <div class="mcpx-opcao"><b>${t('mcp.explica.nao_existe_sem_resultado')}</b>
          <pre>Não existe Program/Code/frontend/mapas-hotspot.js.
O mais próximo é Program/Code/frontend/modulos/mapas-hotspots.js.
É esse que você quer? Se sim, chame de novo com esse caminho.</pre>
          <p>${t('mcp.explica.no_log')} <span class="mcp-st vel">${t('comum.sem_resultado')}</span></p></div>
        <div class="mcpx-opcao"><b>${t('mcp.explica.chamada_errada_erro')}</b>
          <pre>Erro na chamada de onde_esta: falta o parâmetro nome.
Exemplo de chamada certa: onde_esta(nome: "carregar_dados").</pre>
          <p>${t('mcp.explica.no_log')} <span class="mcp-st erro">ERRO</span></p></div>
      </div></div>`);

  // (iv) Ativo e inativo · a chave de cada ferramenta
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.ativo_e_inativo_a_chave')}</span>
      <div class="mcpx-colunas">
        <div class="mcpx-opcao"><b class="mcpx-ok">${t('mcp.explica.ligada')}</b><p>${t('mcp.explica.entra_na_lista_que_a')}</p></div>
        <div class="mcpx-opcao"><b class="mcpx-aviso">${t('mcp.explica.desligada')}</b><p>${t('mcp.explica.nao_aparece_na_lista_se')}</p></div>
      </div>
      <p class="mcpx-nota">${t('mcp.explica.onde_fica_tela_arquivos_mcp')}</p></div>`);

  // (v) Uma ferramenta, na ordem · montada do catálogo
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.uma_ferramenta_na_ordem')}</span>
      <div class="mcpx-ferr-grid">
        <div class="mcpx-card"><div class="mcpx-cmd">onde_esta</div>${campos(ferr('onde_esta'))}</div>
        <div class="mcpx-card"><div class="mcpx-cmd">me_usam</div>${campos(ferr('me_usam'))}</div>
      </div>
      <p class="mcpx-nota">${t('mcp.explica.base_e_a_fonte_que')}</p></div>`);

  // (vi) As 18 ferramentas, por grupo
  const gruposHtml = grupos.map(g => `<div class="mcpx-grupo"><b>${escapeHtml(g.rotulo || g.nome)} · ${escapeHtml(g.pergunta)}${g.aviso ? ' (' + escapeHtml(g.aviso) + ')' : ''}</b>
      ${g.ferramentas.map(escapeHtml).join(' · ')}</div>`).join('');
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.as_ferramentas_por_grupo', [total])}</span>
      <div class="mcpx-grupos">${gruposHtml}</div></div>`);

  // (vii) Quando a IA erra · a chamada falha
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.quando_a_ia_erra_a')}</span>
      <table class="mcpx-tab"><thead><tr><th>${t('comum.erro_2')}</th><th>${t('comum.ferramentas')}</th><th>${t('mcp.explica.o_que_a_ia_recebe')}</th><th>${t('mcp.explica.no_log_2')}</th></tr></thead><tbody>
        <tr><td>${t('mcp.explica.ferramenta_desligada')}</td><td>${t('mcp.explica.qualquer_uma')}</td><td>${t('mcp.explica.ferramenta_desligada_nas_configuraco')}</td><td><span class="mcp-st erro">ERRO</span></td></tr>
        <tr><td>${t('mcp.explica.arquivo_fora_das_pastas')}</td><td>${t('mcp.explica.ler_arquivo_listar_pasta_io')}</td><td>${t('mcp.explica.a_lista_das_pastas_de')}</td><td><span class="mcp-st erro">ERRO</span></td></tr>
        <tr><td>${t('mcp.explica.chamada_errada')}</td><td>${t('mcp.explica.qualquer_uma')}</td><td>${t('mcp.explica.erro_na_chamada_de_x')}</td><td><span class="mcp-st erro">ERRO</span></td></tr>
        <tr><td>${t('mcp.explica.falha_dentro_da_ferramenta')}</td><td>${t('mcp.explica.qualquer_uma')}</td><td>${t('mcp.explica.erro_na_ferramenta_x_com')}</td><td><span class="mcp-st erro">ERRO</span></td></tr>
      </tbody></table></div>`);

  // (viii) Quando não tem resultado · a chamada funciona, a resposta vem vazia
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.quando_nao_tem_resultado_a')}</span>
      <p class="mcpx-nota">${t('mcp.explica.nao_e_erro_o_pedido')}</p>
      <table class="mcpx-tab"><thead><tr><th>${t('mcp.explica.caso')}</th><th>${t('comum.ferramentas')}</th><th>${t('mcp.explica.o_que_a_ia_recebe')}</th><th>${t('mcp.explica.no_log_2')}</th></tr></thead><tbody>
        <tr><td>${t('mcp.explica.caminho_que_nao_existe')}</td><td>${t('mcp.explica.as_que_recebem_caminho')}</td><td>${t('mcp.explica.pergunta_qual_e_o_caminho')}</td><td><span class="mcp-st vel">${t('comum.sem_resultado')}</span> ${t('mcp.explica.ate_a_ia_confirmar')}</td></tr>
        <tr><td>${t('mcp.explica.simbolo_que_nao_existe')}</td><td>onde_esta</td><td>${t('mcp.explica.o_mais_proximo_e_busca')}</td><td><span class="mcp-st vel">${t('comum.sem_resultado')}</span></td></tr>
        <tr><td>${t('mcp.explica.termo_sem_ocorrencia')}</td><td>grep</td><td>${t('mcp.explica.a_outra_grafia_com_ou')}</td><td><span class="mcp-st vel">${t('comum.sem_resultado')}</span></td></tr>
        <tr><td>${t('mcp.explica.variavel_nao_indexada')}</td><td>${t('mcp.explica.onde_esta_me_usam_eu')}</td><td>${t('mcp.explica.aviso_de_que_variavel_nao')}</td><td><span class="mcp-st vel">${t('comum.sem_resultado')}</span></td></tr>
        <tr><td>${t('mcp.explica.descricao_sem_achado')}</td><td>busca_semantica</td><td>${t('mcp.explica.aviso_de_que_e_candidato')}</td><td><span class="mcp-st vel">${t('comum.sem_resultado')}</span></td></tr>
        <tr><td>${t('mcp.explica.indice_velho')}</td><td>${t('mcp.explica.resumo_pastas_doc_tecnica_indice')}</td><td>${t('mcp.explica.a_resposta_vem_com_aviso')}</td><td><span class="mcp-st ok">OK</span>${t('mcp.explica.com_aviso')}</td></tr>
      </tbody></table></div>`);

  // (ix) Caminho errado · o servidor pergunta antes
  passos.push(`<div class="config-cartao"><span class="config-cartao-titulo">${t('mcp.explica.caminho_errado_o_servidor_pergunta')}</span>
      <div class="mcpx-colunas">
        <div class="mcpx-opcao mcpx-esmaecida"><b>${t('mcp.explica.trocar_sozinho')}</b><p>${t('mcp.explica.o_servidor_troca_o_caminho')}</p></div>
        <div class="mcpx-opcao"><b class="mcpx-ok">${t('mcp.explica.perguntar')}</b><p>${t('mcp.explica.o_servidor_diz_qual_parece')}</p>
          <pre>Não existe Code/x.py.
O mais próximo é Program/Code/x.py.
É esse que você quer? Se sim, chame de novo com esse caminho.</pre></div>
      </div>
      <p class="mcpx-nota">${t('mcp.explica.por_que_perguntar_a_ia')}</p></div>`);

  alvo.innerHTML = `<div class="mcpx-pilha">${passos.join('')}</div>`;
  mcpMontarFerramentas(ferramentas, grupos);
  mcpMontarPartes();
}
