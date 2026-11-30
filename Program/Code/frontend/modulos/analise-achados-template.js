// ═══════════════════════════════════════ TEMPLATE: Análise › Achados no código
// Markup da sub-aba «Achados no código» — o que as regras de Configurações ›
// Achados no código acham escrito no código: endereços de rede, segredos,
// variáveis de ambiente, comandos externos, portas, TODO/FIXME e as regras do
// usuário, escolhidos por filtro (discussão «Melhorias gerais do programa», D8).
// Escreve no `#analise-achados` que `analise-template.js` criou; a lógica está em
// `analise-achados.js`.
document.getElementById('analise-achados').innerHTML =
  mdCabecalho(t('comum.achados_no_codigo'),
    (t('analise.achados.o_que_as_regras_acham') + ' ')
    + (t('analise.achados.externos_portas_locais_e_o') + '\n\n')
    + (t('analise.achados.cada_linha_e_um_achado') + ' ')
    + (t('analise.achados.regra_por_exemplo_um_endereco') + ' ')
    + (t('analise.achados.codigo_o_que_uma_regra') + '\n\n')
    + t('analise.achados.esta_tela_nao_testa_se'),
    'btn-ajuda-achados')
  + `<div class="md-pagina analise-pagina" id="achados-corpo"><div class="mapa-placeholder">${t('comum.carregando')}</div></div>`;
