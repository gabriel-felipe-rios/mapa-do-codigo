// ═══════════════ TEMPLATE: Configurações — Rotinas da Automação ══
// Markup da categoria. Quem lê e grava os campos daqui é `limites.js`, junto
// de "Modelo e contexto" e "Tempos e ciclos": um `Salvar` por categoria, uma
// gravação só. As notas de exemplo («o que estes números dão») moram em
// `config-rotinas.js` (desde 2026-09, D29 e D36).
//
// Por que uma categoria PRÓPRIA, e não um cartão em "Modelo e contexto":
// "Modelo e contexto" é o orçamento de tokens por chamada, e vale para o
// programa inteiro — Chat, Fila, Designer e rotinas. O que entra aqui é sobre
// como as ROTINAS de Automação se comportam, e a lista tende a crescer. Misturar
// os dois faria a categoria geral virar o depósito do que não tem casa.
//
// Os campos são limites (números inteiros), então quem grava é o
// `saveLimites` de `limites.js`, junto de "Modelo e contexto" e "Tempos e
// ciclos". Um `Salvar` por categoria, uma gravação só — o trilho mantém as
// seções fechadas no DOM justamente para isso funcionar.

// Cada campo: id do input, chave do limite, rótulo e ajuda. A lista é
// lida só por este arquivo, para montar o markup; os ids, por `limites.js`.
// Os três campos da régua de similaridade (Etapa 3). Ficam numa lista própria
// porque moram num cartão diferente do `paralelas_rotinas` — mesma categoria,
// outra pergunta.
const CONFIG_REGUAS_CAMPOS = [
  {
    chave: 'doc_tecnica_similaridade_pct',
    id: 'input-doc-tecnica-similaridade',
    rotulo: t('config.rotinas.documentacao_tecnica_regerar_abaixo'),
    sufixo: t('config.rotinas.de_similaridade'),
    min: 1,
    max: 100,
    ajuda: (t('config.rotinas.vale_so_para_o_que') + ' ')
         + (t('config.rotinas.txt_codigo_decide_pela') + ' ')
         + (t('config.rotinas.ela_mede_bytes_nao_sentido') + ' ')
         + t('config.rotinas.de_um_arquivo_e_derrubar'),
  },
  {
    chave: 'resumo_pastas_similaridade_pct',
    id: 'input-resumo-pastas-similaridade',
    rotulo: t('config.rotinas.resumo_de_pastas_regerar_abaixo'),
    sufixo: t('config.rotinas.de_similaridade'),
    min: 1,
    max: 100,
    ajuda: (t('config.rotinas.a_similaridade_da_pasta_e') + ' ')
         + (t('config.rotinas.documentacao_tecnica_dela_dez_arquiv') + ' ')
         + (t('config.rotinas.maior_de_dois_da_9') + ' ')
         + t('config.rotinas.um_arquivo_entre_cem_ganhou'),
  },
  {
    chave: 'pedaco_tokens',
    id: 'input-pedaco-tokens',
    rotulo: t('config.rotinas.tamanho_do_pedaco'),
    sufixo: t('comum.tokens_min'),
    min: 64,
    max: 8192,
    ajuda: (t('config.rotinas.de_que_tamanho_o_texto') + ' ')
         + (t('config.rotinas.a_atencao_e_o_n') + ' ')
         + (t('config.rotinas.nao_e_o_mesmo_que') + ' ')
         + t('config.rotinas.que_e_quanto_o_modelo'),
  },
];

