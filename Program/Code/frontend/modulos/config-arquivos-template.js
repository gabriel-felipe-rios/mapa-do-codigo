// ══════════════════════════════════ CONFIGURAÇÕES: Assistentes externos
// Um assistente externo é o programa que roda o código por fora deste aqui —
// Claude Code, Cursor, Codex/Antigravity, OpenCode, Gemini CLI. Esta categoria
// responde duas perguntas sobre ele: PARA ONDE cada categoria da biblioteca vai
// dentro do projeto, e COMO ela chega lá. (O cartão «Lançamento» — comando e
// flags do terminal da Oficina — saiu em 2026-11-30: a Oficina não existe mais.)
//
// ⚠️ ISTO ERA A CATEGORIA "Arquivos", e ela respondia só as duas últimas. A
// primeira morava em Arquivos › Agentes › Assistentes externos, e o "para onde
// vai" tinha um segundo dono em Configurações › Preparar projeto. Eram três
// listas casadas pelo campo `nome`, por string, sem verificação nenhuma — e foi
// esse casamento que perdeu o OpenCode sozinho do disco do usuário. Fundidas em
// 2026-09-02.
//
// 🔴 A `chave` CONTINUA `'arquivos'`, mesmo o rótulo tendo mudado. Ela casa com
// `_CONFIG_REPINTORES.arquivos` (config-categorias.js), com
// `_PADROES_POR_CATEGORIA['arquivos']` (configuracoes.py) e com o
// `data-categoria` do trilho. Três lugares, um nome, ZERO verificação: trocar a
// chave aqui apaga a categoria da tela sem um erro sequer.
//
// ⚠️ Glifo monocromático, e não emoji: as outras categorias usam
// `◑ ▦ ⚒ ◈ ⇄ ◧ ⟳ ◐ ⠿ ◆ ◷ ⊞`, todos herdando a cor do texto do trilho. Um emoji
// colorido aqui quebraria a fileira — ver `Componentes/Trilho de categorias.md`.
// `⌁` diz o que a categoria é: o programa externo que é acionado.
//
// O casco é estático; a grade de destinos é
// pintada por `config-arquivos.js` a partir do assistente selecionado.
(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'arquivos',
    rotulo: t('config.arquivos.assistentes_externos'),
    icone: '⌁',
    resumo: t('config.arquivos.como_cada_assistente_e_lancado'),
    conteudo: `
      <div class="config-cartao" data-config-busca="assistente externo claude cursor codex opencode gemini duplicar renomear excluir padrão">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.arquivos.assistentes')}</div>
          <p class="config-cartao-dica">
            ${t('config.arquivos.cada_assistente_e_um_programa')}
          </p>
        </div>
        <div class="cpr-pills" id="cfa-pills"></div>
        <div class="cpr-pill-acoes">
          <button type="button" class="btn btn-muted btn-sm" id="btn-cfa-renomear">${t('config.arquivos.renomear')}</button>
          <button type="button" class="btn btn-muted btn-sm" id="btn-cfa-duplicar">${t('config.arquivos.duplicar')}</button>
          <button type="button" class="btn btn-muted btn-sm" id="btn-cfa-padrao">${t('config.arquivos.definir_como_padrao')}</button>
          <button type="button" class="btn btn-muted btn-sm" id="btn-cfa-excluir">${t('comum.excluir')}</button>
        </div>
        <p class="config-nota config-nota-alerta hidden" id="cfa-erros"></p>
      </div>

      <div class="cpr-editando">${t('config.arquivos.editando_o_assistente')} <b id="cfa-editando-nome">—</b></div>

      <div class="config-cartao" data-config-busca="destino formato skill comando mcp instruções base agentes pasta solto">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.arquivos.destinos')}</div>
          <p class="config-cartao-dica">
            ${t('config.arquivos.caminhos_contados_a_partir_da')}
          </p>
        </div>
        <div class="cfa-grade" id="cfa-grade"></div>
        <p class="config-nota">
          ${t('config.arquivos.arquivo_de_entrada_preenchido_o')}
        </p>
        <p class="config-nota">
          ${t('config.arquivos.em_instrucoes_base_o_que')}
        </p>
        <p class="config-nota">
          ${t('config.arquivos.o_agrupamento_em_pastas_da')}
        </p>
      </div>

      <div class="config-cartao" data-config-busca="normalizar nome slug SKILL.md frontmatter">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.arquivos.o_que_o_programa_arruma')}</div>
          <p class="config-cartao-dica">
            ${t('config.arquivos.nada_disto_toca_a_sua')}
          </p>
        </div>
        <ul class="cfa-normalizacao">
          <li>${t('config.arquivos.o_nome_da_pasta_vira')}</li>
          <li>${t('config.arquivos.o_arquivo_principal_e_renomeado')}</li>
          <li>${t('config.arquivos.o_cabecalho_recebe_name_igual')}</li>
        </ul>
      </div>`,
    acoes: `
      <button type="button" class="btn btn-positive" id="btn-save-arquivos">${t('config.arquivos.salvar_assistente')}</button>`,
  });
})();
