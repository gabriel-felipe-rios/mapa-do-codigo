// ══════════════════════════════════════════════ TEMPLATE: Aba Mapas
// Markup estático da aba "Mapas" (Matriz de Dependências, Hotspots, Dispersão,
// Proporção, Treemap, Sunburst e as telas de dados). Extraído de index.html para
// manter o
// shell abaixo do limite de linhas da AMF. Não usa mais Cytoscape — todo
// gráfico força-dirigido saiu; os formatos agora achatam a informação
// (matriz, barra, dispersão, rosca, medidor).
document.getElementById('tab-mapas').innerHTML = `
  <div class="subtabs-bar" data-taborder-group="mapas_subtabs" data-taborder-label="${t('tab.order.sub_abas_de_mapas')}" data-taborder-parent="tab-mapas">
    <button class="mapas-tab-btn active" data-mapa="mapa-pipeline">${t('comum.pipeline')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-estrutura">${t('mapas.estrutura')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-matriz">${t('mapas.matriz_de_dependencias')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-matriz-io">${t('comum.operacoes_de_disco')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-hotspots">${t('mapas.hotspots')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-dispersao">${t('mapas.dispersao')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-proporcao">${t('mapas.proporcao')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-treemap">${t('mapas.treemap')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-sunburst">${t('mapas.sunburst')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-fluxos">${t('mapas.fluxos')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-estado">${t('mapas.estado_do_programa')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-sem-uso">${t('mapas.codigo_sem_uso')}</button>
    <button class="mapas-tab-btn"        data-mapa="mapa-hierarquia-classes">${t('mapas.hierarquia_de_classes')}</button>
  </div>

  <!-- Painel de controles — zoom da Matriz (reaproveitado do antigo DSM) -->
  <div id="dsm-controls" class="mapas-controls-panel" style="display:none">
    <div class="mapas-ctrl-row">
      <label class="mapas-ctrl-label">${t('mapas.zoom')}</label>
      <input type="range" id="ctrl-dsm-zoom" min="0.3" max="3" step="0.05" value="1">
      <span class="mapas-ctrl-val" id="ctrl-dsm-zoom-val">1×</span>
    </div>
  </div>

  <!-- Pipeline — a antiga Assistente › Visualizar pipeline. Só desenha o que
       a rotina Pipeline gravou; o conteúdo (sub-abas Leituras e Mapa em
       níveis) vem de mapas-pipeline-template.js, que carrega depois deste. -->
  <div class="mapas-tab-content active" id="mapa-pipeline"></div>

  <!-- Estrutura — os antigos Resumo indexado e Resumo completo de Projeto, com
       um alternador. O conteúdo vem de mapas-estrutura-template.js. -->
  <div class="mapas-tab-content hidden" id="mapa-estrutura"></div>

  <!-- Matriz de Dependências (ex-DSM) -->
  <div class="mapas-tab-content hidden" id="mapa-matriz">
    <div class="mapa-header">
      <div class="mapa-header-left">
        <span class="mapa-caminho" id="matriz-caminho"></span>
      </div>
      <div class="mapa-header-right">
        <button class="ajuda-btn" type="button" data-ajuda="${t('mapas.linha_importa_coluna_clique_num')}" data-icone-rotina="info" data-icone-tam="20" title="${t('comum.o_que_e_isto')}" aria-label="${t('comum.o_que_e_isto')}"></button>
        <span class="mp-busca-wrap">
          <input type="search" class="bsa-input mp-busca" id="matriz-busca" placeholder="${t('comum.buscar_arquivo_2')}" autocomplete="off">
          <div class="mp-sugestoes hidden" id="matriz-sugestoes"></div>
        </span>
        <label class="toggle-pill" id="matriz-semdeps" title="${t('mapas.traz_de_volta_as_linhas')}">
          <div class="toggle-track"><div class="toggle-knob"></div></div>
          <span class="toggle-label">${t('mapas.mostrar_sem_dependencias')}</span>
        </label>
        <div class="mapa-toggle" id="matriz-modo-toggle">
          <button class="mapa-toggle-btn active" data-modo="arquivo">${t('comum.por_arquivo')}</button>
          <button class="mapa-toggle-btn"        data-modo="pasta">${t('mapas.por_pasta')}</button>
        </div>
        <span class="mapa-stat" id="matriz-stat"></span>
        <button class="btn btn-primary btn-sm" id="btn-analyze-matriz">${t('mapas.analisar')}</button>
      </div>
    </div>
    <div class="mapa-container mapa-container--dsm" id="dsm-outer" data-so-vista="matriz">
      <div id="dsm-pan-wrap">
        <div id="dsm-container">
          <div class="mapa-placeholder">${t('mapas.clique_em_analisar_para_gerar')}</div>
        </div>
      </div>
    </div>
  </div>

  <!-- Operações de disco (era Matriz de I/O) — irmã da Matriz de Dependências, com um eixo diferente.
       Lá as duas pontas são a mesma lista de arquivos ("linha importa coluna").
       Aqui a linha é o código e a coluna é a OPERAÇÃO, porque o alvo no disco
       não existe no código-fonte: é montado em execução, a partir das pastas
       que o usuário configura. Ver a discussão em
       Saída dos comandos/Discussões/Base de dados do Mapa de IO/ .
       (Sem crase neste comentário: o markup inteiro é um template literal.) -->
  <div class="mapas-tab-content hidden" id="mapa-matriz-io">
    <div class="mapa-header">
      <div class="mapa-header-left">
        <span class="mapa-caminho" id="mio-matriz-caminho"></span>
      </div>
      <div class="mapa-header-right">
        <button class="ajuda-btn" type="button" id="mio-ajuda" data-ajuda-base="O que cada arquivo faz no disco. Linha executa, coluna é a operação." data-ajuda="${t('mapas.o_que_cada_arquivo_faz')}" data-icone-rotina="info" data-icone-tam="20" title="${t('comum.o_que_e_isto')}" aria-label="${t('comum.o_que_e_isto')}"></button>
        <!-- Toggle segmentado com 2 opções — o caso padrão do componente.
             O que ele troca é o quanto o EIXO DAS COLUNAS abre: as 5 famílias,
             ou os 10 tipos que o Mapa de I/O já usa. -->
        <div class="mapa-toggle" id="mio-matriz-vista-toggle">
          <button class="mapa-toggle-btn active" data-vista="matriz">${t('mapas.matriz')}</button>
          <button class="mapa-toggle-btn"        data-vista="agrupada">${t('mapas.agrupada_por_pasta')}</button>
        </div>
        <div class="mapa-toggle hidden" id="mio-matriz-linhas-toggle" data-so-vista="agrupada" title="${t('mapas.o_que_cada_linha_representa')}">
          <button class="mapa-toggle-btn active" data-modo="arquivo">${t('mapas.linhas_arquivo')}</button>
          <button class="mapa-toggle-btn"        data-modo="pasta">${t('mapas.linhas_pasta')}</button>
        </div>
        <span class="mp-busca-wrap">
          <input type="search" class="bsa-input mp-busca" id="mio-matriz-busca" placeholder="${t('comum.buscar_arquivo_2')}" autocomplete="off">
          <div class="mp-sugestoes hidden" id="mio-matriz-sugestoes"></div>
        </span>
        <div class="mapa-toggle" id="mio-matriz-modo-toggle">
          <button class="mapa-toggle-btn active" data-modo="resumida">${t('mapas.resumida')}</button>
          <button class="mapa-toggle-btn"        data-modo="detalhada">${t('mapas.detalhada')}</button>
        </div>
        <span class="mapa-stat" id="mio-matriz-stat"></span>
        <button class="btn-icon" id="btn-mio-matriz-expandir" data-so-vista="matriz" title="${t('mapas.abrir_todas_as_pastas')}">⊞</button>
        <button class="btn-icon" id="btn-mio-matriz-retrair" data-so-vista="matriz" title="${t('mapas.fechar_todas_as_pastas')}">⊟</button>
        <button class="btn btn-primary btn-sm" id="btn-analyze-matriz-io">${t('mapas.analisar')}</button>
      </div>
    </div>
    <div class="mapa-container mapa-container--scroll">
      <!-- Cobertura por linguagem e aviso de fonte: valem para as duas vistas. -->
      <div class="mio-matriz-mesa" data-so-vista="matriz">
        <div id="mio-matriz-grade">
          <div class="mapa-placeholder">${t('comum.carregando')}</div>
        </div>
        <div class="mio-matriz-painel" id="mio-matriz-painel">
          <div class="mio-matriz-painel-vazio">${t('mapas.clique_numa_celula_para_ver')}</div>
        </div>
      </div>
      <div id="mio-matriz-agrupada" class="hidden" data-so-vista="agrupada"></div>
    </div>
    <div class="mio-matriz-legenda" id="mio-matriz-legenda" data-so-vista="matriz"></div>
  </div>

  <!-- Hotspots -->
  <div class="mapas-tab-content hidden" id="mapa-hotspots">
    <div class="mapa-header">
      <div class="mapa-header-left">
      </div>
      <div class="mapa-header-right">
        <button class="ajuda-btn" type="button" data-ajuda="${t('mapas.ranking_dos_arquivos_funcoes_que')}" data-icone-rotina="info" data-icone-tam="20" title="${t('comum.o_que_e_isto')}" aria-label="${t('comum.o_que_e_isto')}"></button>
        <div class="mapa-toggle" id="hotspots-modo-toggle">
          <button class="mapa-toggle-btn active" data-modo="linhas">${t('mapas.mais_linhas_de_codigo')}</button>
          <button class="mapa-toggle-btn" data-modo="tokens">${t('mapas.mais_tokens')}</button>
          <button class="mapa-toggle-btn" data-modo="chamadas">${t('mapas.mais_chamados')}</button>
        </div>
        <!-- Quantos entram no ranking. Barra separada da de cima porque são duas
             perguntas: aquela escolhe o critério, esta o tamanho da lista. -->
        <div class="mapa-toggle" id="hotspots-topo-toggle">
          <button class="mapa-toggle-btn"        data-topo="5">5</button>
          <button class="mapa-toggle-btn active" data-topo="15">15</button>
          <button class="mapa-toggle-btn"        data-topo="30">30</button>
          <button class="mapa-toggle-btn"        data-topo="50">50</button>
        </div>
        <span class="mapa-stat" id="hotspots-stat"></span>
        <button class="btn btn-utility btn-sm" id="btn-hotspots-copiar-todos">${t('mapas.copiar_todos')}</button>
      </div>
    </div>
    <div class="mapa-container mapa-container--scroll" id="hotspots-container">
      <div class="mapa-placeholder">${t('mapas.carregando_ranking')}</div>
    </div>
  </div>

  <!-- Dispersão -->
  <div class="mapas-tab-content hidden" id="mapa-dispersao">
    <div class="mapa-header">
      <div class="mapa-header-left">
      </div>
      <div class="mapa-header-right">
        <span class="mp-busca-wrap mapa-busca-topo">
          <input type="search" class="bsa-input mp-busca" id="dispersao-busca" placeholder="${t('comum.buscar_arquivo_2')}" autocomplete="off" style="width:100%">
          <div class="mp-sugestoes hidden" id="dispersao-sugestoes"></div>
        </span>
        <button class="ajuda-btn" type="button" data-ajuda="${t('mapas.cada_ponto_e_um_arquivo')}" data-icone-rotina="info" data-icone-tam="20" title="${t('comum.o_que_e_isto')}" aria-label="${t('comum.o_que_e_isto')}"></button>
        <div class="mapa-toggle" id="dispersao-modo-toggle">
          <button class="mapa-toggle-btn active" data-modo="dependencias">${t('mapas.linhas_dependencias')}</button>
          <button class="mapa-toggle-btn"        data-modo="dependentes">${t('mapas.linhas_chamado_por')}</button>
        </div>
        <span class="mapa-stat" id="dispersao-stat"></span>
      </div>
    </div>
    <div class="mapa-container mapa-container--scroll" id="dispersao-container">
      <div class="mapa-placeholder">${t('mapas.carregando_dispersao')}</div>
    </div>
  </div>

  <!-- Proporção -->
  <div class="mapas-tab-content hidden" id="mapa-proporcao">
    <div class="mapa-container mapa-container--scroll" id="proporcao-container">
      <div class="mapa-placeholder">${t('mapas.carregando_proporcao')}</div>
    </div>
  </div>

  <!-- Treemap -->
  <div class="mapas-tab-content hidden" id="mapa-treemap">
    <div class="mapa-header">
      <div class="mapa-header-left">
      </div>
      <div class="mapa-header-right">
        <div class="mapa-toggle" id="treemap-cor-toggle">
          <button class="mapa-toggle-btn active" data-cor="linguagem">${t('mapas.linguagem')}</button>
          <button class="mapa-toggle-btn" data-cor="complexidade" title="${t('mapas.complexidade_ciclomatica_verde_simpl')}">${t('mapas.complexidade')}</button>
        </div>
        <span class="mapa-stat" id="treemap-stat"></span>
        <button class="btn btn-utility btn-sm" id="btn-treemap-enquadrar" title="${t('mapas.volta_ao_desenho_inteiro_o')}">${t('mapas.enquadrar')}</button>
        <button class="btn btn-primary btn-sm" id="btn-analyze-treemap">${t('mapas.analisar')}</button>
      </div>
    </div>
    <div class="mapa-container" id="treemap-container">
      <div class="mapa-placeholder">${t('mapas.clique_em_analisar_para_gerar_2')}</div>
    </div>
  </div>

  <!-- Sunburst -->
  <div class="mapas-tab-content hidden" id="mapa-sunburst">
    <div class="mapa-header">
      <div class="mapa-header-left">
        <!-- O arco sob o cursor. Já foi uma etiqueta flutuante no miolo da
             rosca, mas ela é ancorada na tela e o desenho se move com o
             zoom/pan: bastava ampliar para o texto cair em cima dos arcos. -->
        <span class="mapa-desc sunburst-hover" id="sunburst-hover"></span>
      </div>
      <div class="mapa-header-right">
        <span class="mapa-stat" id="sunburst-stat"></span>
        <button class="btn btn-primary btn-sm" id="btn-analyze-sunburst">${t('mapas.analisar')}</button>
      </div>
    </div>
    <div class="mapa-container" id="sunburst-container">
      <div class="mapa-placeholder">${t('mapas.clique_em_analisar_para_gerar_3')}</div>
    </div>
  </div>

  <!-- As telas de dados (Fase 06): só leem o que as rotinas já gravaram. O
       conteúdo de cada uma vem do mapas-NOME-template.js de mesmo nome. -->
  <div class="mapas-tab-content hidden" id="mapa-fluxos"></div>
  <div class="mapas-tab-content hidden" id="mapa-estado"></div>
  <div class="mapas-tab-content hidden" id="mapa-sem-uso"></div>
  <div class="mapas-tab-content hidden" id="mapa-hierarquia-classes"></div>
`;
