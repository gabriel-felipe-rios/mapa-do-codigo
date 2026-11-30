// ══════════════════════════════════════════ FONTES DE SUBAGENTE ══
// De ONDE cada subagente lê. É o segundo eixo da taxonomia: o primeiro é o
// TIPO (acionado pelo programa · chamado pelo chat · prompt fixo), que já era o
// separador de grupo na lista; este é a borda colorida e o selo.
//
// ⚠ A fonte de um subagente tem que bater com FERRAMENTAS_POR_SUBAGENTE no
// backend. Uma legenda que mente é pior que legenda nenhuma: ela promete uma
// capacidade que o agente não tem.

const AGENTES_FONTES = {
  codigo: {
    rotulo: t('agentes.fontes.codigo_do_projeto'),
    selo: t('agentes.fontes.codigo'),
    cor: 'var(--green)',
    dica: t('agentes.fontes.le_os_arquivos_de_codigo'),
  },
  'doc-gerada': {
    rotulo: t('agentes.fontes.documentacao_gerada'),
    selo: t('agentes.fontes.doc_gerada'),
    cor: 'var(--blue)',
    dica: t('agentes.fontes.le_o_que_os_agentes'),
  },
  'saida-skills': {
    rotulo: t('agentes.fontes.saida_das_skills'),
    selo: t('agentes.fontes.saida_das_skills_2'),
    cor: 'var(--amber)',
    dica: t('agentes.fontes.le_as_bases_normativas_o'),
  },
  nenhuma: {
    rotulo: t('agentes.fontes.nao_le_nada'),
    selo: t('agentes.fontes.sem_fonte'),
    cor: 'var(--cinza)',
    dica: t('agentes.fontes.nao_consulta_arquivo_nenhum_age'),
  },
};

// A ordem em que as fontes aparecem na legenda — do mais concreto (o código)
// para o mais abstrato (as decisões), terminando em quem não lê nada.
const AGENTES_FONTES_ORDEM = ['codigo', 'doc-gerada', 'saida-skills', 'nenhuma'];

function _agenteFontesDe(agente) {
  const proprias = (agente && agente.fontes) || [];
  const fontes = proprias;
  return fontes.length ? fontes : ['nenhuma'];
}

// A cor da borda esquerda do card. Com mais de uma fonte, vale a primeira —
// o selo é quem conta a história completa.
function agenteFonteCor(agente) {
  const primeira = _agenteFontesDe(agente)[0];
  return (AGENTES_FONTES[primeira] || AGENTES_FONTES.nenhuma).cor;
}

// Os selos de um agente, ao lado do nome. O Analista leva dois — ele lê código
// e documentação gerada, e esconder uma das duas seria informação errada.
function agenteFonteSelosMarkup(agente) {
  return _agenteFontesDe(agente).map((id, i) => {
    const fonte = AGENTES_FONTES[id] || AGENTES_FONTES.nenhuma;
    // O primeiro selo pode ter texto próprio (`agente.seloFonte`).
    const texto = (i === 0 && agente.seloFonte) ? agente.seloFonte : fonte.selo;
    return `<span class="agente-fonte-selo" style="color:${fonte.cor};border-color:${fonte.cor};background:color-mix(in srgb, ${fonte.cor} 12%, transparent)" title="${escapeHtml(fonte.dica)}">${escapeHtml(texto)}</span>`;
  }).join('');
}

// O bloco de legenda no topo da lista. Sem ele a borda colorida é decoração:
// o usuário vê que os cards diferem, mas não sabe em quê.
function agenteFonteLegendaMarkup() {
  const tiras = AGENTES_FONTES_ORDEM.map(id => {
    const fonte = AGENTES_FONTES[id];
    return `<span class="agente-fonte-legenda-item" title="${escapeHtml(fonte.dica)}">
      <span class="agente-fonte-tira" style="background:${fonte.cor}"></span>${escapeHtml(fonte.rotulo)}
    </span>`;
  }).join('');
  return `
    <div class="agente-fonte-legenda">
      <div class="agente-fonte-legenda-titulo">${t('agentes.fontes.o_que_cada_agente_consegue')}</div>
      <div class="agente-fonte-legenda-tiras">${tiras}</div>
    </div>`;
}
