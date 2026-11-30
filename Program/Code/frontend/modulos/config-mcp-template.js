// ══════════════════════════ TEMPLATE: Configurações — Servidor MCP ══
// Os limites do servidor MCP — o que o 🤖 assistente externo recebe quando
// chama uma ferramenta do Vibe-Coding. Eram onze números cravados dentro do
// `server/ferramentas_mcp.py`, sem tela nenhuma.
//
// ⚠️ **Só limites moram aqui.** Ligar e desligar cada ferramenta continua em
// Arquivos → MCPs, e não é descuido: o toggle é POR PROJETO (vai para o
// `Workspace.json` daquele projeto e vira o `--enabled` do `.mcp.json` dele),
// enquanto estes limites são do PROGRAMA e valem em todos. Juntar as duas
// coisas numa tela só faria o usuário desligar uma ferramenta achando que
// desligou em todo lugar.
//
// ⚠️ A REGRA DA UNIDADE, a mesma de `config-ferramentas-template.js`:
//
//   **token** para o que protege A JANELA DE CONTEXTO de quem pergunta — o que
//   recorta o texto que vai ao modelo. Caractere não diz quanto de janela
//   custa: 120 caracteres de código denso e 120 de prosa não custam o mesmo.
//
//   **caractere** só onde o corte é de APRESENTAÇÃO, não de orçamento. Há **um**
//   caso assim nesta tela, e um só: o corte de cada linha do `grep`, que é
//   amostra para o assistente se localizar, não texto que ele precise ler
//   inteiro. O corte do glossário já esteve em caractere e estava ERRADO, porque
//   o que ele recorta é o que entra na janela.
//
//   **contagem de itens** é o terceiro caso, que não existe na tela dos
//   subagentes: níveis, candidatos, pares, símbolos. A unidade é o próprio item.
//
// Precisa rodar DEPOIS de `config-categorias.js` e de `config-template.js`.

