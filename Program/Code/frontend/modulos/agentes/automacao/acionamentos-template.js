// ══════════════════════════════════════════════ TEMPLATE: Sub-aba Acionamentos
// Markup estático da sub-aba "Acionamentos" (Agentes). Extraído de index.html
// para manter o shell abaixo do limite de linhas da AMF.
document.getElementById('asubtab-acionamentos').innerHTML = `
<div class="ac-layout">

  <!-- Faixa de retomada. Aparece só quando o ciclo anterior não chegou ao
       fim. O registro existia em Pendências.json desde sempre e nunca era
       lido por ninguém: o programa sabia o que tinha ficado devendo e não
       tinha como contar. É BOTÃO, e não retomada automática — nada que
       chame o LM Studio recomeça sozinho. -->
  <div class="ac-retomar hidden" id="ac-retomar">
    <span class="ac-retomar-ic" aria-hidden="true">⏸</span>
    <span class="ac-retomar-texto" id="ac-retomar-texto"></span>
    <button class="btn btn-special btn-sm" id="btn-ac-retomar" data-trava-ia="rotinas" type="button" title="${t('acionamentos.roda_de_novo_so_as')}">${t('acionamentos.retomar_o_que_faltou')}</button>
    <button class="btn btn-muted btn-sm" id="btn-ac-retomar-dispensar" type="button" title="${t('acionamentos.esconde_a_faixa_o_registro')}">${t('acionamentos.dispensar')}</button>
  </div>

  <!-- Status global -->
  <div class="ac-global-status">
    <span class="ac-dot ac-dot-idle" id="ac-global-dot"></span>
    <span class="ac-global-label" id="ac-global-label">${t('acionamentos.nenhum_agente_ativado')}</span>
    <!-- Mesma legenda da sub-aba Visualizar, para as bolinhas desta aba
         não ficarem sem explicação. -->
    <span class="ac-legenda"><span class="ac-dot ac-dot-idle"></span> ${t('comum.parado_min')}</span>
    <span class="ac-legenda"><span class="ac-dot ac-dot-running"></span> ${t('comum.processando_min')}</span>
    <span class="ac-legenda"><span class="ac-dot ac-dot-active"></span> ${t('comum.concluido_min')}</span>
    <div class="ac-botoes">
      <button class="btn btn-negative btn-sm ac-botao-perigo" id="btn-ac-limpar" type="button" title="${t('acionamentos.escolha_quais_rotinas_apagar_uma')}">${t('acionamentos.limpar_dados_gerados')}</button>
      <button class="btn btn-muted btn-sm" id="btn-ac-desativar-tudo" type="button" title="${t('acionamentos.desliga_todos_os_acionamentos_e')}">${t('acionamentos.desativar_tudo')}</button>
      <button class="btn btn-primary btn-sm" id="btn-ac-ativar-principal" data-trava-ia="rotinas" type="button" title="${t('acionamentos.o_mesmo_que_ativar_tudo')}">${t('acionamentos.ativar_o_principal')}</button>
      <button class="btn btn-positive btn-sm" id="btn-ac-ativar-tudo" data-trava-ia="rotinas" type="button" title="${t('acionamentos.liga_todas_as_rotinas_gera')}">${t('acionamentos.ativar_tudo')}</button>
      <!-- ⚠️ Eram CINCO botões até 28/08/2026: os dois de partida, "⚡ Início
           rápido" e "🚀 Iniciar", saíram. Eles existiam só porque "Ativar tudo"
           ligava e ficava esperando uma próxima mudança que, num projeto já
           gerado, nunca vinha — alguém tinha que dar a partida. Desde que
           "Ativar tudo" passou a gerar o que falta na hora, os dois viraram um
           caminho a mais para o mesmo lugar. ⛔ NÃO devolvê-los: o que ficou
           no lugar deles é o "Ativar o principal", que é um RECORTE do "Ativar
           tudo" (mesmo comportamento, quatro rotinas a menos), e não um modo
           de partida à parte. Ver _AC_FORA_DO_PRINCIPAL, em
           acionamentos_config.py. (Sem crases — ver o aviso mais abaixo.)
           Um motivo para os botões acima e para os ⟳ de cada rotina: o
           que trava todos eles é sempre a mesma coisa — outra ponta usando a
           janela do LM Studio. Ver modulos/trava-ia.js. -->
      <span class="trava-motivo hidden" data-trava-ia-motivo="rotinas"></span>
    </div>
    <!-- A legenda em prosa que ficava aqui saiu: ela repetia, palavra por
         palavra, o atributo title dos três botões logo acima — e o title
         aparece com o mouse em cima, no botão que a pessoa está pensando em
         clicar. Duas cópias do mesmo texto, uma delas ocupando a faixa inteira
         de forma permanente. Se um dia o comportamento dos botões mudar, o
         texto a corrigir é o title.
         ⚠️ Sem crases neste comentário: ele está dentro de um template
         literal, e uma crase aqui fecha a string (já quebrou duas vezes). -->
  </div>

  <!-- Legenda de Tipo e Destino, que ficava na aba Rotinas (D144). Cada chip
       liga/desliga as linhas cujo tipo ou destino é só aquele; todos nascem
       ligados. Os valores (det, llm, humano…) vêm de EXPLICACOES_ROTINAS
       (explicacoes-dados.js) e são lidos por acionamentos.js, que marca cada
       linha com data-tipo e data-destino ao montar. -->
  <div class="agente-filtros" id="ac-filtros">
    <span class="agente-filtros-lbl">${t('comum.tipo')}</span>
    <button class="agente-chip on" type="button" data-ac-filtro="tipo" data-valor="det" title="${t('acionamentos.nao_usa_modelo_de_linguagem')}"><span data-icone-rotina="selo-det" data-icone-tam="14"></span> ${t('acionamentos.deterministico')}</button>
    <button class="agente-chip on" type="button" data-ac-filtro="tipo" data-valor="llm" title="${t('acionamentos.escrito_por_modelo_de_linguagem')}"><span data-icone-rotina="selo-ia" data-icone-tam="14"></span> ${t('acionamentos.com_ia')}</button>
    <span class="agente-filtros-sep"></span>
    <span class="agente-filtros-lbl">${t('comum.destino')}</span>
    <button class="agente-chip on" type="button" data-ac-filtro="destino" data-valor="humano" title="${t('acionamentos.documento_para_voce_ler')}"><span data-icone-rotina="destino-humano" data-icone-tam="14"></span> ${t('acionamentos.humano')}</button>
    <button class="agente-chip on" type="button" data-ac-filtro="destino" data-valor="lmstudio" title="${t('acionamentos.insumo_para_o_modelo_local')}"><span data-icone-rotina="destino-lmstudio" data-icone-tam="14"></span> ${t('acionamentos.lm_studio')}</button>
    <button class="agente-chip on" type="button" data-ac-filtro="destino" data-valor="externo" title="${t('acionamentos.insumo_para_o_assistente_de')}"><span data-icone-rotina="destino-externo" data-icone-tam="14"></span> ${t('comum.assistente_externo')}</button>
    <button class="agente-chip on" type="button" data-ac-filtro="destino" data-valor="interno" title="${t('acionamentos.encanamento_nem_voce_nem_nenhuma')}"><span data-icone-rotina="destino-interno" data-icone-tam="14"></span> ${t('acionamentos.o_proprio_programa')}</button>
  </div>

  <!-- A BASE. Detector, Hashes e Sincronia não são etapas que se escolhem:
       são a fundação do ciclo, e rodam sempre que qualquer rotina abaixo
       estiver ligada. Nenhuma tem interruptor — o selo diz "Sempre".
       ⚠️ Sem crases neste comentário: ele está dentro de um template literal.
       Os selos "Sempre" NÃO têm data-agent, e é isso que impede
       _acWireToggles de tratá-los como interruptor. Quem os identifica é
       data-agent-fixo. -->
  <div class="ac-section ac-section-base">
    <div class="ac-section-title">${t('acionamentos.a_base_nao_se_escolhem')}</div>

    <div class="ac-agent-row" data-agent-linha="detector" id="ac-detector-row">
      <span class="ac-run-once-vazio" aria-hidden="true"></span>
      <button class="ac-toggle fixo" data-agent-fixo="detector" type="button" disabled title="${t('acionamentos.nao_se_liga_nem_se')}">${t('acionamentos.sempre')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="detector" id="ac-detector-dot"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="detector"></span>
          <span class="ac-agent-name">${t('comum.detector')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="detector">&mdash;</span>
          <span class="ac-agent-count" data-agent-count="detector"></span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.ve_o_que_mudou_e')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="detector" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="hashes">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="hashes" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle fixo" data-agent-fixo="hashes" type="button" disabled title="${t('acionamentos.nao_se_liga_nem_se')}">${t('acionamentos.sempre')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="hashes"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="hashes"></span>
          <span class="ac-agent-name">${t('comum.hashes')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="hashes">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.guarda_o_hash_do_conteudo')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="hashes" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="sincronia">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="sincronia" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle fixo" data-agent-fixo="sincronia" type="button" disabled title="${t('acionamentos.nao_se_liga_nem_se')}">${t('acionamentos.sempre')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="sincronia"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="sincronia"></span>
          <span class="ac-agent-name">${t('comum.sincronia')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="sincronia">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.arquivo_movido_ou_renomeado_move')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="sincronia" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <!-- O REVEZAMENTO fecha a base, e não a abre: as três de cima RODAM (nesta
         ordem), ele não roda nada. O que ele faz é decidir QUANDO qualquer uma
         delas pode começar, porque a janela do LM Studio é uma só.
         Sem &#8635;: não há o que "atualizar agora" num portão. -->
    <div class="ac-agent-row" data-agent-linha="revezamento" id="ac-revezamento-row">
      <span class="ac-run-once-vazio" aria-hidden="true"></span>
      <button class="ac-toggle fixo" data-agent-fixo="revezamento" type="button" disabled title="${t('acionamentos.nao_se_liga_nem_se_2')}">${t('acionamentos.sempre')}</button>
      <span class="ac-dot ac-dot-idle" id="ac-revezamento-dot"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="revezamento"></span>
          <span class="ac-agent-name">${t('comum.revezamento')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" id="ac-revezamento-estado">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.a_janela_do_lm_studio')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="revezamento" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>
  </div>

  <!-- O FREIO. A Espera não dispara nada — quem dispara é o Detector. Ela só
       segura N segundos sem mudança nova e libera. Esta, sim, com interruptor. -->
  <div class="ac-section">
    <div class="ac-section-title">${t('acionamentos.o_freio_segura_o_ciclo')}</div>
    <div class="ac-agent-row" data-agent-linha="espera" id="ac-espera-row">
      <span class="ac-run-once-vazio" aria-hidden="true"></span>
      <button class="ac-toggle" data-agent="espera" data-trigger="on" id="ac-espera-status">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" id="ac-espera-dot"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="espera"></span>
          <span class="ac-agent-name">${t('comum.espera')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" id="ac-espera-debounce">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.o_detector_avisa_que_algo')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="espera" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>
  </div>

  <!-- Agentes independentes -->
  <div class="ac-section">
    <div class="ac-section-title">${t('acionamentos.agentes_independentes_disparam_na_mu')}</div>

    <div class="ac-agent-row" data-agent-linha="indice-codigo">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="indice-codigo" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="indice-codigo" data-trigger="file_change">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="indice-codigo"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="indice-codigo"></span>
          <span class="ac-agent-name">${t('comum.indice_do_codigo')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="indice-codigo">&mdash;</span>
        </div>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="indice-codigo" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="identificadores">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="identificadores" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="identificadores" data-trigger="file_change">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="identificadores"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="identificadores"></span>
          <span class="ac-agent-name">${t('comum.indice_de_identificadores')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="identificadores">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.enxerga_o_acoplamento_que_o')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="identificadores" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="grafo-imports">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="grafo-imports" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="grafo-imports" data-trigger="file_change">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="grafo-imports"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="grafo-imports"></span>
          <span class="ac-agent-name">${t('comum.grafo_de_imports')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="grafo-imports">&mdash;</span>
        </div>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="grafo-imports" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="bibliotecas">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="bibliotecas" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="bibliotecas" data-trigger="file_change">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="bibliotecas"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="bibliotecas"></span>
          <span class="ac-agent-name">${t('comum.bibliotecas')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="bibliotecas">&mdash;</span>
        </div>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="bibliotecas" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="comentarios">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="comentarios" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="comentarios" data-trigger="file_change">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="comentarios"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="comentarios"></span>
          <span class="ac-agent-name">${t('comum.comentarios')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="comentarios">&mdash;</span>
        </div>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="comentarios" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="doc-tecnica">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="doc-tecnica" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="doc-tecnica" data-trigger="file_change">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="doc-tecnica"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="doc-tecnica"></span>
          <span class="ac-agent-name">${t('comum.documentacao_tecnica')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-selo" data-tipo="llm" data-icone-rotina="selo-ia" data-icone-tam="14" title="${t('comum.escrito_por_llm')}"></span>
          <span class="ac-agent-count" data-agent-count="doc-tecnica"></span>
          <span class="ac-last-run" data-last-run="doc-tecnica">&mdash;</span>
        </div>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="doc-tecnica" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>
  </div>

  <!-- Agentes dependentes -->
  <div class="ac-section">
    <div class="ac-section-title">${t('acionamentos.agentes_dependentes_encadeiam_apos_p')}</div>

    <div class="ac-agent-row" data-agent-linha="resumo-pastas">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="resumo-pastas" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="resumo-pastas" data-trigger="chain">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="resumo-pastas"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="resumo-pastas"></span>
          <span class="ac-agent-name">${t('comum.resumo_de_pastas')}</span>
          <span class="ac-selo" data-tipo="llm" data-icone-rotina="selo-ia" data-icone-tam="14" title="${t('comum.escrito_por_llm')}"></span>
          <span class="ac-agent-count" data-agent-count="resumo-pastas"></span>
          <span class="ac-last-run" data-last-run="resumo-pastas">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.aguarda_documentacao_tecnica')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="resumo-pastas" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="indice-navegacao">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="indice-navegacao" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="indice-navegacao" data-trigger="chain">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="indice-navegacao"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="indice-navegacao"></span>
          <span class="ac-agent-name">${t('comum.indice_de_navegacao')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="indice-navegacao">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.aguarda_documentacao_tecnica')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="indice-navegacao" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="glossario">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="glossario" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="glossario" data-trigger="chain">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="glossario"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="glossario"></span>
          <span class="ac-agent-name">${t('comum.glossario')}</span>
          <span class="ac-selo" data-tipo="llm" data-icone-rotina="selo-ia" data-icone-tam="14" title="${t('comum.escrito_por_llm')}"></span>
          <span class="ac-last-run" data-last-run="glossario">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.aguarda_documentacao_tecnica')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="glossario" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="pipeline">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="pipeline" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="pipeline" data-trigger="chain">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="pipeline"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="pipeline"></span>
          <span class="ac-agent-name">${t('comum.pipeline')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-selo" data-tipo="llm" data-icone-rotina="selo-ia" data-icone-tam="14" title="${t('comum.escrito_por_llm')}"></span>
          <span class="ac-last-run" data-last-run="pipeline">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.aguarda_grafo_de_imports')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="pipeline" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>

    <div class="ac-agent-row" data-agent-linha="embedding">
      <button class="ac-run-once" data-trava-ia="rotinas" data-run-agent="embedding" title="${t('acionamentos.roda_so_esta_rotina_agora')}">${t('comum.processar')}</button>
      <button class="ac-toggle" data-agent="embedding" data-trigger="chain">${t('comum.desativado')}</button>
      <span class="ac-dot ac-dot-idle" data-agent-dot="embedding"></span>
      <div class="ac-agent-info">
        <div class="ac-agent-name-row">
          <span class="ac-agent-icon" data-icone-rotina="embedding"></span>
          <span class="ac-agent-name">${t('comum.embedding_semantico')}</span>
          <span class="ac-selo" data-tipo="det" data-icone-rotina="selo-det" data-icone-tam="14" title="${t('comum.deterministico_nao_usa_llm')}"></span>
          <span class="ac-last-run" data-last-run="embedding">&mdash;</span>
        </div>
        <span class="ac-dep-hint">${t('acionamentos.aguarda_documentacao_tecnica_e_resum')}</span>
      </div>
      <button class="btn btn-muted btn-xs" type="button" data-visualizar-rotina="embedding" title="${t('acionamentos.mostra_esta_rotina_no_desenho')}">${t('comum.visualizar')}</button>
    </div>
  </div>

</div><!-- /ac-layout -->
`;

rotinaIconesPintar(document.getElementById('asubtab-acionamentos'));
