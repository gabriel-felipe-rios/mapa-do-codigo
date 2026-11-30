// ═══════════════════════════════════ Configurações → Teclado (markup) ══
// Só o markup da categoria. Comportamento em `config-teclado.js`.
//
// A posição da tag <script> deste arquivo no index.html é a posição da
// categoria no trilho da esquerda — não há lista de categorias em lugar
// nenhum. Ver `config-categorias.js`.
//
// ⚠️ "TECLADO", e não "Atalhos": a decisão está registrada no Vocabulário. Duas coisas diferentes com o mesmo nome é o que faz uma busca
// no código devolver a errada.

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'teclado',
    rotulo: t('config.teclado.teclado'),
    // Seta de Shift, a tecla que mais aparece nas combinações. ⚠️ Glifo, nunca
    // emoji: o glifo do trilho acende e apaga junto com os vizinhos, e emoji não
    // obedece a `color` — ficaria aceso sozinho.
    icone: '⇧',
    resumo: t('config.teclado.a_tecla_de_cada_comando'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.teclado.comandos_do_programa')}</div>
          <p class="config-cartao-dica">${t('config.teclado.clique_na_tecla_para_troca')}</p>
        </div>
        <!-- ⚠️ A grade é DESENHADA PELO JS a partir do registro
             (\`modulos/teclas.js\`), e não escrita aqui: comando novo registrado
             em qualquer lugar do programa aparece nesta tela sozinho. Só o
             cabeçalho de coluna é markup.
             ⚠️ A rolagem é do filho, e a casca tem \`min-height: 0\` — sem ele
             quem rola passa a ser a página. -->
        <div class="tecla-rolagem">
          <div class="tecla-grade" id="teclado-grade">
            <div class="tecla-cab">${t('comum.comando')}</div>
            <div class="tecla-cab">${t('config.teclado.onde_vale')}</div>
            <div class="tecla-cab">${t('config.teclado.tecla')}</div>
            <div class="tecla-cab"></div>
          </div>
        </div>
        <p class="config-nota">${t('config.teclado.o_selo')} <span class="selo-conflito">${t('config.teclado.mesma_tecla')}</span>
           ${t('config.teclado.acende_quando_dois_comandos_que')}</p>
        <p class="config-nota">${t('config.teclado.nao_entram_aqui_as_teclas')}</p>
      </div>`,
    // ⚠️ O "Salvar" existe mesmo com tudo gravando no clique: nenhuma categoria
    // fica sem ele, e uma barra de ações diferente das outras vinte faz o
    // usuário procurar o botão que não há. Ele regrava o estado atual e confirma
    // em voz alta. O "Restaurar padrão" NÃO se escreve — `registrarCategoriaConfig`
    // o injeta sozinho.
    acoes: ('<button class="btn btn-positive" id="btn-save-teclado">' + t('botao.salvar') + '</button>'),
  });
})();
