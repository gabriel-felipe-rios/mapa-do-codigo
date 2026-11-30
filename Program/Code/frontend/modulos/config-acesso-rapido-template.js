// ═══════════════════════════════ Configurações → Acesso rápido (markup) ══
// Só o markup da categoria. Comportamento em `config-acesso-rapido.js`.
//
// A posição da tag <script> deste arquivo no index.html é a posição da
// categoria no trilho da esquerda — não há lista de categorias em lugar
// nenhum. Ver `config-categorias.js`.
//
// ⚠️ A ORDEM DOS QUATRO CARTÕES É DECISÃO FECHADA: os dois primeiros são sobre
// a CAIXA (como ela abre, onde, de que tamanho), os dois últimos sobre o
// CONTEÚDO dela.

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  // ⚠️ Os nove quadrados e os três tamanhos saem das MESMAS tabelas que as
  // Notificações usam (`modulos/notificacoes.js`) — a barra e a notificação
  // fazem a mesma pergunta duas vezes no programa, e escrever as nove células à
  // mão aqui criaria a segunda lista para divergir da primeira.
  //
  // ⚠️ O que NÃO se copia junto é o VALOR de fábrica: o da barra é
  // `superior-centro`, e o das notificações é `inferior-direita`. A barra sempre
  // abriu no topo ao centro, e mudar isso trocaria o hábito de quem já a usa.
  const grade = NOTIFICACAO_POSICOES.map((p) => `
        <button type="button" class="notif-grade-celula" data-posicao="${p.chave}"
                role="radio" aria-checked="false" title="${p.rotulo}"
                aria-label="${p.rotulo}"><span></span></button>`).join('');

  const tamanhos = NOTIFICACAO_TAMANHOS.map((tt) => `
          <button type="button" class="mapa-toggle-btn" data-tamanho="${tt.chave}">${tt.rotulo}</button>`).join('');

  registrarCategoriaConfig({
    chave: 'acesso-rapido',
    rotulo: t('config.acesso.rapido.acesso_rapido'),
    // Lupa monocromática. ⚠️ Glifo, nunca emoji: o glifo do trilho acende e
    // apaga junto com os vizinhos, e emoji não obedece a `color` — ficaria
    // aceso sozinho.
    icone: '⌕',
    resumo: t('config.acesso.rapido.a_barra_que_abre_por'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.acesso.rapido.como_ela_abre')}</div>
          <p class="config-cartao-dica">${t('config.acesso.rapido.clique_na_tecla_para_troca')}</p>
        </div>
        <!-- ⚠️ ESTA GRADE É A MESMA DA CATEGORIA "TECLADO", e é de propósito:
             são as duas teclas da barra, lidas do MESMO registro
             (\`modulos/teclas.js\`). É uma configuração só, mostrada em dois
             lugares — não há dois jeitos de mudar a mesma coisa. -->
        <div class="tecla-grade" id="acr-grade-teclas">
          <div class="tecla-cab">${t('comum.comando')}</div>
          <div class="tecla-cab">${t('config.acesso.rapido.onde_vale')}</div>
          <div class="tecla-cab">${t('config.acesso.rapido.tecla')}</div>
          <div class="tecla-cab"></div>
        </div>
        <div class="config-field-row">
          <label class="cfg-lista-check">
            <input type="checkbox" id="acr-esconder-modos" />
            ${t('config.acesso.rapido.esconder_o_modo_que_nao')}
          </label>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.acesso.rapido.onde_e_de_que_tamanho')}</div>
          <p class="config-cartao-dica">${t('config.acesso.rapido.clique_no_lugar_da_tela')}</p>
        </div>
        <div class="notif-grade" id="acr-grade-posicao"
             role="radiogroup" aria-label="${t('config.acesso.rapido.posicao_na_tela')}">${grade}
        </div>
        <div class="config-field-row">
          <div class="mapa-toggle" id="acr-tamanho">${tamanhos}
          </div>
        </div>
        <p class="acr-medidas" id="acr-medidas"></p>
        <!-- A prévia desenha a barra no lugar escolhido, no tamanho escolhido.
             Não é a barra de verdade: abrir a barra por cima da tela de
             Configurações taparia justamente os controles que se está mexendo. -->
        <div class="acr-previa" id="acr-previa" aria-hidden="true"><span></span></div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.acesso.rapido.modos_do_programa')}</div>
          <p class="config-cartao-dica">${t('config.acesso.rapido.arraste_para_mudar_a_ordem')}</p>
        </div>
        <div class="cfg-lista-lista acr-modos-lista" id="acr-modos"></div>
        <div class="config-field-row">
          <label for="acr-resultados">${t('config.acesso.rapido.resultados_por_modo')}</label>
          <input type="number" id="acr-resultados" min="1" max="200" step="1" />
          <span class="config-unidade">${t('comum.linhas_min')}</span>
        </div>
        <p class="config-nota">${t('config.acesso.rapido.este_campo_grava_no_botao')}</p>
      </div>

      <!-- Como o VS Code escreve "Python: Run file": o dono na frente do
           item (pedido em 06/09/2026). Grava no clique, como a
           "Esconder o modo…" — escolha visível e reversível num clique. -->
      <div class="config-cartao"
           data-config-busca="prefixo aba na frente dono">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.acesso.rapido.de_quem_e_cada_item')}</div>
          <p class="config-cartao-dica">${t('config.acesso.rapido.o_dono_na_frente_do')}</p>
        </div>
        <div class="config-field-row">
          <label class="cfg-lista-check">
            <input type="checkbox" id="acr-prefixo-aba" />
            ${t('config.acesso.rapido.ir_para_aba_mostra_a')}
          </label>
        </div>
      </div>`,
    // ⚠️ O "Salvar" NÃO é decorativo, e não é só o campo numérico: ele regrava o
    // estado inteiro e confirma em voz alta. Quem mexeu em seis controles não
    // tem, sem ele, nenhum sinal de que algo foi para o disco.
    //
    // ⚠️ E ele EXISTE, ponto. Nenhuma categoria fica sem "Salvar" — é exceção
    // registrada em `Padrões de interface/Exceções.md`.
    //
    // ⚠️ O "Restaurar padrão" NÃO se escreve aqui: `padrao: true` (o valor
    // padrão de `registrarCategoriaConfig`) o injeta sozinho. Escrevê-lo à mão
    // dá dois botões iguais.
    acoes: ('<button class="btn btn-positive" id="btn-save-acesso-rapido">' + t('botao.salvar') + '</button>'),
  });
})();
