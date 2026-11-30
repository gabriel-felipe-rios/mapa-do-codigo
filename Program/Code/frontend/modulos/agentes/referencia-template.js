// ═══ SUB-ABA: Explicações › Automação (a aba Explicações, na tela principal) ══
// Era a sub-aba Automação › Explicações, dentro de um projeto, e mudou de lugar
// em 2026-11-29 sem mudar o que mostra: escreve em `#explicacoes-automacao-corpo`,
// que `explicacoes-template.js` cria. A lógica mora em `referencia.js` —
// mesmo par de Erros e Pendências.
//
// Os nomes dos arquivos continuam "referencia": são o par desta tela desde
// sempre, e o nome já não aparece em lugar nenhum da interface.
//
// Esta tela é SÓ LEITURA, e é de propósito: ela responde o que as outras
// sub-abas não respondem — o que cada rotina é, como ela fala com o modelo e
// qual é a REGRA que decide quando ela roda.
//
// ⚠️ As duas tabelas são montadas em JS, nunca digitadas aqui. A de "O que cada
// rotina faz" sai de `explicacoes-dados.js` (o mesmo lugar da frase de cada
// card de Rotinas); a do Detector sai do backend (`get_tabela_do_detector`) e
// reflete até os interruptores de Configurações › Rotinas da Automação.
//
// ⚠️ AVISO: este arquivo inteiro é um template literal. Uma crase perdida, ainda
// que dentro de um comentário de HTML, fecha a string e derruba o programa.
//
// ⚠️ `.agentes-subtab-content` é overflow:hidden e não rola sozinho — daí o
// wrapper `.agentes-layout`, como a sub-aba Erros faz.
document.getElementById('explicacoes-automacao-corpo').innerHTML = `
  <div class="agentes-layout">
    <div class="exp-layout">
      <div class="exp-cab">
        <h2>${t('referencia.explicacoes')}</h2>
        <p>${t('referencia.o_que_cada_rotina_faz')}</p>
      </div>

      <section class="exp-secao">
        <h3>${t('referencia.como_cada_rotina_roda')}</h3>
        <div class="exp-modos">
          <div class="exp-modo"><span class="exp-tipo exp-tipo-sem-ia">${EXPLICACOES_TIPOS['sem-ia']}</span>
            <span>${t('referencia.o_programa_faz_sozinho_com')}</span></div>
          <div class="exp-modo"><span class="exp-tipo exp-tipo-embedding-local">${EXPLICACOES_TIPOS['embedding-local']}</span>
            <span>${t('referencia.um_modelo_pequeno_que_roda')}</span></div>
          <div class="exp-modo"><span class="exp-tipo exp-tipo-direto">${EXPLICACOES_TIPOS['direto']}</span>
            <span>${t('referencia.uma_pergunta_ao_modelo_uma')}</span></div>
          <div class="exp-modo"><span class="exp-tipo exp-tipo-partes-costura">${EXPLICACOES_TIPOS['partes-costura']}</span>
            <span>${t('referencia.a_entrada_nao_cabe_numa')}</span></div>
          <div class="exp-modo"><span><span class="vis-etapas">1</span> <span class="vis-etapas">2</span></span>
            <span>${t('referencia.o_selo_no_canto_de')}</span></div>
        </div>
      </section>

      <section class="exp-secao">
        <h3>${t('referencia.o_que_cada_rotina_faz_2')}</h3>
        <div class="exp-tabela-wrap">
          <table class="exp-tab" id="exp-tabela">
            <thead><tr><th>${t('referencia.rotina')}</th><th>${t('referencia.o_que_faz')}</th><th>${t('referencia.como_roda')}</th><th>${t('comum.le')}</th><th>${t('referencia.quando_refaz')}</th></tr></thead>
            <tbody id="exp-tabela-corpo"></tbody>
          </table>
        </div>
      </section>

      <section class="exp-secao">
        <h3>${t('referencia.como_funciona_a_costura')}</h3>
        <p class="exp-p">${t('referencia.uma_chamada_ao_modelo_tem')}</p>
        <div class="exp-fluxo">
          <div class="exp-passo"><span class="exp-passo-num">1</span><span>${t('referencia.a_pasta_tem_200_arquivos')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo"><span class="exp-passo-num">2</span><span>${t('referencia.o_programa_divide_em_3')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo"><span class="exp-passo-num">3</span><span>${t('referencia.3_chamadas_uma_por_parte')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo exp-passo-costura"><span class="exp-passo-num">4</span><span>${t('referencia.a_costura_uma_chamada_curta')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo exp-passo-fim"><span class="exp-passo-num">✓</span><span>${t('referencia.um_resumo_so_agentes_md')}</span></div>
        </div>
        <p class="exp-p">${t('referencia.antes_de_tudo_o_orcamento')}</p>
        <p class="exp-p">${t('referencia.dividir_tem_limite_a_divisao')}</p>
        <p class="exp-p">${t('referencia.o_pior_caso_costura_em')}</p>
        <div class="exp-fluxo">
          <div class="exp-passo"><span class="exp-passo-num">12</span><span>${t('referencia.12_partes_os_12_papeis')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo exp-passo-costura"><span class="exp-passo-num">3</span><span>${t('referencia.3_costuras_de_4_papeis')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo exp-passo-costura"><span class="exp-passo-num">1</span><span>${t('referencia.1_costura_final_junta_as')}</span></div>
          <div class="exp-seta">→</div>
          <div class="exp-passo exp-passo-fim"><span class="exp-passo-num">✓</span><span><code>agentes.md</code></span></div>
        </div>
        <p class="exp-p exp-mudo">${t('referencia.o_tamanho_de_cada_parte')}</p>
      </section>

      <section class="exp-secao">
        <h3>${t('referencia.que_modificacao_manda_atualizar_o')}</h3>
        <p class="exp-p">${t('referencia.quem_decide_e_o_detector')}</p>
        <div class="ref-tabela-wrap">
          <table class="ref-tabela" id="ref-tabela">
            <thead id="ref-tabela-cab"></thead>
            <tbody id="ref-tabela-corpo"></tbody>
          </table>
        </div>
        <p class="exp-p exp-mudo ref-legenda" id="ref-legenda"></p>
      </section>
    </div>
  </div>
`;
