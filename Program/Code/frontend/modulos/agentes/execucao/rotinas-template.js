// ══════════════════════════════════════════════════ TEMPLATE: Sub-aba Rotinas
// Casca da sub-aba "Rotinas": filtros + containers de grupo. A casca da sub-aba
// "Visualizar" morava aqui também e saiu para
// `agentes/automacao/visualizar-template.js`, ao lado do JS que a preenche —
// era a única sub-aba de Automação com o markup numa pasta e o comportamento em
// outra. Os cards de cada agente são injetados separadamente por
// arquivos `*-template.js` ao lado do respectivo módulo de comportamento —
// eles vão parar no lugar certo porque `_agruparCards()` (rotinas.js) já
// localiza cada card pelo atributo `data-agente` e o move para o grupo
// correto, não importa onde ele foi inserido no DOM.
document.getElementById('asubtab-rotinas').innerHTML = `
<div class="agentes-layout">

  <!-- Duas dimensões independentes: COMO o artefato é produzido (Tipo) e QUEM
       o consome (Destino). O destino já foi só "para a máquina"; virou quatro
       porque "máquina" escondia consumidores com necessidades opostas — o que
       não cabe na janela do LM Studio é trivial para um assistente externo, e
       o inverso vale para custo por token. Os data-valor são chaves lidas
       por rotinas.js, não rótulos: mudar o texto do botão é seguro, mudar o
       data-valor obriga a reclassificar os 11 cards. -->
  <div class="agente-filtros">
    <span class="agente-filtros-lbl">${t('comum.tipo')}</span>
    <button class="agente-chip on" data-filtro="tipo" data-valor="det" title="${t('rotinas.nao_usa_modelo_de_linguagem')}">${t('rotinas.deterministico')}</button>
    <button class="agente-chip on" data-filtro="tipo" data-valor="llm" title="${t('rotinas.escrito_por_modelo_de_linguagem')}">${t('rotinas.llm')}</button>
    <span class="agente-filtros-sep"></span>
    <span class="agente-filtros-lbl">${t('comum.destino')}</span>
    <button class="agente-chip on" data-filtro="destino" data-valor="humano" title="${t('rotinas.documento_para_voce_ler')}">${t('rotinas.humano')}</button>
    <button class="agente-chip on" data-filtro="destino" data-valor="lmstudio" title="${t('rotinas.insumo_para_o_modelo_local')}">${t('rotinas.lm_studio')}</button>
    <button class="agente-chip on" data-filtro="destino" data-valor="externo" title="${t('rotinas.insumo_para_o_assistente_de')}">${t('rotinas.assistente_externo')}</button>
    <button class="agente-chip on" data-filtro="destino" data-valor="interno" title="${t('rotinas.encanamento_nem_voce_nem_nenhuma')}">${t('rotinas.o_proprio_programa')}</button>
    <span class="agente-filtros-sep"></span>
    <button class="agente-chip" id="btn-recolher-agentes">${t('rotinas.recolher_todos')}</button>
  </div>

  <!-- Legenda dos selos. Os cards têm seis estados e nenhum deles se explicava
       em lugar nenhum: "Pronto" e "Esperando" são a diferença entre uma rotina
       que ninguém pediu e uma que vai rodar daqui a pouco, e essa diferença é
       invisível sem legenda. Mesma construção da legenda de Acionamentos e da
       de Visualizar — as três barras de estado do programa se leem igual.
       Os selos aqui usam as MESMAS classes dos cards, e não cópias: mudar a
       cor de um estado muda a legenda junto, sem ninguém precisar lembrar. -->
  <div class="agente-legenda-bar">
    <span class="agente-legenda-lbl">${t('rotinas.selo')}</span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-idle">${t('comum.pronto')}</span> ${t('rotinas.nao_esta_na_fila')}</span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-esperando">${t('comum.esperando')}</span> ${t('rotinas.na_fila_do_ciclo')}</span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-bloqueado">${t('comum.outro_projeto')}</span> ${t('rotinas.a_janela_do_lm_studio')} <span class="agente-legenda-nota">${t('rotinas.so_no_revezamento')}</span></span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-running">${t('rotinas.executando')}</span> ${t('rotinas.rodando_agora')}</span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-dispensado">${t('comum.dispensada')}</span> ${t('rotinas.o_detector_nao_pediu')} <span class="agente-legenda-nota">${t('rotinas.nao_e_erro_e_o')}</span></span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-done">${t('comum.concluido')}</span> ${t('rotinas.terminou_inteiro')} <span class="agente-legenda-nota">${t('rotinas.na_espera_ativada')}</span></span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-parcial">${t('rotinas.concluido_com_n_erros')}</span> ${t('rotinas.faltou_pedaco')}</span>
    <span class="agente-legenda"><span class="agente-badge agente-badge-error">${t('comum.erro_2')}</span> ${t('rotinas.nao_terminou')}</span>
  </div>

  <!-- Os cards são distribuídos entre estes QUATRO grupos por rotinas.js,
       conforme o data-grupo de cada um. Assim a ordem visual não depende
       de onde o card foi inserido no DOM pelo respectivo template.

       ⚠️ OS TÍTULOS SÃO OS MESMOS DA SUB-ABA ACIONAMENTOS, palavra por palavra.
       As duas telas mostram as mesmas quinze rotinas e respondem perguntas
       diferentes sobre elas — lá "esta roda sozinha?", aqui "o que ela gerou?".
       Com agrupamentos diferentes, a mesma rotina aparecia em vizinhanças
       diferentes nas duas, e a pessoa tinha que reconstruir o mapa duas vezes.
       Antes desta padronização, a base e o freio ficavam dissolvidos dentro de
       "Independentes", que é justamente o que eles não são: não se escolhe. -->
  <div class="agente-sec-title" id="agente-sec-base">${t('rotinas.a_base_nao_se_escolhem')}</div>
  <div id="agente-grupo-base"></div>
  <div class="agente-sec-title" id="agente-sec-freio">${t('rotinas.o_freio_segura_o_ciclo')}</div>
  <div id="agente-grupo-freio"></div>
  <div class="agente-sec-title" id="agente-sec-ind">${t('rotinas.agentes_independentes_disparam_na_mu')}</div>
  <div id="agente-grupo-ind"></div>
  <div class="agente-sec-title" id="agente-sec-dep">${t('rotinas.agentes_dependentes_encadeiam_apos_p')}</div>
  <div id="agente-grupo-dep"></div>

</div>
`;
