// ══════════════════════════════════════════════ TEMPLATE: Aba Projeto
// Markup estático da aba "Projeto" (Trabalho / Preparar projeto / Remover /
// Contexto sem leitura). Os dois Resumos viraram Mapas › Estrutura.
// Extraído de index.html para manter o shell abaixo do limite de linhas da AMF.
//
// ⚠️ A ORDEM DOS PAINÉIS TEM DE BATER COM A DOS BOTÕES. `resetToFirstTab`
// (navegacao.js) casa os dois por ÍNDICE no DOM, e não por `data-subtab`:
// mover um botão sem mover o painel acende "Trabalho" mostrando o Resumo.
//
// Trabalho vem primeiro porque a ordem antiga abria num Resumo de um projeto
// que ainda não tinha sido configurado. É só a ordem INICIAL — "Ordem das abas"
// continua deixando o usuário mudar.

// Remover e Contexto sem leitura são o MESMO componente (D46): a Estrutura do
// projeto à esquerda, a lista à direita. O comportamento mora em
// `projeto-caminhos.js`; o que muda de uma lista para a outra, em
// `remover.js` e `contexto.js`. Os ids de «＋ Adicionar ▾» são os de sempre —
// `navegacao.js` os liga.
function _caminhosPainel(chave, titulo, nota, ids) {
  return `
  <div class="subtab-content subtab-content--panels hidden" id="subtab-${chave}">
    <div class="pcam-corpo">
      <div class="pcam-lateral">
        <div class="pcam-lat-cab">
          <span class="pcam-lat-titulo">${t('projeto.estrutura')}</span>
          <button class="btn-icon" id="btn-pcam-${chave}-expand-all" title="${t('comum.expandir_tudo')}">⊞</button>
          <button class="btn-icon" id="btn-pcam-${chave}-collapse-all" title="${t('comum.retrair_tudo')}">⊟</button>
        </div>
        <div class="pcam-arvore" id="pcam-${chave}-estrutura"></div>
      </div>
      <div class="pcam-principal" id="pcam-${chave}-principal">
        <div class="pcam-cab">
          <h3>${titulo}</h3>
          <div class="dropdown-wrap">
            <button class="btn btn-primary btn-sm" id="${ids.toggle}">${t('projeto.adicionar')}</button>
            <div class="dropdown-menu hidden" id="${ids.menu}">
              <div class="dropdown-opt" id="${ids.pasta}">${t('projeto.pasta')}</div>
              <div class="dropdown-opt" id="${ids.arquivo}">${t('projeto.arquivo')}</div>
            </div>
          </div>
        </div>
        <p class="pcam-nota">${t('projeto.o_mesmo_caminho_pode_estar', [nota])}</p>
        <p class="pcam-nota">${t('projeto.o_campo_mesmo_assim_pode')}</p>
        <div class="pcam-soltar" id="pcam-${chave}-soltar">${t('projeto.arraste_uma_pasta_ou_um')}</div>
        <div class="pcam-legenda">
          <span>${t('projeto.pasta_com_subpastas')}</span>
          <span>${t('projeto.so_a_pasta')}</span>
          <span><i class="pcam-ponto pcam-ponto--arquivo"></i>${t('projeto.arquivo_min')}</span>
        </div>
        <div class="pcam-lista" id="pcam-${chave}-lista"></div>
      </div>
    </div>
  </div>`;
}

document.getElementById('tab-projeto').innerHTML = `
  <div class="subtabs-bar" data-taborder-group="projeto_subtabs" data-taborder-label="${t('tab.order.sub_abas_de_projeto')}" data-taborder-parent="tab-projeto">
    <button class="subtab-btn active" data-subtab="subtab-trabalho">${t('projeto.trabalho')}</button>
    <button class="subtab-btn"        data-subtab="subtab-preparar">${t('projeto.preparar_projeto')}</button>
    <button class="subtab-btn"        data-subtab="subtab-remover">${t('comum.remover')}</button>
    <button class="subtab-btn"        data-subtab="subtab-contexto">${t('comum.contexto_sem_leitura')}</button>
  </div>

  <!-- Trabalho -->
  <div class="subtab-content active" id="subtab-trabalho">
    <div class="workspace-section drop-section" id="section-root">
      <div class="workspace-section-header">
        <span>${t('projeto.pasta_raiz')} <span class="section-desc">${t('projeto.pasta_mae_do_projeto_onde')}</span></span>
        <button class="btn btn-primary btn-sm" id="btn-browse-root">${t('projeto.selecionar_pasta')}</button>
      </div>
      <div id="root-folder-display" class="folder-display hidden"></div>
      <div class="drop-hint">${t('projeto.arraste_uma_pasta_aqui')}</div>
    </div>
    <div class="workspace-section drop-section" id="section-working">
      <div class="workspace-section-header">
        <span>${t('projeto.pastas_de_trabalho')} <span class="section-desc">${t('projeto.pastas_com_o_codigo_fonte')}</span></span>
        <button class="btn btn-primary btn-sm" id="btn-add-working">${t('projeto.adicionar_pasta')}</button>
      </div>
      <div id="working-folders-list" class="path-list"></div>
      <div class="drop-hint">${t('projeto.arraste_pastas_aqui')}</div>
    </div>
    <div class="workspace-section drop-section" id="section-main-file">
      <div class="workspace-section-header">
        <span>${t('projeto.arquivo_principal')} <span class="section-desc">${t('projeto.arquivo_que_inicia_o_programa')}</span></span>
        <button class="btn btn-primary btn-sm" id="btn-browse-main-file">${t('projeto.selecionar_arquivo')}</button>
      </div>
      <div id="main-file-display" class="folder-display hidden"></div>
      <button class="btn btn-muted btn-sm main-file-clear hidden" id="btn-clear-main-file">${t('projeto.remover')}</button>
      <div class="drop-hint">${t('projeto.arraste_o_arquivo_de_entrada')}</div>
    </div>
  </div>

  <!-- Preparar projeto -->
  <!-- Vazio de propósito: quem preenche é o preparar-template.js, logo depois
       deste arquivo no index.html. O painel saiu da aba Arquivos e chegou aqui,
       depois de Trabalho — que é onde a pasta raiz é definida, e sem raiz o
       Preparar não roda. (Sem crase neste comentário: ele mora dentro de um
       template literal, e a crase fecharia a string.) -->
  <div class="subtab-content hidden" id="subtab-preparar"></div>

  <!-- Remover e Contexto sem leitura: o mesmo componente (projeto-caminhos.js). -->
  ${_caminhosPainel('remover', t('comum.remover'),
    t('projeto.some_do_programa_inteiro_sem'),
    { toggle: 'btn-add-ignore-toggle', menu: 'add-ignore-menu',
      pasta: 'btn-add-ignore', arquivo: 'btn-add-ignore-file' })}
  ${_caminhosPainel('contexto', t('comum.contexto_sem_leitura'),
    t('projeto.nao_e_lido_quem_pede'),
    { toggle: 'btn-add-context-toggle', menu: 'add-context-menu',
      pasta: 'btn-add-context', arquivo: 'btn-add-context-file' })}

`;
