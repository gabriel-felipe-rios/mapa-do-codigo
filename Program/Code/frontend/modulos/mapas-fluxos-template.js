// ══════════════════════════════════════════════ TEMPLATE: Mapas › Fluxos
// Markup da sub-aba «Fluxos» — só o mapa de quem chama quem, entre arquivos ou
// entre pastas (discussão «Melhorias gerais do programa», D46b). Variável,
// constante, eventos, campo e parâmetro saíram daqui: estão no Estado do programa.
// Escreve no `#mapa-fluxos` que `mapas-template.js` criou; a lógica está em
// `mapas-fluxos.js` (lista, detalhe, cliques) e `mapas-fluxos-entre.js` (o desenho).
document.getElementById('mapa-fluxos').innerHTML =
  mdCabecalho(t('mapas.fluxos.fluxos'),
    (t('mapas.fluxos.quem_chama_quem_entre_arquivos') + ' ')
    + (t('mapas.fluxos.saem_dele_o_que_ele') + ' ')
    + (t('mapas.fluxos.quantas_funcoes_do_outro_lado') + ' ')
    + t('mapas.fluxos.rodinha_aproxima_e_afasta_arrastar'),
    'btn-recarregar-fluxos')
  + `<div class="md-pagina" id="fluxos-corpo"><div class="mapa-placeholder">${t('comum.carregando')}</div></div>`;
