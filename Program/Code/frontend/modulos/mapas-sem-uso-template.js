// ══════════════════════════════════════════ TEMPLATE: Mapas › Código sem uso
// Markup da sub-aba «Código sem uso» — função, constante ou arquivo que nenhum
// outro arquivo usa (D82, D96). Escreve no `#mapa-sem-uso` que `mapas-template.js`
// criou; a lógica está em `mapas-sem-uso.js`.
document.getElementById('mapa-sem-uso').innerHTML =
  mdCabecalho(t('mapas.sem.uso.codigo_sem_uso'),
    (t('mapas.sem.uso.codigo_morto_funcao_constante_ou') + ' ')
    + t('mapas.sem.uso.nao_e_prova_de_que'), 'btn-recarregar-sem-uso')
  + `<div class="mapa-container mapa-container--scroll"><div class="mp-page dados-pagina" id="sem-uso-corpo">
       <div class="mapa-placeholder">${t('comum.carregando')}</div>
     </div></div>`;
