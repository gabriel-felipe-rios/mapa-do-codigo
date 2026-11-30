// ══════════════════════════════════════════ TEMPLATE: Mapas › Estado do programa
// Markup da sub-aba «Estado do programa» — tudo o que o código define, por tipo, e
// onde cada nome mora e é usado (D101, D109; discussão «Melhorias gerais do
// programa», D7, D13, D51a). Escreve no `#mapa-estado` que `mapas-template.js`
// criou; a lógica está em `mapas-estado.js`. A faixa de cima (Números ▾ e ⓘ) e a
// tela (trilho · lista · detalhe · código) são desenhadas por ele.
document.getElementById('mapa-estado').innerHTML =
  mdCabecalho(t('mapas.estado.estado_do_programa'),
    (t('mapas.estado.tudo_o_que_o_codigo') + ' ')
    + t('mapas.estado.no_meio_onde_ele_nasce'),
    'btn-recarregar-estado')
  + `<div class="md-pagina" id="estado-corpo"><div class="mapa-placeholder">${t('comum.carregando')}</div></div>`;
