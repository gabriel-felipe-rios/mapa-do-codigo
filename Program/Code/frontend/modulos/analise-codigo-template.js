// ══════════════════════════════════════════════ TEMPLATE: sub-aba Código (Análise)
// Markup da primeira sub-aba de Análise: a barra de busca, as três colunas (árvore,
// código com marcações e raio-x) e a dica da marca. Portado do Teste 2 (rodada 39).
// Quem o põe na tela é `analise-template.js`, logo antes de Símbolos. Os ids são
// os que `analise-codigo*.js` procura; a lógica não mora aqui.
const CODIGO_ANALISE_HTML = `
  <div class="analise-tab-content analise-tab-content--codigo active" id="analise-codigo">
    <div class="doc-layout">
      <div class="bsa-barra">
        <div class="bsa-linha">
          <input type="text" id="campo-busca" class="bsa-input" placeholder="${t('comum.buscar_arquivo')}" autocomplete="off" />
          <button class="btn btn-muted btn-sm" id="btn-buscar" type="button">${t('comum.buscar')}</button>
        </div>
        <div class="bsa-modos" id="busca-modos">
          <button class="bsa-modo-btn active" type="button" data-modo="nome">${t('comum.por_nome')}</button>
          <button class="bsa-modo-btn" type="button" data-modo="conteudo">${t('comum.por_conteudo')}</button>
          <button class="bsa-modo-btn" type="button" data-modo="semantica">${t('analise.codigo.semantico')}</button>
        </div>
      </div>

      <div class="tres-colunas">

        <aside class="painel-arvore" id="painel-arvore">
          <div class="doc-tree-header">
            <span class="doc-tree-title">${t('analise.codigo.codigo')}</span>
            <div class="doc-tree-actions">
              <button class="btn-icon" id="btn-expandir" type="button" title="${t('comum.expandir_tudo')}">⊞</button>
              <button class="btn-icon" id="btn-recolher" type="button" title="${t('comum.retrair_tudo')}">⊟</button>
              <button class="btn-icon" id="btn-recarregar" type="button" title="${t('analise.codigo.recarregar_do_disco')}">↻</button>
            </div>
          </div>
          <div class="arvore-rolagem" id="arvore"></div>
        </aside>

        <div class="divisoria" id="divisoria-esquerda"></div>

        <section class="painel-codigo">
          <div class="doc-viewer-toolbar">
            <div class="doc-viewer-titulo">
              <span class="doc-viewer-filename" id="visor-nome">${t('analise.codigo.escolha_um_arquivo_na_arvore')}</span>
            </div>
            <div class="doc-viewer-actions">
              <label class="toggle-pill" id="toggle-marcas" title="${t('analise.codigo.liga_e_desliga_as_marcacoes')}">
                <div class="toggle-track on"><div class="toggle-knob"></div></div>
                <span class="toggle-label on">${t('analise.codigo.marcacoes')}</span>
              </label>
              <div class="marca-nav">
                <button class="btn-icon" id="marca-anterior" type="button" title="${t('analise.codigo.marcacao_anterior')}">‹</button>
                <span class="marca-contagem" id="marca-contagem">${t('analise.codigo.0_de_0')}</span>
                <button class="btn-icon" id="marca-proxima" type="button" title="${t('analise.codigo.proxima_marcacao')}">›</button>
              </div>
              <button class="btn btn-utility btn-sm" id="btn-copiar-caminho" type="button" hidden>${t('comum.caminho')}</button>
              <button class="btn btn-special btn-sm" id="btn-copiar-codigo" type="button" hidden>${t('analise.codigo.caminho_codigo')}</button>
            </div>
          </div>
          <div class="codigo-area">
            <div class="codigo-rolagem" id="codigo"></div>
            <div class="minimapa" id="minimapa">
              <div class="minimapa-conteudo" id="minimapa-conteudo">
                <canvas id="minimapa-tela"></canvas>
                <div class="minimapa-janela" id="minimapa-janela"></div>
              </div>
            </div>
            <div class="pasta-visor" id="pasta-visor" hidden></div>
          </div>
          <div class="busca-resultados hidden" id="busca-resultados"></div>
        </section>

        <div class="divisoria" id="divisoria-direita"></div>

        <aside class="painel-raiox" id="painel-raiox">
          <div class="doc-subtabs-bar raiox-abas" id="raiox-abas">
            <button class="doc-subtab-btn active" type="button" data-aba="resumo">${t('analise.codigo.resumo')}</button>
            <button class="doc-subtab-btn" type="button" data-aba="pipeline">${t('comum.pipeline')}</button>
            <button class="doc-subtab-btn" type="button" data-aba="indice">${t('comum.indice_do_codigo')}</button>
            <button class="doc-subtab-btn" type="button" data-aba="disco">${t('comum.operacoes_de_disco')}</button>
            <button class="doc-subtab-btn" type="button" data-aba="marcacoes">${t('analise.codigo.referencias')}</button>
            <button class="doc-subtab-btn" type="button" data-aba="usos">${t('analise.codigo.usos')}</button>
            <button class="doc-subtab-btn" type="button" data-aba="ligacoes">${t('comum.ligacoes')}</button>
          </div>
          <div class="raiox-rolagem" id="raiox-corpo"></div>
        </aside>

      </div>
    </div>
  </div>
  <div class="dica-marca" id="dica" hidden></div>
`;
