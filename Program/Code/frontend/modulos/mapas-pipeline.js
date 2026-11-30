// ══════════════════════════════════ MAPA: Pipeline › Leituras ══
// A casca: estado, carga, cabeçalho e os controles da barra. Cada leitura mora no
// seu arquivo (`-listas.js` tem o Trilho numerado, as Cadeias e o Quadro por fase;
// `-sequencia.js`, a Sequência; `-markdown.js`, o Markdown); as peças que elas
// dividem estão em `-pecas.js`; os dados e as contagens, em `-dados.js`; e a lista
// de cadeias à esquerda, em `-trilha.js`.
//
// Cinco leituras do que a rotina Pipeline JÁ gravou (`_niveis.json`): uma pergunta
// por leitura. Esta tela NÃO chama o modelo em nenhum controle, e não pede dado
// novo à rotina (P4): lê do disco e desenha. Ela nunca teve agente próprio — quem
// roda a rotina é o card dela em Automação › Rotinas.
//
// O que ficou é a ESCUTA: `vpOnPipelineProgress` continua ligada, para que rodar a
// rotina lá em Automação com esta tela aberta atualize o desenho sozinho quando
// terminar.

let _vpInited = false;
let _vpDados = null;          // o `_niveis.json` adaptado por `vpAdaptarNiveis`
let _vpLeitura = 'trilho';
let _vpCadeia = 'todas';      // 'todas' ou o id da cadeia (C1, C2…)
let _vpFiltro = '';
let _vpMarkdown = null;       // o texto do Markdown, lido só quando essa leitura abre

// O que cada leitura responde. A pergunta aparece na tela, logo abaixo da barra
// (D39); o texto de baixo diz o que se vê.
const VP_LEITURAS = {
  trilho:    { nome: t('mapas.pipeline.trilho_numerado_2'), pergunta: t('mapas.pipeline.o_que_acontece_passo_a'),
               texto: t('mapas.pipeline.cada_passo_com_a_funcao') },
  sequencia: { nome: t('mapas.pipeline.sequencia'), pergunta: t('mapas.pipeline.quem_chama_quem_e_em'),
               texto: t('mapas.pipeline.uma_linha_por_chamada_quem') },
  cadeias:   { nome: t('comum.cadeias'), pergunta: t('mapas.pipeline.o_que_cada_fluxo_faz'),
               texto: t('mapas.pipeline.uma_ficha_por_cadeia_o') },
  quadro:    { nome: t('mapas.pipeline.quadro_por_fase'), pergunta: t('mapas.pipeline.o_que_acontece_em_cada'),
               texto: t('mapas.pipeline.colunas_por_fase_com_os') },
  markdown:  { nome: t('mapas.pipeline.markdown'), pergunta: t('mapas.pipeline.o_texto_completo_como_esta'),
               texto: t('mapas.pipeline.o_pipeline_md_inteiro_areas') },
};

// Chamado por `_abrirMapa` (mapas.js) toda vez que o mapa Pipeline fica à vista —
// inclusive ao voltar de outra aba de projeto.
function renderPipeline() {
  if (!_vpInited) {
    _vpInited = true;
    document.getElementById('btn-vp-recarregar').addEventListener('click', () => vpCarregar(true));
    document.getElementById('btn-vp-ajuda').addEventListener('click', vpAbrirAjuda);
    document.getElementById('btn-vp-ajuda-fechar').addEventListener('click', vpFecharAjuda);
    document.getElementById('modal-vp-ajuda').addEventListener('click', evento => {
      if (evento.target.id === 'modal-vp-ajuda') vpFecharAjuda();
    });
    document.getElementById('btn-vp-copiar').addEventListener('click', vpCopiarMarkdown);
    document.getElementById('vp-busca').addEventListener('input', function () {
      _vpFiltro = this.value; vpAplicarFiltro();
    });

    // O mesmo helper que os Mapas usam. Antes esta tela reimplementava o laço à
    // mão, e as duas cópias já tinham divergido no tratamento de `disabled`.
    _wireToggle('vp-leitura-toggle', 'leitura', leitura => {
      _vpLeitura = leitura;
      vpDesenhar();
    });

    vpLigarTrilha();
    vpLigarSubabas();
  }
  vpCarregar(false);
  // Voltou à vista com o Mapa em níveis na frente (outra aba, outro projeto): ele
  // confere o projeto e relê se precisar.
  if (document.getElementById('vp-sub-niveis').classList.contains('active')) mnAbrir();
}

// Leituras · Mapa em níveis. O mapa só monta na primeira vez que é aberto: ele
// mede texto e enquadra pela largura do palco, e escondido o palco não tem largura
// nenhuma.
function vpLigarSubabas() {
  const botoes = document.querySelectorAll('#vp-subabas [data-vpsub]');
  botoes.forEach(b => b.addEventListener('click', () => {
    botoes.forEach(x => {
      x.classList.toggle('active', x === b);
      document.getElementById(x.dataset.vpsub).classList.toggle('active', x === b);
    });
    if (b.dataset.vpsub === 'vp-sub-niveis') mnAbrir();
  }));
}

// ── Dados ────────────────────────────────────────────────────────────────────

