// ══════════════════════════════════ CONFIGURAÇÕES: Preparar projeto
// O molde que todo projeto novo recebe. Existe porque os destinos do Preparar
// estavam cravados no código, todos no formato do Claude Code — quem usa Cursor
// ou Codex tinha de arrumar tudo na mão depois de cada projeto.
//
// ⚠️ Glifo monocromático, e não emoji: as outras onze categorias usam
// `◑ ▦ ⚒ ◈ ⇄ ◧ ⟳ ◐ ⠿ ◆ ◷`, todos herdando a cor do texto do trilho. Um emoji
// colorido aqui quebraria a fileira inteira — ver `Componentes/Trilho de
// categorias.md`. `⊞` diz o que a categoria é: um molde, uma grade a preencher.
// (Os emojis dos CARTÕES do painel Preparar são outra história, e ficam: a
// regra é do trilho, e não foi estendida até lá — D33.)
//
// O casco é estático; as listas e os campos são pintados por `config-preparar.js`
// a partir do preset selecionado — trocar de preset repinta tudo abaixo das
// pílulas, e um markup fixo por preset não teria como.
//
// ⚠️ NÃO HÁ MAIS CARTÃO DE DESTINO AQUI, e nem o texto do CLAUDE.md. Os dois
// saíram em 2026-09-02. O destino é do ASSISTENTE EXTERNO (Configurações ›
// Assistentes externos), e o texto virou um ITEM DA BIBLIOTECA, em
// `User data/Instruções base/`. O início rápido responde só duas perguntas:
// QUAIS itens vão, e QUE PASTAS nascem junto.
//
// ⚠️ O que ficou no lugar deles é um ESPELHO SÓ-LEITURA dos destinos que vêm do
// assistente escolhido. Ele existe para a pergunta "para onde isso vai?" ter
// resposta na tela onde ela nasce — mas editá-lo aqui recriaria a segunda
// verdade que a fusão desfez, e por isso ele não é editável.
//
// ⚠️ "O que este preset copia da biblioteca" tem DOIS níveis de aba, e não uma
// lista corrida de caixas. Eram quatro caixas (um tipo cada); com a escolha item
// por item viraram quatro listas empilhadas, e uma lista corrida cresce com a
// biblioteca até o cartão não caber na tela. As abas dão altura constante.
//
//   nível 1 — a CATEGORIA. São SEIS desde 2026-09-02: Skills · Comandos ·
//             Servidores MCP · Regras e instruções · Instruções base ·
//             Agentes. Classe `.cpr-bib-aba`, própria, e não reusa
//             `.subtab-btn`: aquela é navegação de segundo nível registrada em
//             `tab-order.js` por `data-taborder-group`, e esta seleciona
//             CONTEÚDO dentro de um cartão — ver `Componentes/Barra de
//             sub-abas.md`, "Sub-aba sem painel próprio". O desenho (sublinhado
//             teal, 13px/500) é o mesmo de propósito.
//   nível 2 — a ORIGEM (Favoritos · Gerais, mais Do programa só em Servidores
//             MCP). Aqui é reuso de verdade:
//             `.arq-inner-tabs` / `.arq-inner-tab` (`arquivos.css`), o MESMO
//             componente e os MESMOS rótulos da aba Arquivos. É a mesma
//             separação, e ver dois desenhos diferentes para ela custaria mais
//             que a classe compartilhada.
//
// ⚠️ "Marcar todos" e "Limpar" ficam na fileira do nível 2, e agem **só sobre a
// origem aberta**. É onde o usuário os pediu, e é a única leitura possível de um
// botão que mora ao lado de "Favoritos / Gerais".
//
// ⚠️ "Do programa" é uma TERCEIRA sub-aba, e só em `mcps`: os dois servidores do
// programa (Assistente e Trabalhos) não são favoritos nem gerais — é fato do
// item, não escolha do usuário. Igualzinho à aba Arquivos, de propósito.
//
// ⚠️ A fileira de origem só aparece em QUATRO das seis (D11):
// `instrucoes-base` e `agentes` entraram na seleção sem entrar na marca de
// origem. Quem diz isso é o campo `tem_origem` que o backend manda junto — não
// há `if` por nome de categoria em lugar nenhum desta tela.
//
// ⚠️ `instrucoes-base` é de ESCOLHA ÚNICA (radio), e também não por um `if`: o
// backend manda `escolha_unica` na mesma lista. O motivo é físico — o destino
// dela é a raiz do projeto, e dois itens marcados copiariam para o mesmo
// caminho, o segundo por cima do primeiro, sem aviso nenhum.
(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'preparar',
    rotulo: t('config.preparar.preparar_projeto'),
    icone: '⊞',
    resumo: t('config.preparar.o_molde_que_todo_projeto'),
    conteudo: `
      <div class="config-cartao" data-config-busca="início rápido molde duplicar renomear">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.preparar.inicios_rapidos')}</div>
          <p class="config-cartao-dica">
            ${t('config.preparar.um_inicio_rapido_e_o')}
          </p>
        </div>
        <div class="cpr-pills" id="cpr-pills"></div>
        <div class="cpr-pill-acoes">
          <button type="button" class="btn btn-muted btn-sm" id="btn-cpr-renomear">${t('config.preparar.renomear')}</button>
          <button type="button" class="btn btn-muted btn-sm" id="btn-cpr-duplicar">${t('config.preparar.duplicar')}</button>
          <button type="button" class="btn btn-muted btn-sm" id="btn-cpr-excluir">${t('comum.excluir')}</button>
        </div>
        <p class="config-nota config-nota-alerta hidden" id="cpr-erros"></p>
      </div>

      <div class="cpr-editando">${t('config.preparar.editando_o_inicio_rapido')} <b id="cpr-editando-nome">—</b></div>

      <div class="config-cartao" data-config-busca="assistente externo destino para onde vai">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('comum.assistente_externo')}</div>
          <p class="config-cartao-dica">
            ${t('config.preparar.qual_assistente_este_inicio_rapido')}
          </p>
        </div>
        <div class="cpr-campo-solto">
          <select id="cpr-assistente"></select>
        </div>
        <div class="cfa-grade" id="cpr-espelho"></div>
        <p class="config-nota">
          ${t('config.preparar.so_leitura_para_mudar_um')}
        </p>
      </div>

      <div class="config-cartao" data-config-busca="copiar skills comandos mcp regras biblioteca itens do programa geral">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.preparar.o_que_este_inicio_rapido')}</div>
          <p class="config-cartao-dica">
            ${t('config.preparar.item_por_item_em_seis')}
          </p>
        </div>
        <div class="cpr-bib-abas" id="cpr-bib-abas"></div>
        <div id="cpr-bib-busca"></div>
        <div class="cpr-bib-barra" id="cpr-bib-barra"></div>
        <div class="cpr-bib" id="cpr-bib"></div>
        <p class="config-nota">
          ${t('config.preparar.favoritos_gerais_e_so_em')}
        </p>
      </div>

      <div class="config-cartao" data-config-busca="pasta raiz pasta de trabalho remover contexto sem leitura arrastar">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.preparar.pastas_criadas_na_pasta_raiz')}</div>
          <p class="config-cartao-dica">
            ${t('config.preparar.caminhos_contados_a_partir_da')}
            ${t('config.preparar.pastas_de_trabalho_e_arrastar')}
          </p>
        </div>
        <div class="cpr-pastas" id="cpr-pastas-raiz"></div>
        <div class="cpr-add">
          <input type="text" id="cpr-add-raiz" placeholder="${t('config.preparar.nova_pasta_subpasta')}">
          <button type="button" class="btn btn-primary btn-sm" data-cpr-add="raiz">${t('config.preparar.adicionar')}</button>
        </div>
        <p class="config-nota">
          ${t('config.preparar.preparar_nunca_sobrescreve_pasta_que')}
        </p>
      </div>`,
    acoes: `
      <button type="button" class="btn btn-positive" id="btn-save-preparar">${t('config.preparar.salvar_inicio_rapido')}</button>`,
  });
})();
