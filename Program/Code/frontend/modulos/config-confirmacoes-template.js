// ═══════════════════════ Configurações → Encerrar e excluir (markup) ══
// Só o markup da categoria. Comportamento em `limites.js`, junto dos outros
// campos que moram no `settings.json` — não há arquivo de comportamento
// próprio, e é de propósito: `_initEncerrarEExcluir` cabe ao lado de
// `_initPoliticaDeSaida`, que faz exatamente a mesma coisa.
//
// ⚠️ A posição da tag <script> deste arquivo no index.html é a posição da
// categoria no trilho da esquerda — não há lista de categorias em lugar
// nenhum. Ver `config-categorias.js`. Esta fica logo abaixo de "Notificações".
//
// ⚠️ A chave da categoria é `confirmacoes` e o rótulo é "Encerrar e excluir":
// o rótulo diz ao usuário QUANDO ele encontra estas opções, e a chave diz ao
// código O QUE elas são. Os dois já divergem em outras categorias
// (`render` → "Desempenho dos mapas", `ordem` → "Ordem das abas").

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  // Os três valores saem de `constantes.js`, que é o gêmeo do
  // `padroes_de_fabrica.py`. Escrevê-los à mão aqui criaria uma terceira lista.
  //
  // ⚠️ Os TRÊS toggles desta categoria são montados pela MESMA função, e não
  // copiados: as opções são as mesmas três, e um dia em que alguém acrescente
  // uma quarta ela precisa aparecer nos três — um markup duplicado deixaria
  // parte da tela para trás sem dar erro nenhum. O terceiro cartão (fechar o
  // projeto) nasceu em 28/08/2026 e não custou uma linha de markup nova.
  const QUANDO_PERGUNTAR = [
    [QUANDO_PERGUNTAR_NUNCA,   t('config.confirmacoes.nunca')],
    [QUANDO_PERGUNTAR_RODANDO, t('config.confirmacoes.so_quando_tem_coisa_rodando')],
    [QUANDO_PERGUNTAR_SEMPRE,  t('config.confirmacoes.sempre')],
  ];
  const toggle = (id, rotuloAcessivel) => `
        <div class="config-field-row">
          <div class="mapa-toggle" id="${id}"
               role="radiogroup" aria-label="${rotuloAcessivel}">${
    QUANDO_PERGUNTAR.map(([chave, rotulo]) => `
            <button type="button" class="mapa-toggle-btn" data-quando="${chave}">${rotulo}</button>`
    ).join('')}
          </div>
        </div>`;

  registrarCategoriaConfig({
    chave: 'confirmacoes',
    rotulo: t('config.confirmacoes.encerrar_e_excluir'),
    // Círculo cortado: "isto vai embora". Glifo monocromático, nunca emoji —
    // emoji não obedece a `color` e ficaria aceso com os vizinhos apagados.
    // Nenhuma das outras doze categorias usa o ⊘.
    icone: '⊘',
    resumo: t('config.confirmacoes.quando_o_programa_pergunta_antes'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.confirmacoes.perguntar_antes_de_fechar_o')}</div>
          <p class="config-cartao-dica">${t('config.confirmacoes.fechar_a_janela_encerra_tudo')}</p>
        </div>
${toggle('cfg-confirmar-ao-fechar', t('config.confirmacoes.quando_perguntar_antes_de_fechar'))}
        <p class="config-nota">${t('config.confirmacoes.so_quando_tem_coisa_rodando_2')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.confirmacoes.perguntar_antes_de_sair_do')}</div>
          <p class="config-cartao-dica">${t('config.confirmacoes.o_projetos_leva_voce_para')}</p>
        </div>
${toggle('cfg-confirmar-ao-sair-do-projeto', t('config.confirmacoes.quando_perguntar_antes_de_sair'))}
        <p class="config-nota">${t('config.confirmacoes.e_so_aviso_sim_sai')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.confirmacoes.perguntar_antes_de_fechar_o_2')}</div>
          <p class="config-cartao-dica">${t('config.confirmacoes.o_na_aba_de_um')}</p>
        </div>
${toggle('cfg-confirmar-ao-fechar-o-projeto', t('config.confirmacoes.quando_perguntar_antes_de_fechar_2'))}
        <p class="config-nota">${t('config.confirmacoes.so_quando_tem_coisa_rodando_3')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.confirmacoes.perguntar_antes_de_remover')}</div>
        </div>
        <div class="config-field-row">
          <label class="config-check">
            <input type="checkbox" id="cfg-confirmar-ao-deletar" />
            ${t('config.confirmacoes.confirmar_antes_de_remover_um')}
          </label>
        </div>
        <p class="config-nota">${t('config.confirmacoes.a_confirmacao_diz_o_que')}</p>
        <p class="config-nota">${t('config.confirmacoes.nao_vale_para_o_restaurar')}</p>
      </div>`,
    // ⚠️ Salvar de verdade, e não gravação no clique como em "Notificações":
    // é por isso que o "Perguntar antes de remover" é uma caixa nativa e não um
    // Interruptor — o Interruptor promete efeito imediato, e usá-lo atrás de um
    // Salvar seria mentir sobre o que o clique faz.
    acoes: ('<button class="btn btn-positive" id="btn-save-confirmacoes">' + t('config.confirmacoes.salvar_confirmacoes') + '</button>'),
  });
})();