async function vpCarregar(avisar) {
  const projeto = currentProject;
  const r = await window.pywebview.api.get_mapa_niveis_result(projeto);
  if (projeto !== currentProject) return;   // trocou de aba de projeto no meio da ida

  if (!r.success) {
    _vpDados = null;
    _vpMarkdown = null;
    // O texto diz PARA ONDE ir: sem botão nesta tela, «gere o pipeline» sozinho
    // deixaria a pessoa procurando um controle que não existe aqui.
    document.getElementById('vp-titulo').textContent =
      r.error || t('mapas.pipeline.nenhum_pipeline_ainda_rode_a');
    document.getElementById('vp-titulo-sub').textContent = '';
    document.getElementById('vp-metricas').innerHTML = '';
    document.getElementById('vp-trilha').innerHTML = '';
    document.getElementById('vp-area').innerHTML = '';
    return;
  }
  _vpDados = vpAdaptarNiveis(r);
  _vpMarkdown = null;
  if (_vpCadeia !== 'todas' && !_vpDados.cadeias.some(c => c.id === _vpCadeia)) _vpCadeia = 'todas';
  vpCabecalho();
  vpDesenhar();
  if (avisar) vpStatus(t('mapas.pipeline.recarregado_do_disco_nenhuma_chamada'));
}

// Chamado por pipelineAgentProgress (modulos/agentes/indexacao/pipeline.js): a
// rotina é uma só, e as telas que a mostram ouvem o mesmo progresso. Aqui isso é
// escuta pura — o disparo mora só no card de Automação › Rotinas —, e é o que faz
// esta tela se redesenhar sozinha quando a rotina termina lá.
function vpOnPipelineProgress(data) {
  if (data.status === 'running') { if (data.etapa) vpStatus(data.etapa); return; }
  if (data.status !== 'done' && data.status !== 'error') return;
  vpStatus(data.status === 'done'
    ? `${t('mapas.pipeline.pipeline_gerado_passos_em_cadeias', [data.passos, data.cadeias])}`
    : (t('comum.erro') + ' ') + data.error);
  if (data.status === 'done') { vpCarregar(false); mnRecarregarSeAberto(); }
}

function vpStatus(texto) {
  const el = document.getElementById('vp-status');
  if (el) el.textContent = texto;
}

// ── Cabeçalho ──────────────────────────────────────────────────────────────

function vpCabecalho() {
  const m = vpMetricas(_vpDados.cadeias);
  document.getElementById('vp-titulo').textContent = '';
  document.getElementById('vp-titulo-sub').textContent = '';
  const gerado = document.getElementById('vp-gerado');
  if (gerado) gerado.textContent = _vpDados.geradoEm ? `${t('mapas.pipeline.gerado_em', [_vpDados.geradoEm])}` : '';
  document.getElementById('vp-metricas').innerHTML = `
    <div class="vp-metrica vp-m-cadeias" title="${t('mapas.pipeline.fluxos_independentes_nenhum_passo_de')}"><b>${m.cadeias}</b><span>${t('comum.cadeias')}</span></div>
    <div class="vp-metrica vp-m-passos" title="${t('mapas.pipeline.cada_chamada_individual_encontrada_n')}"><b>${m.passos}</b><span>${t('mapas.pipeline.passos')}</span></div>
    <div class="vp-metrica vp-m-ligacoes" title="${t('mapas.pipeline.pares_origem_destino_distintos_em')}"><b>${m.ligacoes}</b><span>${t('comum.ligacoes')}</span></div>
    <div class="vp-metrica vp-m-fases" title="${t('mapas.pipeline.profundidade_do_fluxo_a_fase')}"><b>${m.fases}</b><span>${t('mapas.pipeline.fases')}</span></div>`;
}

// ── Desenho ──────────────────────────────────────────────────────────────────

function vpDesenhar() {
  const area = document.getElementById('vp-area');
  if (!area || !_vpDados) return;

  const leitura = VP_LEITURAS[_vpLeitura];
  ajudaDefinir(document.getElementById('vp-ajuda-leitura'), `${leitura.nome} — ${leitura.pergunta}\n${leitura.texto}`);

  const soMarkdown = _vpLeitura === 'markdown';
  document.getElementById('vp-md').classList.toggle('hidden', !soMarkdown);
  document.getElementById('vp-palco').classList.toggle('hidden', soMarkdown);
  if (soMarkdown) { vpMontarMarkdown(); return; }

  if (!_vpDados.cadeias.length) {
    document.getElementById('vp-trilha').innerHTML = '';
    area.innerHTML = ('<p class="vp-vazio">' + t('mapas.pipeline.o_pipeline_nao_tem_nenhuma') + '</p>');
    return;
  }

  vpDesenharTrilha();
  const cadeias = vpCadeiasEmCena();
  area.innerHTML = _vpLeitura === 'trilho' ? vpLeituraTrilho(cadeias)
    : _vpLeitura === 'sequencia' ? vpLeituraSequencia(cadeias[0])
    : _vpLeitura === 'cadeias' ? vpLeituraCadeias(cadeias)
    : vpLeituraQuadro(cadeias);
  vpAplicarFiltro();
}

// Acende o que casa e apaga o resto, em vez de esconder: escondendo o nó, o desenho
// mudaria de forma a cada letra digitada.
function vpAplicarFiltro() {
  const alvo = _vpFiltro.trim().toLowerCase();
  document.querySelectorAll('#vp-area [data-arquivo]').forEach(el => {
    el.classList.remove('vp-apagado', 'vp-aceso');
    if (!alvo) return;
    const casa = el.getAttribute('data-arquivo').toLowerCase().includes(alvo);
    el.classList.add(casa ? 'vp-aceso' : 'vp-apagado');
  });
}
