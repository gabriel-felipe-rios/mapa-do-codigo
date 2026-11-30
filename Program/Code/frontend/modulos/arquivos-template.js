// ══════════════════════════════════════════════ TEMPLATE: Aba Arquivos
// Markup estático da aba "Arquivos" (dentro de um projeto: #tab-arquivos, e
// global na tela de Projetos: #ptab-arquivos). Estrutura idêntica nos dois
// casos — só muda o prefixo dos ids (arq-* / garq-*) — extraído de index.html
// para manter o shell abaixo do limite de linhas da AMF.
//
// `temAcoesDeAgente` não muda mais nada: era a barra do «＋ Novo agente», que
// saiu em 2026-11-30. Fica na assinatura para não mexer nos dois chamadores.
//
// "Como adicionar" saiu daqui em 2026-11-29: mora na aba Explicações
// (`explicacoes-template.js`), ao lado das outras explicações do programa.
//
// "Instruções base" (o CLAUDE.md / AGENTS.md que o assistente lê primeiro) e
// "Agentes" (os subagentes) aparecem nas DUAS telas: as duas são bibliotecas de
// item como Skills e Comandos, e as duas se ligam dentro de um projeto.
//
// "Hooks" (comando que o assistente roda sozinho num momento certo) também
// aparece nas duas: é biblioteca do usuário como as outras — o programa não
// instala hook nenhum dele mesmo.
//
// O parâmetro é explícito, e não deduzido do prefixo: quem lê a chamada vê a
// diferença entre as telas sem precisar saber o que `garq` significa.
function arquivosSubtabsMarkup(prefix, taborderGroup, taborderLabel, taborderParent,
                               temAcoesDeAgente) {
  return `
    <div class="arq-subtabs-bar" data-taborder-group="${taborderGroup}" data-taborder-label="${taborderLabel}" data-taborder-parent="${taborderParent}">
      <button class="${prefix}-subtab-btn active" data-${prefix}subtab="${prefix}-skills">${t('arquivos.skills')}</button>
      <button class="${prefix}-subtab-btn" data-${prefix}subtab="${prefix}-comandos">${t('arquivos.comandos')}</button>
      <button class="${prefix}-subtab-btn" data-${prefix}subtab="${prefix}-mcps">MCPs</button>
      <button class="${prefix}-subtab-btn" data-${prefix}subtab="${prefix}-instrucoes-base">${t('arquivos.instrucoes_base')}</button>
      <button class="${prefix}-subtab-btn" data-${prefix}subtab="${prefix}-agentes">${t('arquivos.agentes')}</button>
      <button class="${prefix}-subtab-btn" data-${prefix}subtab="${prefix}-hooks">${t('arquivos.hooks')}</button>
    </div>
    <div class="${prefix}-subtab-content active" id="${prefix}-skills">
      <div id="${prefix}-skills-list" class="arq-item-list"></div>
    </div>
    <div class="${prefix}-subtab-content hidden" id="${prefix}-comandos">
      <div id="${prefix}-comandos-list" class="arq-item-list"></div>
    </div>
    <div class="${prefix}-subtab-content hidden" id="${prefix}-mcps">
      <div id="${prefix}-mcps-list" class="arq-item-list"></div>
    </div>
    <div class="${prefix}-subtab-content hidden" id="${prefix}-instrucoes-base">
      <div id="${prefix}-instrucoes-base-list" class="arq-item-list"></div>
    </div>
    <!-- UMA VISAO SO (D16). Ate 2026-09-02 havia aqui um par de arq-inner-tab
         (Agentes / Assistentes externos) e um segundo painel com o formulario
         do assistente. Ele virou uma CATEGORIA DE CONFIGURACOES inteira, e por
         um motivo de forma: assistente externo nao e uma categoria de arquivo,
         e nao cabia numa visao alternativa dentro de uma. -->
    <div class="${prefix}-subtab-content hidden" id="${prefix}-agentes">
      <div id="${prefix}-agentes-list" class="arq-item-list"></div>
    </div>
    <div class="${prefix}-subtab-content hidden" id="${prefix}-hooks">
      <div id="${prefix}-hooks-list" class="arq-item-list"></div>
    </div>
  `;
}

document.getElementById('ptab-arquivos').innerHTML = arquivosSubtabsMarkup(
  'garq', 'garq_subtabs', t('arquivos.sub_abas_de_arquivos_tela'), 'ptab-arquivos',
  true
);
document.getElementById('tab-arquivos').innerHTML = arquivosSubtabsMarkup(
  'arq', 'arquivos_subtabs', t('arquivos.sub_abas_de_arquivos'), 'tab-arquivos',
  false
);