// Os quatro campos de "A régua do Pipeline" (Pipeline em níveis, fase 03).
// Lista própria pelo mesmo motivo das réguas acima: moram num cartão
// diferente. Rótulos, sufixos e padrões são os da prévia aprovada; quem
// carrega e grava é `limites.js` (LIMITES_CAMPOS).
const CONFIG_PIPELINE_CAMPOS = [
  { chave: 'pipeline_cadeia_refazer_pct', id: 'input-pipeline-cadeia-refazer',
    rotulo: t('config.rotinas.refazer_o_resumo_da_cadeia'), sufixo: t('config.rotinas.dos_passos_com_frase_nova'),
    min: 1, max: 100 },
  { chave: 'pipeline_bloco_refazer_pct', id: 'input-pipeline-bloco-refazer',
    rotulo: t('config.rotinas.refazer_o_bloco_a_partir'), sufixo: t('config.rotinas.das_cadeias_com_resumo_novo'),
    min: 1, max: 100 },
  { chave: 'pipeline_area_refazer_pct', id: 'input-pipeline-area-refazer',
    rotulo: t('config.rotinas.refazer_a_area_a_partir'), sufixo: t('config.rotinas.dos_blocos_com_resumo_novo'),
    min: 1, max: 100 },
  { chave: 'pipeline_cadeia_niveis', id: 'input-pipeline-cadeia-niveis',
    rotulo: t('config.rotinas.a_cadeia_segue_as_chamadas'), sufixo: t('config.rotinas.niveis_a_partir_do_comeco'),
    min: 1, max: 20 },
];

const CONFIG_ROTINAS_CAMPOS = [
  {
    chave: 'paralelas_rotinas',
    id: 'input-paralelas-rotinas',
    rotulo: t('config.rotinas.arquivos_processados_ao_mesmo_tempo'),
    min: PARALELISMO_MINIMO,
    max: PARALELISMO_MAXIMO,
    ajuda: (t('config.rotinas.vale_para_todas_as_rotinas') + ' ')
         + (t('config.rotinas.glossario_e_pipeline') + ' ')
         + (t('config.rotinas.cada_linha_de_paralelismo_e') + ' ')
         + t('config.rotinas.passar_do_que_a_maquina'),
  },
];