// `chave` é a chave em `settings.json`. O padrão de fábrica vem do backend
// (`PADROES_DO_MCP`), nunca digitado aqui — duas listas de padrão divergem no
// primeiro dia em que alguém mexe numa delas.
const CONFIG_MCP_GRUPOS = [
  {
    titulo: t('config.mcp.quanto_texto_cabe_numa_resposta'),
    dica: t('config.mcp.em_token_porque_e_a'),
    campos: [
      { chave: 'mcp_teto_ler_arquivo_tokens', min: 1000, max: 200000, unidade: t('comum.tokens_min'),
        rotulo: t('config.mcp.teto_do_ler_arquivo'),
        ajuda: t('config.mcp.ate_22_08_2026_o') },
      { chave: 'mcp_teto_parte_tokens', min: 1000, max: 200000, unidade: t('comum.tokens_min'),
        rotulo: t('config.mcp.teto_de_uma_parte_pipeline'),
        ajuda: t('config.mcp.estes_quatro_artefatos_sao_servidos') },
      { chave: 'mcp_glossario_tokens', min: 200, max: 50000, unidade: t('comum.tokens_min'),
        rotulo: t('config.mcp.corte_do_glossario'),
        ajuda: t('config.mcp.vale_para_o_glossario_inteiro') },
      { chave: 'mcp_busca_semantica_excerpt_tokens', min: 10, max: 500, unidade: t('comum.tokens_min'),
        rotulo: t('config.mcp.trecho_de_cada_candidato_da'),
        ajuda: t('config.mcp.e_a_amostra_que_deixa') },
    ],
  },
  {
    titulo: t('config.mcp.quantos_itens_cada_ferramenta_lista'),
    dica: t('config.mcp.a_unidade_aqui_e_o'),
    campos: [
      { chave: 'mcp_cascata_nivel', min: 1, max: 9, unidade: t('comum.niveis_min'),
        rotulo: t('config.mcp.profundidade_da_cascata_de_relacoes'),
        ajuda: t('config.mcp.quantos_saltos_de_dependencia_a') },
      { chave: 'mcp_relacoes_itens_por_pagina', min: 1, max: 500, unidade: t('comum.itens_min'),
        rotulo: t('config.mcp.itens_por_pagina_de_relacoes'),
        ajuda: t('config.mcp.a_resposta_traz_no_topo') },
      { chave: 'mcp_relacoes_teto_total', min: 1, max: 5000, unidade: t('comum.itens_min'),
        rotulo: t('config.mcp.teto_de_itens_por_consulta'),
        ajuda: t('config.mcp.passando_deste_total_a_resposta') },
      { chave: 'mcp_busca_semantica_limiar_pct', min: 1, max: 100, unidade: '%',
        rotulo: t('config.mcp.nota_minima_da_busca_semantica'),
        ajuda: t('config.mcp.candidato_abaixo_desta_nota_nao') },
      { chave: 'mcp_sugestao_semelhanca_pct', min: 1, max: 100, unidade: '%',
        rotulo: t('config.mcp.semelhanca_minima_para_sugerir_um'),
        ajuda: t('config.mcp.vale_para_o_o_mais') },
      { chave: 'mcp_onde_esta_max_simbolos', min: 1, max: 300, unidade: t('comum.simbolos_min'),
        rotulo: t('config.mcp.simbolos_que_onde_esta_lista'),
        ajuda: t('config.mcp.os_de_nome_exato_primeiro') },
      { chave: 'mcp_busca_semantica_candidatos', min: 1, max: 50, unidade: t('config.mcp.candidatos_min'),
        rotulo: t('config.mcp.candidatos_da_busca_semantica'),
        ajuda: t('config.mcp.a_busca_semantica_e_um') },
      { chave: 'mcp_arquivos_grandes_max', min: 1, max: 300, unidade: t('comum.arquivos_min'),
        rotulo: t('config.mcp.arquivos_que_arquivos_grandes_lista'),
        ajuda: t('config.mcp.do_maior_para_o_menor') },
      { chave: 'mcp_io_max_arquivos', min: 1, max: 200, unidade: t('comum.arquivos_min'),
        rotulo: t('config.mcp.arquivos_que_io_lista') },
      { chave: 'mcp_io_max_operacoes', min: 1, max: 500, unidade: t('comum.operacoes_min'),
        rotulo: t('config.mcp.operacoes_de_disco_por_arquivo'),
        ajuda: t('config.mcp.o_io_corta_em_dois') },
      { chave: 'mcp_grep_max_ocorrencias', min: 1, max: 1000, unidade: t('comum.ocorrencias_min'),
        rotulo: t('config.mcp.ocorrencias_que_o_grep_lista'),
        ajuda: t('config.mcp.mesma_historia_do_teto_do') },
      { chave: 'mcp_grep_max_arquivos', min: 1, max: 300, unidade: t('comum.arquivos_min'),
        rotulo: t('config.mcp.arquivos_que_o_grep_lista'),
        ajuda: t('config.mcp.a_lista_de_quem_tem') },
      { chave: 'mcp_listar_pasta_max_itens', min: 1, max: 1000, unidade: t('comum.itens_min'),
        rotulo: t('config.mcp.itens_que_o_listar_pasta'),
        ajuda: t('config.mcp.pastas_e_arquivos_de_uma') },
      { chave: 'mcp_listar_pasta_primeiro_nivel', min: 1, max: 300, unidade: t('comum.itens_min'),
        rotulo: t('config.mcp.itens_da_raiz_no_listar'),
        ajuda: t('config.mcp.corta_so_a_listagem_da') },
    ],
  },
  {
    // ⚠️ O TERCEIRO CARTÃO EXISTE PORQUE A UNIDADE É OUTRA, e não por gosto de
    // organização. Pôr este campo no primeiro cartão faria a dica dele ("Em
    // token, porque é a janela de contexto…") mentir; pôr no segundo faria a
    // dica de lá ("A unidade aqui é o próprio item — não é token nem caractere")
    // mentir. Dica de cartão que não vale para todos os campos dele é defeito.
    titulo: t('config.mcp.quanto_de_cada_linha_aparece'),
    dica: t('config.mcp.a_unidade_aqui_e_o_2'),
    campos: [
      { chave: 'mcp_grep_corte_linha_chars', min: 20, max: 1000, unidade: t('comum.caracteres_min'),
        rotulo: t('config.mcp.corte_de_cada_linha_do'),
        ajuda: t('config.mcp.vale_para_cada_linha_da') },
    ],
  },
];

