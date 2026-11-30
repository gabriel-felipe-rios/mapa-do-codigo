// ═══════════════════════════════════ TEMPLATE: Mapas › Hierarquia de classes
// Markup da sub-aba «Hierarquia de classes» — quem herda de quem (D91; discussão
// «Melhorias gerais do programa», D38b). Escreve no `#mapa-hierarquia-classes` que
// `mapas-template.js` criou; a lógica está em `mapas-hierarquia-classes.js`. (Não
// confundir com `mapas-hierarquia.js`, que é a Sunburst, «Hierarquia de Pastas».)
document.getElementById('mapa-hierarquia-classes').innerHTML =
  mdCabecalho(t('mapas.hierarquia.classes.hierarquia_de_classes'),
    (t('mapas.hierarquia.classes.mostra_quem_herda_de_quem') + ' ')
    + (t('mapas.hierarquia.classes.escrito_direto_no_codigo_como') + ' ')
    + (t('mapas.hierarquia.classes.acrescentar_o_que_e_dela') + ' ')
    + (t('mapas.hierarquia.classes.por_codigo_gerado_ou_por') + '\n\n')
    + (t('mapas.hierarquia.classes.diagrama_a_familia_desenhada_em') + ' ')
    + t('mapas.hierarquia.classes.e_metodo_proprio_sobrescreve_o'), 'btn-recarregar-hierarquia-classes')
  + `<div class="md-pagina" id="hierarquia-classes-corpo"><div class="mapa-placeholder">${t('comum.carregando')}</div></div>`;