(function () {
  const linha = c => `
          <div class="config-field-row">
            <label for="${c.id}">${c.rotulo}</label>
            <input type="number" id="${c.id}" min="${c.min}" max="${c.max}" step="1" />
            ${c.sufixo ? `<span class="config-sufixo">${c.sufixo}</span>` : ''}
            ${c.ajuda ? `<p class="config-nota">${c.ajuda}</p>` : ''}
          </div>`;
  const reguas = CONFIG_REGUAS_CAMPOS.map(linha).join('');
  const reguaDoPipeline = CONFIG_PIPELINE_CAMPOS.map(linha).join('');
  const campos = CONFIG_ROTINAS_CAMPOS.map(c => `
          <div class="config-field-row">
            <label for="${c.id}">${c.rotulo}</label>
            <input type="number" id="${c.id}" min="${c.min}" max="${c.max}" step="1" />
            ${c.ajuda ? `<p class="config-nota">${c.ajuda}</p>` : ''}
          </div>`).join('');

  registrarCategoriaConfig({
    chave: 'rotinas',
    rotulo: t('config.rotinas.rotinas_da_automacao'),
    icone: '⟳',
    resumo: t('config.rotinas.como_as_rotinas_se_comportam'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.quantas_ao_mesmo_tempo')}</div>
          <p class="config-cartao-dica">
            ${t('config.rotinas.era_um_campo_dentro_de')}
          </p>
        </div>
        <div class="config-grade">${campos}</div>
      </div>


      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.quando_vale_a_pena_regenerar')}</div>
          <p class="config-cartao-dica">
            ${t('config.rotinas.quem_decide_e_o_detector')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-ignorar-so-espaco" />
              <strong>${t('config.rotinas.ignorar_mudanca_so_de_espaco')}</strong>
            </label>
            <p class="config-nota">
              ${t('config.rotinas.reindentar_um_arquivo_nao_muda')}
            </p>
          </div>
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-ignorar-so-comentario" />
              <strong>${t('config.rotinas.ignorar_mudanca_so_de_comentario')}</strong>
            </label>
            <p class="config-nota">
              ${t('config.rotinas.nasce_desligado_de_proposito_a')}
            </p>
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.tamanho_das_respostas')}</div>
          <p class="config-cartao-dica">
            ${t('config.rotinas.tres_travas_para_o_modelo')}
          </p>
        </div>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.1_teto_de_saida_proporcional')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-teto-proporcional-base">${t('config.rotinas.base_tokens')}</label>
            <input type="number" id="input-teto-proporcional-base" min="100" step="100" />
          </div>
          <div class="config-field-row">
            <label for="input-teto-proporcional-fator">${t('config.rotinas.mais_por_token_do_arquivo')}</label>
            <input type="number" id="input-teto-proporcional-fator" min="0.05" step="0.05" />
          </div>
        </div>
        <div class="config-nota" id="teto-proporcional-exemplo"></div>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.2_tamanho_maximo_de_cada')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-limite-sintese-chars">${t('config.rotinas.sintese_caracteres')}</label>
            <input type="number" id="input-limite-sintese-chars" min="1" step="50" />
          </div>
          <div class="config-field-row">
            <label for="input-limite-texto-chars">${t('config.rotinas.cada_atribuicao_frase_ou_termo')}</label>
            <input type="number" id="input-limite-texto-chars" min="1" step="50" />
          </div>
        </div>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.3_teto_de_itens_so')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-limite-atribuicoes">${t('config.rotinas.atribuicoes')}</label>
            <input type="number" id="input-limite-atribuicoes" min="1" step="1" />
          </div>
          <div class="config-field-row">
            <label for="input-limite-tags">${t('config.rotinas.tags')}</label>
            <input type="number" id="input-limite-tags" min="1" step="1" />
          </div>
          <div class="config-field-row">
            <label for="input-limite-termos-por-arquivo">${t('config.rotinas.termos_por_arquivo')}</label>
            <input type="number" id="input-limite-termos-por-arquivo" min="1" step="1" />
          </div>
        </div>
        <p class="config-nota">
          ${t('config.rotinas.bem_acima_do_que_um')}
        </p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.partes_e_costura_documentacao_tecnic')}</div>
          <p class="config-cartao-dica">${t('config.rotinas.le_um_arquivo_de_codigo')}</p>
        </div>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.1_quanto_cabe_numa_chamada')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-doc-tecnica-teto-entrada">${t('config.rotinas.arquivo_inteiro_numa_chamada_ate')}</label>
            <input type="number" id="input-doc-tecnica-teto-entrada" min="1" max="100" step="5" />
            <span class="config-sufixo">${t('config.rotinas.da_janela')}</span>
            <p class="config-nota">= <span id="doc-tecnica-entrada-tokens"></span> ${t('config.rotinas.com_a_janela_atual_ate')}</p>
          </div>
        </div>
        <p class="config-nota config-nota-passagem">${t('config.rotinas.nao_coube_vira_partes_deste')}</p>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.2_dividir_ou_deixar_de')}</strong></p>
        <div class="config-field-row">
          <label class="config-check">
            <input type="checkbox" id="input-doc-tecnica-dividir" />
            <strong>${t('config.rotinas.dividir_e_costurar_o_arquivo')}</strong>
          </label>
          <p class="config-nota">${t('config.rotinas.desligado_o_arquivo_que_nao')}</p>
        </div>
        <p class="config-nota config-nota-passagem">${t('config.rotinas.mesmo_dividindo_ha_um_maximo')}</p>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.3_o_maximo_aceito_mesmo')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-doc-tecnica-max-kb">${t('config.rotinas.tamanho_do_arquivo_ate')}</label>
            <input type="number" id="input-doc-tecnica-max-kb" min="1" step="64" />
            <span class="config-sufixo">KB</span>
          </div>
          <div class="config-field-row">
            <label for="input-doc-tecnica-max-linhas">${t('config.rotinas.linhas_ate')}</label>
            <input type="number" id="input-doc-tecnica-max-linhas" min="1" step="500" />
            <span class="config-sufixo">${t('comum.linhas_min')}</span>
          </div>
          <div class="config-field-row">
            <label for="input-doc-tecnica-max-tokens">${t('config.rotinas.tokens_ate')}</label>
            <input type="number" id="input-doc-tecnica-max-tokens" min="1" step="10000" />
            <span class="config-sufixo">${t('comum.tokens_min')}</span>
          </div>
        </div>
        <p class="config-nota">${t('config.rotinas.medidos_do_mais_barato_ao')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.partes_e_costura_resumo_de')}</div>
          <p class="config-cartao-dica">${t('config.rotinas.le_a_ficha_de_cada')}</p>
        </div>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.1_o_que_ele_le')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" checked disabled />
              <strong>${t('config.rotinas.sintese')}</strong> <span class="config-sufixo">${t('config.rotinas.sempre')}</span>
            </label>
            <p class="config-nota">${t('config.rotinas.nao_desliga_sem_ela_a')}</p>
          </div>
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-resumo-pastas-ficha-atribuicoes" />
              <strong>${t('config.rotinas.atribuicoes')}</strong>
            </label>
            <p class="config-nota">${t('config.rotinas.alimenta_a_responsabilidade_de_cada')}</p>
          </div>
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-resumo-pastas-ficha-simbolos" />
              <strong>${t('config.rotinas.simbolos_nome_tipo_e_linha')}</strong>
            </label>
            <p class="config-nota">${t('config.rotinas.alimenta_simbolos_do_resumo_desmarca')}</p>
          </div>
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-resumo-pastas-ficha-frases" />
              <strong>${t('config.rotinas.simbolos_a_frase_de_cada')}</strong>
            </label>
            <p class="config-nota">${t('config.rotinas.da_a_descricao_de_cada')}</p>
          </div>
          <div class="config-field-row">
            <label class="config-check">
              <input type="checkbox" id="input-resumo-pastas-ficha-usa" />
              <strong>${t('config.rotinas.usa_as_conexoes')}</strong>
            </label>
            <p class="config-nota">${t('config.rotinas.alimenta_conexoes_internas_e_externa')}</p>
          </div>
        </div>
        <p class="config-nota config-nota-passagem">${t('config.rotinas.com_o_que_esta_marcado')}</p>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.2_quanto_cabe_numa_chamada')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-resumo-pastas-teto-entrada">${t('config.rotinas.fichas_da_pasta_numa_chamada')}</label>
            <input type="number" id="input-resumo-pastas-teto-entrada" min="1" max="100" step="5" />
            <span class="config-sufixo">${t('config.rotinas.da_janela')}</span>
            <p class="config-nota">= <span id="resumo-pastas-entrada-tokens"></span> ${t('config.rotinas.com_a_janela_atual_ate_2')}</p>
          </div>
          <div class="config-field-row">
            <label for="input-resumo-pastas-tokens-por-arquivo">${t('config.rotinas.resposta_estimada_por_arquivo_da')}</label>
            <input type="number" id="input-resumo-pastas-tokens-por-arquivo" min="1" step="10" />
            <span class="config-sufixo">${t('comum.tokens_min')}</span>
          </div>
          <div class="config-field-row">
            <label for="input-resumo-pastas-margem-estimativa">${t('config.rotinas.margem_da_estimativa')}</label>
            <input type="number" id="input-resumo-pastas-margem-estimativa" min="1" step="5" />
            <span class="config-sufixo">%</span>
          </div>
        </div>
        <p class="config-nota" id="partes-estimativa"></p>
        <p class="config-nota config-nota-passagem">${t('config.rotinas.nao_coube_vira_partes_e')}</p>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.3_como_a_pasta_e')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-resumo-pastas-max-arquivos-por-parte">${t('config.rotinas.maximo_de_arquivos_por_parte')}</label>
            <input type="number" id="input-resumo-pastas-max-arquivos-por-parte" min="1" step="5" />
            <span class="config-sufixo">${t('comum.arquivos_min')}</span>
          </div>
        </div>
        <div class="config-field-row">
          <label class="config-check">
            <input type="checkbox" id="input-resumo-pastas-dividir" />
            <strong>${t('config.rotinas.dividir_e_costurar_a_pasta')}</strong>
          </label>
          <p class="config-nota">${t('config.rotinas.desligado_a_pasta_que_nao')}</p>
        </div>
        <p class="config-nota config-nota-passagem">${t('config.rotinas.mesmo_dividindo_ha_um_maximo')}</p>
        <p class="config-cartao-dica"><strong>${t('config.rotinas.4_o_maximo_aceito_mesmo')}</strong></p>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="input-resumo-pastas-max-arquivos">${t('config.rotinas.arquivos_direto_na_pasta_ate')}</label>
            <input type="number" id="input-resumo-pastas-max-arquivos" min="1" step="50" />
            <span class="config-sufixo">${t('comum.arquivos_min')}</span>
          </div>
          <div class="config-field-row">
            <label for="input-resumo-pastas-max-tokens">${t('config.rotinas.fichas_da_pasta_somadas_ate')}</label>
            <input type="number" id="input-resumo-pastas-max-tokens" min="1" step="10000" />
            <span class="config-sufixo">${t('comum.tokens_min')}</span>
          </div>
        </div>
        <p class="config-nota">${t('config.rotinas.contar_os_arquivos_nao_le')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.a_regua_do_que_nao')}</div>
          <p class="config-cartao-dica">
            ${t('config.rotinas.codigo_decide_pelo_que_mudou')}
          </p>
        </div>
        <div class="config-grade">${reguas}</div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.a_regua_do_pipeline')}</div>
          <p class="config-cartao-dica">${t('config.rotinas.quando_uma_frase_de_passo')}</p>
        </div>
        <div class="config-grade">${reguaDoPipeline}</div>
        <p class="config-nota">${t('config.rotinas.passo_ou_cadeia_que_entrou')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.o_que_o_pipeline_manda')} <span class="config-unidade">${t('config.rotinas.so_leitura')}</span></div>
          <p class="config-cartao-dica">${t('config.rotinas.a_arvore_inteira_areas_blocos')}</p>
        </div>
        <p class="config-nota">${t('config.rotinas.para_uma_cadeia_cada_passo')}</p>
        <pre class="config-nota" id="pipeline-envio-exemplo"></pre>
        <p class="config-nota">${t('config.rotinas.para_um_bloco_cada_ligacao')} <strong id="pipeline-envio-chamadas">12</strong> ${t('config.rotinas.chamadas_o_resto_vira_e')}</p>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.quem_entra_no_glossario')}</div>
          <p class="config-cartao-dica">
            ${t('config.rotinas.um_termo_entra_quando_aparece')}
          </p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label class="config-check">
              <input type="radio" name="glossario-minimo-modo" id="input-glossario-minimo-proporcional" value="proporcional" />
              <strong>${t('config.rotinas.proporcional_ao_tamanho_do_projeto')}</strong>
            </label>
            <label class="config-check">
              <input type="radio" name="glossario-minimo-modo" id="input-glossario-minimo-modo-fixo" value="fixo" />
              <strong>${t('config.rotinas.numero_fixo_de_arquivos')}</strong>
            </label>
          </div>
        </div>
        <div class="config-grade" id="glossario-linha-proporcional">
          <div class="config-field-row">
            <label for="input-glossario-minimo-pct">${t('config.rotinas.porcentagem_dos_arquivos_documentado')}</label>
            <input type="number" id="input-glossario-minimo-pct" min="0.5" step="0.5" />
            <span class="config-sufixo">%</span>
          </div>
          <div class="config-field-row">
            <label for="input-glossario-minimo-piso">${t('config.rotinas.nunca_menos_que')}</label>
            <input type="number" id="input-glossario-minimo-piso" min="2" step="1" />
            <span class="config-sufixo">${t('comum.arquivos_min')}</span>
          </div>
        </div>
        <div class="config-grade" id="glossario-linha-fixo">
          <div class="config-field-row">
            <label for="input-glossario-minimo-fixo">${t('config.rotinas.minimo_de_arquivos')}</label>
            <input type="number" id="input-glossario-minimo-fixo" min="2" step="1" />
            <span class="config-sufixo">${t('comum.arquivos_min')}</span>
          </div>
        </div>
        <div class="config-nota" id="glossario-minimo-exemplo"></div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.rotinas.qual_modelo_as_rotinas_usam')}</div>
          <p class="config-cartao-dica">
            ${t('config.rotinas.o_modelo_e_um_so')}
          </p>
        </div>
      </div>`,
    acoes: ('<button class="btn btn-positive" id="btn-save-rotinas">' + t('config.rotinas.salvar_rotinas') + '</button>'),
  });
})();
