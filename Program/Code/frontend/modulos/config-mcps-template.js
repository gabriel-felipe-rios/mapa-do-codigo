// ═══════════════════════════ TEMPLATE: Configurações — Servidores MCP ══
// Onde a PASTA de um MCP de terceiro é copiada, dentro do projeto do usuário.
//
// ⚠️ **Esta categoria não é a de cima.** "Servidores MCP do programa"
// (`config-mcp-template.js`, chave `mcp`) são os LIMITES dos dois servidores
// que o programa traz: quanto cada ferramenta devolve ao assistente externo.
// Esta (chave `mcps`) é o que o programa faz ao LIGAR um MCP que veio de fora.
// A diferença de uma letra na chave é deliberada, e as duas têm "Restaurar
// padrão" separado: quem afinou vinte limites não pode perdê-los ao consertar
// um caminho de pasta.
//
// ⚠️ **POR QUE ISTO NÃO MORA NO PRESET DO ASSISTENTE EXTERNO.** O preset guarda
// o que VARIA entre Claude Code, Cursor e Codex. O destino do arquivo de
// REGISTRO varia mesmo (`.mcp.json` × `.cursor/mcp.json`) e continua lá. O
// destino da PASTA não varia: o apontador guarda caminho absoluto, e nenhum
// assistente exige nada sobre onde o servidor fica.
//
// ⚠️ **A grafia `MCPs` é obrigatória** — M, C, P maiúsculos, s minúsculo. É o
// mesmo texto do nome da categoria na biblioteca (`User data/MCPs/`) e da
// sub-aba. Uma terceira grafia aqui faria o usuário procurar a pasta errada.
//
// Precisa rodar DEPOIS de `config-categorias.js` e de `config-template.js`.

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  const conteudo = `
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcps.onde_a_pasta_do_mcp')}</div>
          <p class="config-cartao-dica">${t('config.mcps.ligar_um_mcp_de_terceiro')}</p>
        </div>
        <div class="config-grade">
          <div class="config-field-row">
            <label for="cmcps-mcps_destino_da_pasta">${t('config.mcps.destino_da_pasta_dentro_do')}</label>
            <input type="text" id="cmcps-mcps_destino_da_pasta" spellcheck="false" />
            <p class="config-nota">${t('config.mcps.padrao_mcps_campo_vazio_volta')}</p>
          </div>
        </div>
      </div>
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcps.desligar_um_mcp_apaga_a')}</div>
          <p class="config-cartao-dica">${t('config.mcps.e_o_contrario_do_que')}</p>
        </div>
      </div>
      <div class="config-cartao">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.mcps.vale_na_proxima_vez_que')}</div>
          <p class="config-cartao-dica">${t('config.mcps.mudar_este_caminho_nao_move')}</p>
        </div>
      </div>`;

  registrarCategoriaConfig({
    chave: 'mcps',
    // Glifo monocromático, como as outras — ver `Componentes/Trilho de
    // categorias.md`. `⊞` diz o que esta categoria é: o que se ACRESCENTA de
    // fora, ao lado do `⇄` dos dois que já vêm dentro.
    icone: '⊞',
    rotulo: t('config.mcps.servidores_mcp'),
    resumo: t('config.mcps.o_que_acontece_ao_ligar'),
    conteudo,
    acoes: ('<button class="btn btn-positive" id="btn-save-mcps">' + t('config.mcps.salvar_servidores_mcp') + '</button>'),
  });
})();
