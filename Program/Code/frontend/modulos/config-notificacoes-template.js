// ═══════════════════════════════ Configurações → Notificações (markup) ══
// Só o markup da categoria. Comportamento em `config-notificacoes.js`.
//
// A posição da tag <script> deste arquivo no index.html é a posição da
// categoria no trilho da esquerda — não há lista de categorias em lugar
// nenhum. Ver `config-categorias.js`.

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  // Os nove quadrados saem da mesma tabela que o `pintarNotificacao` usa para
  // montar a classe CSS. Escrever as nove células à mão criaria uma segunda
  // lista para divergir da primeira no dia em que uma posição mudasse de nome.
  const grade = NOTIFICACAO_POSICOES.map((p) => `
        <button type="button" class="notif-grade-celula" data-posicao="${p.chave}"
                role="radio" aria-checked="false" title="${p.rotulo}"
                aria-label="${p.rotulo}"><span></span></button>`).join('');

  const tamanhos = NOTIFICACAO_TAMANHOS.map((tt) => `
          <button type="button" class="mapa-toggle-btn" data-tamanho="${tt.chave}">${tt.rotulo}</button>`).join('');

  // As quinze origens, quebradas pelos subtítulos de `tela`. Sem eles, quinze
  // linhas seguidas viram uma parede em que não se acha nada.
  let telaAtual = null;
  const origens = NOTIFICACAO_ORIGENS.map((o) => {
    const cabecalho = o.tela === telaAtual ? '' :
      `\n        <div class="notif-origem-grupo">${o.tela}</div>`;
    telaAtual = o.tela;
    return `${cabecalho}
        <div class="notif-origem-linha">
          <span class="notif-origem-rotulo">${o.rotulo}</span>
          <div class="mapa-toggle notif-origem-estados" data-origem="${o.chave}"
               role="radiogroup" aria-label="${t('config.notificacoes.notificacoes_de', [o.rotulo])}">
            <button type="button" class="mapa-toggle-btn" data-estado="tudo">${t('comum.tudo')}</button>
            <button type="button" class="mapa-toggle-btn" data-estado="erros">${t('comum.so_erros')}</button>
            <button type="button" class="mapa-toggle-btn" data-estado="nada">${t('config.notificacoes.nada')}</button>
          </div>
        </div>`;
  }).join('');

  registrarCategoriaConfig({
    chave: 'notificacoes',
    rotulo: t('config.notificacoes.notificacoes'),
    // Quadrado com o quadrante inferior direito cheio: desenha a própria
    // posição padrão. Glifo monocromático, nunca emoji — emoji não obedece a
    // `color` e ficaria aceso com os vizinhos apagados.
    icone: '◲',
    resumo: t('config.notificacoes.onde_as_mensagens_aparecem_e'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.notificacoes.onde_aparecem')}</div>
          <p class="config-cartao-dica">${t('config.notificacoes.clique_no_lugar_da_tela')}</p>
        </div>
        <div class="notif-grade" id="notif-grade-posicao"
             role="radiogroup" aria-label="${t('config.notificacoes.posicao_na_tela')}">${grade}
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.notificacoes.tamanho')}</div>
          <p class="config-cartao-dica">${t('config.notificacoes.vale_para_a_letra_e')}</p>
        </div>
        <div class="config-field-row">
          <div class="mapa-toggle" id="notif-tamanho">${tamanhos}
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.notificacoes.o_que_avisa')}</div>
          <p class="config-cartao-dica">${t('config.notificacoes.cada_parte_do_programa_avisa')}</p>
        </div>
        <div class="notif-origens" id="notif-origens">${origens}
        </div>
        <p class="config-nota">${t('config.notificacoes.so_erros_cala_as_confirmacoes')}</p>
      </div>`,
    // ⚠️ O clique JÁ grava — ver o ⚠️ do `config-notificacoes.js`. O botão
    // existe para esta barra ficar igual à das outras categorias.
    acoes: ('<button class="btn btn-positive" id="btn-save-notificacoes">' + t('config.notificacoes.salvar_notificacoes') + '</button>'),
  });
})();
