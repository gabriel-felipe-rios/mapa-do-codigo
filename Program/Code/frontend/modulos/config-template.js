// ═══════════════════════════ TEMPLATE: Configurações — casca e categorias base
// Monta a casca da aba (trilho + painel rolável + barra de ações) e registra as
// três primeiras categorias: Ordem das abas, Modelo e contexto, Tempos e ciclos.
//
// Injetado por JS, e não escrito no `index.html`, porque o shell já passou das
// 500 linhas da AMF — mesmo motivo dos outros `*-template.js`.
//
// Precisa rodar DEPOIS de `config-categorias.js` (que define
// `registrarCategoriaConfig`) e ANTES dos templates das demais categorias
// (`config-render-template.js`, `config-tema-template.js`), que se penduram
// na casca criada aqui.
(function () {
  const aba = document.getElementById('ptab-configs');
  if (!aba) return;

  aba.insertAdjacentHTML('beforeend', `
    <div class="config-shell">
      <!-- O trilho É um grupo reordenável, como qualquer barra de abas do
           programa. Sem estes atributos ele não aparecia em "Ordem das
           abas", e o pill "Configurações" nunca ganhava o ▾ para expandir.
           O data-taborder-painel diz onde estão os painéis: o valor de
           data-categoria é uma chave curta ("modelo"), não um id de elemento,
           então tab-order.js precisa do prefixo para achá-los. -->
      <nav class="config-trilho" id="config-trilho"
           data-taborder-group="config_categorias"
           data-taborder-label="${t('tab.order.categorias_de_configuracoes')}"
           data-taborder-parent="ptab-configs"
           data-taborder-painel="config-secao-">
        <div class="config-trilho-titulo">${t('comum.configuracoes')}</div>
        <input type="search" id="config-busca" class="config-busca"
               placeholder="${t('config.buscar_configuracao')}" autocomplete="off" spellcheck="false" />
        <div id="config-busca-achados" class="config-busca-achados hidden"></div>
      </nav>
      <div class="config-painel">
        <div class="config-rolagem" id="config-rolagem"></div>
        <div class="config-barra-acoes" id="config-barra-acoes"></div>
      </div>
    </div>
  `);

  // ── Ordem das abas ──
  // Os cartões desta seção não estão escritos aqui: `tab-order.js` os gera a
  // partir de todo elemento com [data-taborder-group] no HTML, e continua
  // fazendo isso — o que muda é que cada grupo descoberto vira um cartão.
  registrarCategoriaConfig({
    chave: 'ordem',
    rotulo: t('config.ordem_das_abas'),
    icone: '⠿',
    resumo: t('config.arraste_as_pilulas_para_reordenar'),
    conteudo: '<div id="taborder-root"></div>',
    acoes: ('<button class="btn btn-positive" id="btn-save-tab-order">' + t('config.salvar_ordem') + '</button>'),
  });

  // ── Modelo e contexto ──
  registrarCategoriaConfig({
    chave: 'modelo',
    rotulo: t('config.modelo_e_contexto'),
    icone: '◆',
    resumo: t('config.orcamento_de_tokens_por_arquivo'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.onde_o_lm_studio_escuta')}</div>
          <p class="config-cartao-dica">
            ${t('config.veio_do_modal_da_engrenagem')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-lm-url">${t('config.url_do_lm_studio')}</label>
            <input type="text" id="input-lm-url" autocomplete="off" spellcheck="false" />
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.modelo_e_geracao')}</div>
          <p class="config-cartao-dica">
            ${t('config.quem_manda_o_programa_ou')}
          </p>
        </div>
        <label class="config-check"><input type="checkbox" id="input-usar-config-programa"> <strong>${t('config.usar_as_configuracoes_deste_programa')}</strong></label>
        <div id="cfg-modelo-dependente">
          <div class="config-field-row">
            <label for="select-modelo-escolhido">${t('config.modelo')}</label>
            <div class="cpr-campo-solto">
              <select id="select-modelo-escolhido">
                <option value="">${t('config.qualquer_um_carregado_no_lm')}</option>
              </select>
            </div>
            <div><button class="btn btn-muted btn-sm" id="btn-detectar-modelos" type="button">${t('config.detectar_modelos')}</button></div>
            <p class="config-nota" id="modelos-detectados"></p>
          </div>

          <p class="config-cartao-dica"><strong>${t('config.pensamento_onde_o_modelo_pensa')}</strong></p>
          <p class="config-nota">
            ${t('config.pensar_costuma_melhorar_a_resposta')}
          </p>
          <div class="config-grade">
            <label class="config-check"><input type="checkbox" id="input-pensamento-rotinas"> ${t('config.rotinas_da_automacao')}</label>
          </div>

          <details>
            <summary>${t('config.ajustes_de_geracao_temperatura_e')}</summary>
            <p class="config-nota">${t('config.vazio_vale_o_valor_do')}</p>
            <div class="config-grade">
              <div class="config-field-row">
                <label for="input-geracao-temperatura">${t('config.temperatura')}</label>
                <input type="number" id="input-geracao-temperatura" step="0.1" placeholder="${t('config.do_lm_studio')}" />
              </div>
              <div class="config-field-row">
                <label for="input-geracao-top-p">${t('config.top_p')}</label>
                <input type="number" id="input-geracao-top-p" step="0.05" placeholder="${t('config.do_lm_studio')}" />
              </div>
              <div class="config-field-row">
                <label for="input-geracao-top-k">${t('config.top_k')}</label>
                <input type="number" id="input-geracao-top-k" step="1" placeholder="${t('config.do_lm_studio')}" />
              </div>
              <div class="config-field-row">
                <label for="input-geracao-min-p">${t('config.min_p')}</label>
                <input type="number" id="input-geracao-min-p" step="0.01" placeholder="${t('config.do_lm_studio')}" />
              </div>
              <div class="config-field-row">
                <label for="input-geracao-repeat-penalty">${t('config.penalidade_de_repeticao')}</label>
                <input type="number" id="input-geracao-repeat-penalty" step="0.05" placeholder="${t('config.do_lm_studio')}" />
              </div>
            </div>
          </details>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.janela_do_modelo')}</div>
          <p class="config-cartao-dica">
            ${t('config.o_limite_de_conteudo_enviado')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-janela-contexto">${t('config.janela_de_contexto_do_modelo')}</label>
            <input type="number" id="input-janela-contexto" readonly disabled />
            <p class="config-nota" id="janela-contexto-origem">${t('config.consultando_o_lm_studio')}</p>
          </div>
          <div class="config-field-row">
            <label for="input-teto-entrada">${t('config.teto_de_entrada_por_chamada')}</label>
            <input type="number" id="input-teto-entrada" min="5" max="90" step="1" />
            <span class="config-sufixo" id="teto-entrada-tokens"></span>
            <p class="config-nota" id="teto-entrada-conta"></p>
          </div>
          <div class="config-field-row">
            <label for="input-teto-saida">${t('config.teto_de_saida_por_chamada')}</label>
            <input type="number" id="input-teto-saida" min="1" max="60" step="1" />
            <span class="config-sufixo" id="teto-saida-tokens"></span>
            <p class="config-nota">
              ${t('config.vira_o_max_tokens_da')}
            </p>
          </div>
          <div class="config-field-row">
            <label for="input-margem-pct">${t('config.margem_de_seguranca_da_janela')}</label>
            <input type="number" id="input-margem-pct" min="0" max="90" step="5" />
            <span class="config-sufixo" id="margem-tokens"></span>
            <p class="config-nota">${t('config.folga_reservada_sobre_a_conta')}</p>
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.politica_de_saida')}</div>
          <p class="config-cartao-dica">
            ${t('config.os_dois_interruptores_que_decidem')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-formato-garantido" />
              <strong>${t('config.formato_garantido')}</strong>
            </label>
            <p class="config-nota">
              ${t('config.manda_o_esquema_json_junto')}
            </p>
          </div>
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-resgate-resposta" />
              <strong>${t('config.resgate_da_resposta')}</strong>
            </label>
            <p class="config-nota">
              ${t('config.quando_a_resposta_vem_com')}
            </p>
          </div>
        </div>
        <p class="config-nota">
          ${t('config.nao_existe_retentar_uma_resposta')}
        </p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.previa_da_conta')}</div>
          <p class="config-cartao-dica">
            ${t('config.a_mesma_conta_que_os')}
          </p>
        </div>
        <div class="limites-preview" id="limites-preview">
          <div class="limites-preview-title">${t('config.previa_da_conta_arquivo_de')}</div>
          <div class="limites-preview-body" id="limites-preview-body"></div>
        </div>
      </div>`,
    acoes: ('<button class="btn btn-positive" id="btn-save-limites">' + t('config.salvar_limites') + '</button>'),
  });

  // ── Tempos e ciclos ──
  // Três delays em vez de um: cada grupo de agentes tem urgência e custo
  // diferentes. O cronômetro de cada grupo reinicia a cada escrita, como
  // sempre — o propósito do debounce não mudou.
  registrarCategoriaConfig({
    chave: 'tempos',
    rotulo: t('config.tempos_e_ciclos'),
    icone: '◷',
    resumo: t('config.quanto_o_programa_espera_antes'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.debounce_por_grupo')}</div>
          <p class="config-cartao-dica">
            ${t('config.cada_grupo_de_agentes_tem')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-debounce-t1-segundos">${t('config.t1_deterministicos_sem_llm_segundos')}</label>
            <input type="number" id="input-debounce-t1-segundos" min="1" max="600" step="1" />
            <p class="config-nota">${t('config.hashes_indice_do_codigo_grafo')}</p>
          </div>
          <div class="config-field-row">
            <label for="input-debounce-t2-segundos">${t('config.t2_para_agente_externo_ler')}</label>
            <input type="number" id="input-debounce-t2-segundos" min="1" max="600" step="1" />
            <p class="config-nota">${t('config.doc_tecnica_indice_de_navegacao')}</p>
          </div>
          <div class="config-field-row">
            <label for="input-debounce-t3-segundos">${t('config.t3_para_voce_ler_segundos')}</label>
            <input type="number" id="input-debounce-t3-segundos" min="1" max="600" step="1" />
            <p class="config-nota">${t('config.resumo_de_pastas_embedding_semantico')}</p>
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.limite_do_ciclo')}</div>
          <p class="config-cartao-dica">
            ${t('config.conta_inatividade_nao_duracao_enquan')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-timeout-agente-minutos">${t('config.desistir_de_esperar_uma_rotina')}</label>
            <input type="number" id="input-timeout-agente-minutos" min="1" max="240" step="1" />
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.tempo_maximo_de_um_subagente')}</div>
          <p class="config-cartao-dica">
            ${t('config.nao_e_o_mesmo_relogio')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-subagente-timeout-enabled" />
              ${t('config.interromper_um_subagente_que_passe')}
            </label>
          </div>
          <div class="config-field-row">
            <label for="input-subagente-timeout-min">${t('config.tempo_maximo_de_um_subagente_2')}</label>
            <input type="number" id="input-subagente-timeout-min" min="1" max="120" step="1" />
          </div>
        </div>
      </div>`,
    acoes: ('<button class="btn btn-positive" id="btn-save-tempos">' + t('config.salvar_tempos') + '</button>'),
  });
})();
