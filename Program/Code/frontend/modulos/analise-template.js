// ══════════════════════════════════════════════ TEMPLATE: Aba Análise
// Markup estático da aba "Análise" (Símbolos, Verificação, Relações — e
// Achados no código). Extraído
// de index.html para manter o shell abaixo do limite de linhas da AMF.
// ⚠️ A ordem dos painéis tem de bater com a dos botões: `_resetSubAbas`
// (navegacao.js) casa os dois por ÍNDICE no DOM.
document.getElementById('tab-analise').innerHTML = `
  <div class="subtabs-bar" data-taborder-group="analise_subtabs" data-taborder-label="${t('tab.order.sub_abas_de_analise')}" data-taborder-parent="tab-analise">
    <button class="analise-tab-btn active" data-analise="analise-codigo">${t('analise.codigo')}</button>
    <button class="analise-tab-btn"        data-analise="analise-estrutura">${t('analise.simbolos')}</button>
    <button class="analise-tab-btn"        data-analise="analise-lsp">${t('analise.verificacao')}</button>
    <button class="analise-tab-btn"        data-analise="analise-relacoes">${t('analise.relacoes')}</button>
    <button class="analise-tab-btn"        data-analise="analise-achados">${t('comum.achados_no_codigo')}</button>
  </div>

  ${CODIGO_ANALISE_HTML}

  <!-- Símbolos (a árvore do Tree-sitter) -->
  <div class="analise-tab-content analise-tab-content--arvore hidden" id="analise-estrutura">

    <!-- Barra de busca (componente busca-arvore.js/.css — o mesmo visual da
         aba Documentação). Dois modos aqui, não três: a busca semântica
         depende de índice de embeddings, que só as fontes de Documentação
         têm. -->
    <div class="bsa-barra">
      <div class="bsa-linha">
        <input type="text" id="ts-busca-input" class="bsa-input" placeholder="${t('comum.buscar_arquivo')}">
        <button class="btn btn-muted btn-sm" id="btn-ts-busca">${t('comum.buscar')}</button>
      </div>
      <div class="bsa-modos" id="ts-busca-modos">
        <button class="bsa-modo-btn active" data-mode="nome">${t('comum.por_nome')}</button>
        <button class="bsa-modo-btn" data-mode="conteudo">${t('comum.por_conteudo')}</button>
      </div>
      <div class="bsa-aviso" id="ts-busca-aviso"></div>
    </div>
    <div id="estrutura-placeholder" class="placeholder-text">
      ${t('analise.configure_as_pastas_na_aba')}
    </div>
    <div id="estrutura-content" class="hidden ts-layout">

      <!-- Painel 1: árvore de arquivos (componente arvore-pastas.js) -->
      <div class="ts-file-panel">
        <div class="arvp-barra">
          <span class="arvp-barra-titulo">${t('comum.arquivos')}</span>
          <button class="btn-icon" id="btn-ts-expand-all" title="${t('comum.expandir_tudo')}">⊞</button>
          <button class="btn-icon" id="btn-ts-collapse-all" title="${t('comum.retrair_tudo')}">⊟</button>
          <button class="btn-icon" id="btn-ts-refresh" title="${t('analise.analisar_de_novo')}">↻</button>
        </div>
        <div id="ts-file-list" class="ts-file-list"></div>
      </div>

      <!-- Painel 2: símbolos do arquivo selecionado -->
      <div class="ts-sym-panel">
        <div id="ts-detail-empty" class="ts-detail-empty">
          ${t('analise.selecione_um_arquivo_para_ver')}
        </div>
        <div id="ts-detail-content" class="ts-detail-content hidden">
          <div class="ts-detail-header">
            <span id="ts-detail-filename" class="ts-detail-filename"></span>
            <span id="ts-detail-lang" class="ts-lang-badge"></span>
          </div>
          <div class="ts-filter-bar" id="ts-filter-bar">
            <button class="ts-filter-btn active" data-filter="">${t('comum.todos')}</button>
            <button class="ts-filter-btn" data-filter="class">${t('analise.classe')}</button>
            <button class="ts-filter-btn" data-filter="function">${t('analise.funcao')}</button>
            <button class="ts-filter-btn" data-filter="method">${t('analise.metodo')}</button>
            <button class="ts-filter-btn" data-filter="interface">${t('analise.interface')}</button>
            <button class="ts-filter-btn" data-filter="struct">${t('analise.estrutura')}</button>
            <button class="ts-filter-btn" data-filter="impl">${t('analise.implementacao')}</button>
            <button class="ts-filter-btn" data-filter="enum">${t('analise.enumeracao')}</button>
            <button class="ts-filter-btn" data-filter="type">${t('analise.tipo')}</button>
            <button class="ts-filter-btn" data-filter="constant">${t('analise.constante')}</button>
            <button class="ts-filter-btn" data-filter="variable">${t('analise.variavel')}</button>
          </div>
          <div id="ts-symbol-list" class="ts-symbol-list"></div>
        </div>
      </div>

      <!-- Painel 3: trecho de código do símbolo clicado -->
      <div class="ts-code-panel">
        <div id="ts-code-empty" class="ts-detail-empty">
          ${t('analise.clique_em_um_simbolo_para')}
        </div>
        <div id="ts-code-content" class="ts-code-content hidden">
          <div class="ts-code-header">
            <span id="ts-code-sym-name" class="ts-code-sym-name"></span>
            <span id="ts-code-location" class="ts-line-num"></span>
            <button class="btn-copy-code" id="btn-copy-ts" title="${t('analise.copiar_trecho')}">⎘</button>
          </div>
          <div id="ts-code-lines" class="ts-code-lines"></div>
        </div>
      </div>

    </div>
  </div>

  <!-- Verificação (era o LSP): erros de sintaxe, imports sem uso e o que não foi
       verificado. O conteúdo é desenhado por lsp.js com a moldura das telas de dados
       (busca à esquerda, «Números ▾», coluna de código) — discussão «Melhorias
       gerais do programa», D45a/D45b. -->
  <div class="analise-tab-content analise-tab-content--arvore hidden" id="analise-lsp">
    <div id="lsp-placeholder" class="placeholder-text">
      ${t('analise.configure_as_pastas_na_aba_2')}
    </div>
    <div id="lsp-content" class="hidden md-pagina analise-pagina"></div>
  </div>

  <!-- Relações -->
  <div class="analise-tab-content analise-tab-content--arvore hidden" id="analise-relacoes">

    <!-- Barra de busca (componente busca-arvore.js/.css — o mesmo visual da
         aba Documentação). Dois modos aqui, não três: a busca semântica
         depende de índice de embeddings, que só as fontes de Documentação
         têm. -->
    <div class="bsa-barra">
      <div class="bsa-linha">
        <input type="text" id="rel-busca-input" class="bsa-input" placeholder="${t('comum.buscar_arquivo')}">
        <button class="btn btn-muted btn-sm" id="btn-rel-busca">${t('comum.buscar')}</button>
      </div>
      <div class="bsa-modos" id="rel-busca-modos">
        <button class="bsa-modo-btn active" data-mode="nome">${t('comum.por_nome')}</button>
        <button class="bsa-modo-btn" data-mode="conteudo">${t('comum.por_conteudo')}</button>
      </div>
      <div class="bsa-aviso" id="rel-busca-aviso"></div>
    </div>
    <div id="relacoes-placeholder" class="placeholder-text">
      ${t('analise.rode_o_agente_indice_de')}
    </div>
    <div id="relacoes-content" class="hidden rel-layout">

      <!-- Painel esquerdo: árvore dos arquivos indexados (arvore-pastas.js) -->
      <div class="ts-file-panel">
        <div class="arvp-barra">
          <span class="arvp-barra-titulo">${t('analise.arquivos_indexados')}</span>
          <button class="btn-icon" id="btn-rel-expand-all" title="${t('comum.expandir_tudo')}">⊞</button>
          <button class="btn-icon" id="btn-rel-collapse-all" title="${t('comum.retrair_tudo')}">⊟</button>
          <button class="btn-icon" id="btn-rel-refresh" title="${t('analise.recarregar_a_lista')}">↻</button>
        </div>
        <div id="relacoes-file-list" class="ts-file-list"></div>
      </div>

      <!-- Painel direito: eu uso / me usam / cascata -->
      <div class="rel-detail-panel">
        <div id="relacoes-detail-empty" class="ts-detail-empty">${t('analise.selecione_um_arquivo_para_ver_2')}</div>
        <div id="relacoes-detail-content" class="hidden">
          <!-- Sem "Caminho + codigo": esta tela nao tem painel de codigo. E a
               mesma logica pela qual o Resumo de pastas nao tem esse botao na
               aba Documentacao - nao ha codigo ali para copiar. -->
          <div class="ts-detail-header">
            <span id="relacoes-detail-filename" class="ts-detail-filename"></span>
            <div class="ts-detail-actions">
              <button class="btn btn-utility btn-sm" id="btn-rel-copiar-caminho">${t('comum.caminho')}</button>
              <button class="btn btn-primary btn-sm" id="btn-rel-copiar-relatorio">${t('analise.caminho_relatorio')}</button>
            </div>
          </div>
          <div class="rel-grid">
            <div class="rel-box">
              <h4>${t('analise.eu_uso')}</h4>
              <ul id="relacoes-uso-list"></ul>
            </div>
            <div class="rel-box">
              <h4>${t('analise.me_usam')}</h4>
              <ul id="relacoes-usado-por-list"></ul>
            </div>
            <div class="rel-box wide">
              <h4>${t('analise.cascata_indiretos_os_diretos_acima')}</h4>
              <div id="relacoes-cascata"></div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>

  <!-- Achados no código: o conteúdo vem de analise-achados-template.js -->
  <div class="analise-tab-content analise-tab-content--arvore hidden" id="analise-achados"></div>
`;