(function () {
  const grupos = CONFIG_MCP_GRUPOS.map(g => {
    const campos = g.campos.map(c => `
          <div class="config-field-row">
            <label for="cmcp-${c.chave}">${c.rotulo}${c.unidade ? ` <span class="config-unidade">(${c.unidade})</span>` : ''}</label>
            <input type="number" id="cmcp-${c.chave}"
                   min="${c.min}" max="${c.max}" step="1" />
            ${c.ajuda ? `<p class="config-nota">${c.ajuda}</p>` : ''}
          </div>`).join('');
    return `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${g.titulo}</div>
          <p class="config-cartao-dica">${g.dica}</p>
        </div>
        <div class="config-grade">${campos}</div>
      </div>`;
  }).join('');

  // ⚠️ O AVISO NÃO É OPCIONAL, mas diz o contrário do que dizia até 23/09/2026:
  // os limites são relidos a cada chamada (`_mcp_limite`); só os toggles
  // (`--enabled`, em Arquivos → MCPs) esperam a próxima sessão.
  const aviso = `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcp.os_limites_valem_na_hora')}</div>
          <p class="config-cartao-dica">${t('config.mcp.o_assistente_rele_estes_numeros')}</p>
        </div>
      </div>`;

  // O cabeçalho do servidor (ver `Program/Code/server/`). Os cartões de limite
  // acima valem para o Mapa do código — as ferramentas de leitura, que devolvem
  // texto ao assistente externo.
  const cabAssistente = `
      <div class="srv-cab">
        <span class="srv-nome">${t('config.mcp.servidor_mapa_do_codigo')}</span>
        <span class="srv-chave">mapa-do-codigo</span>
        <span class="srv-linha"></span>
        <span class="badge-file-count">${t('config.mcp.18_ferramentas')}</span>
      </div>`;

  const cartaoFrescor = `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcp.o_aviso_de_frescor')}</div>
          <p class="config-cartao-dica">${t('config.mcp.a_linha_desatualizado_atualizando_no')}</p>
        </div>
        <div class="config-grade">
          <div class="config-field-row"><label for="cmcp-mcp_aviso_frescor">${t('config.mcp.quando_avisar')}</label>
            <select id="cmcp-mcp_aviso_frescor">
              <option value="hoje">${t('config.mcp.como_hoje_avisar_nas_respostas')}</option>
              <option value="nenhum">${t('config.mcp.nao_avisar_nada')}</option>
              <option value="so_se_sumiu">${t('config.mcp.so_quando_a_resposta_cita')}</option>
            </select></div>
        </div>
      </div>`;

  // O glossário (D23, discussão «Melhorias gerais do programa»): mostrar os tópicos sem termo.
  const cartaoGlossario = `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcp.o_glossario')}</div>
          <p class="config-cartao-dica">${t('config.mcp.na_lista_de_topicos_do')}</p>
        </div>
        <div class="config-grade">
          <div class="config-field-row"><label for="cmcp-mcp_glossario_topicos_vazios">${t('config.mcp.mostrar_os_topicos_sem_nenhum')}</label>
            <input type="checkbox" id="cmcp-mcp_glossario_topicos_vazios" /></div>
        </div>
      </div>`;

  // O log de pedidos (Fase 07): o MESMO ajuste da aba MCP — os dois lugares leem
  // `get_mcp_resumo().config` e gravam as três chaves de `settings.json`.
  const cartaoLog = `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcp.o_log_de_pedidos')}</div>
          <p class="config-cartao-dica">${t('config.mcp.os_pedidos_que_o_assistente')}</p>
        </div>
        <div class="config-grade">
          <div class="config-field-row"><label for="cmcp-log-guardar">${t('config.mcp.guardar_pedidos')}</label>
            <input type="checkbox" id="cmcp-log-guardar" /></div>
          <div class="config-field-row"><label for="cmcp-log-dias">${t('config.mcp.manter_por')}</label>
            <select id="cmcp-log-dias"><option value="7">${t('config.mcp.7_dias')}</option><option value="30">${t('config.mcp.30_dias')}</option><option value="0">${t('config.mcp.nao_manter')}</option></select></div>
        </div>
      </div>`;

  registrarCategoriaConfig({
    chave: 'mcp',
    // ⚠️ Glifo monocromático, e não emoji: as outras dez categorias usam
    // `◑ ▦ ⚒ ◈ ◧ ⟳ ◐ ⠿ ◆ ◷`, todos herdando a cor do texto do trilho. Um emoji
    // colorido aqui quebrava a fileira inteira. `⇄` diz o que este servidor é:
    // troca com um programa de fora. Ver `Componentes/Trilho de categorias.md`.
    icone: '⇄',
    rotulo: t('config.mcp.servidor_mcp_do_programa'),
    resumo: t('config.mcp.quanto_cada_ferramenta_devolve_ao'),
    conteudo: cabAssistente + grupos + aviso + cartaoFrescor + cartaoGlossario + cartaoLog,
    acoes: ('<button class="btn btn-positive" id="btn-save-mcp">' + t('config.mcp.salvar_servidor_mcp') + '</button>'),
  });
})();
