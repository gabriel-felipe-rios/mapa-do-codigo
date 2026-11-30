// ═════════════════════════ TEMPLATE: Configurações → Desempenho dos mapas
// Markup da categoria que regula quanto o desenho dos mapas pode perder de
// qualidade enquanto o usuário arrasta ou amplia.
//
// Injetado por JS, e não escrito no `index.html`, porque o shell já passou das
// 500 linhas da AMF — mesmo motivo dos outros `*-template.js`.
//
// Era uma seção pendurada no fim da rolagem da aba; virou uma categoria do
// trilho (ver `config-categorias.js`). Os ids dos controles não mudaram, então
// `config-render.js` continua valendo como está.
//
// Por que isto é configuração e não um número no código: o ponto certo depende
// do tamanho do projeto e da máquina. Em vez de o usuário pedir ajuste a cada
// tentativa, ele arrasta o slider e acha o dele.
(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'render',
    rotulo: t('config.render.desempenho_dos_mapas'),
    icone: '◧',
    resumo: t('config.render.qualidade_do_desenho_o_esboco'),
    conteudo: `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.render.durante_o_movimento')}</div>
          <p class="config-cartao-dica">
            ${t('config.render.enquanto_voce_arrasta_ou_amplia')}
          </p>
        </div>

        <div class="config-grade">
          <div class="config-field-row">
            <label for="cfg-mov-resolucao">${t('config.render.resolucao_durante_o_movimento')}</label>
            <div class="config-slider-row">
              <input type="range" id="cfg-mov-resolucao" min="25" max="100" step="5">
              <span class="config-slider-val" id="cfg-mov-resolucao-val">50%</span>
            </div>
            <p class="config-nota">
              ${t('config.render.abaixo_de_100_o_desenho')}
            </p>
          </div>

          <!-- ⚠️ O rótulo diz "ESCONDER", e cada item começa com um verbo, de
               propósito. Antes era "O que some durante o movimento" seguido de
               substantivos ("Nomes dos arquivos"), e nessa forma marcar a caixa
               parecia LIGAR o desenho do nome — o contrário do que faz.
               Num painel chamado "Desempenho", a leitura natural de desmarcar é
               "desliguei, logo ficou mais leve", e é o oposto: desmarcado
               significa desenhar tudo durante o gesto, que é o mais pesado que
               existe. Aconteceu de verdade, em 23/08/2026. -->
          <div class="config-field-row">
            <label>${t('config.render.esconder_durante_o_movimento')}
              <span class="config-check-nota">${t('config.render.cada_caixa_marcada_deixa_o')}</span></label>
            <label class="config-check"><input type="checkbox" id="cfg-mov-sem-rotulos">
              ${t('config.render.esconder_os_nomes_dos_arquivos')}</label>
            <label class="config-check"><input type="checkbox" id="cfg-mov-sem-setas">
              ${t('config.render.esconder_as_pontas_de_seta')} <span class="config-check-nota">${t('config.render.o_mais_caro_de_desenhar')}</span></label>
            <label class="config-check"><input type="checkbox" id="cfg-mov-sem-contorno">
              ${t('config.render.esconder_o_contorno_das_caixas')}</label>
            <label class="config-check"><input type="checkbox" id="cfg-mov-sem-ligacoes">
              ${t('config.render.esconder_as_linhas_de_ligacao')} <span class="config-check-nota">${t('config.render.o_maior_ganho_e_o')}</span></label>
            <label class="config-check"><input type="checkbox" id="cfg-mov-sem-cor">
              ${t('config.render.esconder_as_cores_por_linguagem')}</label>
            <label class="config-check"><input type="checkbox" id="cfg-mov-sem-destaque">
              ${t('config.render.esconder_o_destaque_da_selecao')} <span class="config-check-nota">${t('config.render.as_ligacoes_acesas_e_o')}</span></label>
            <p class="config-nota">
              ${t('config.render.com_nenhuma_marcada_o_mapa')}
            </p>
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.render.com_o_mapa_parado')}</div>
          <p class="config-cartao-dica">
            ${t('config.render.estes_dois_valem_mesmo_sem')}
          </p>
        </div>

        <div class="config-grade">
          <div class="config-field-row">
            <label for="cfg-lod-limite">${t('config.render.simplificar_abaixo_de')}</label>
            <div class="config-slider-row">
              <input type="range" id="cfg-lod-limite" min="30" max="100" step="5">
              <span class="config-slider-val" id="cfg-lod-limite-val">65%</span>
            </div>
            <p class="config-nota">
              ${t('config.render.afastado_alem_deste_ponto_nomes')}
            </p>
          </div>

          <div class="config-field-row">
            <label for="cfg-margem">${t('config.render.area_desenhada_alem_da_tela')}</label>
            <div class="config-slider-row">
              <input type="range" id="cfg-margem" min="20" max="150" step="10">
              <span class="config-slider-val" id="cfg-margem-val">50%</span>
            </div>
            <p class="config-nota">
              ${t('config.render.folga_desenhada_fora_da_vista')}
            </p>
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.render.mapa_em_niveis')}</div>
          <p class="config-cartao-dica">
            ${t('config.render.nos_niveis_arquivos_e_funcoes')}
          </p>
        </div>

        <div class="config-grade">
          <div class="config-field-row">
            <label for="cfg-niveis-cartoes">${t('config.render.usar_o_esboco_a_partir')}
              <span class="config-unidade">${t('config.render.cartoes_na_tela')}</span></label>
            <input type="number" id="cfg-niveis-cartoes" min="0" max="2000" step="10">
            <p class="config-nota">
              ${t('config.render.menos_aqui_o_esboco_entra')}
            </p>
          </div>
        </div>
      </div>

      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.render.ligacoes_impacto')}</div>
          <p class="config-cartao-dica">
            ${t('config.render.o_impacto_abre_com_os')}
          </p>
        </div>

        <div class="config-grade">
          <div class="config-field-row">
            <label for="cfg-impacto-hub">${t('config.render.esconder_ao_abrir_arquivo_com')}
              <span class="config-unidade">${t('config.render.ligacoes_parenteses')}</span></label>
            <input type="number" id="cfg-impacto-hub" min="5" max="115" step="5">
            <p class="config-nota">
              ${t('config.render.menos_aqui_esconde_mais_o')}
            </p>
          </div>
        </div>
      </div>`,
    acoes: `
      <button class="btn btn-positive" id="btn-save-render">${t('config.render.salvar_desempenho')}</button>`,
  });
})();
