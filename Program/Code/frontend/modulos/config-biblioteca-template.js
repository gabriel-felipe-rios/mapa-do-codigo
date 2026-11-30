// ══════════════════════════════ Configurações → Arquivos (markup) ══
// Como o programa reconhece o PRINCIPAL de uma skill — o `.md` que vira
// `SKILL.md` na cópia para o projeto. Era regra fixa no código (pelo
// `description:` do cabeçalho) e virou escolha do usuário em 2026-09-21:
// "depende da pessoa que for mexer". Comportamento em `config-biblioteca.js`.
//
// ⚠️ SÓ DE SKILLS, de propósito. As outras categorias têm forma fixa (comando é
// arquivo solto, regra tem o nome da pasta, agente e instrução base são o
// próprio arquivo) — uma pílula para elas seria campo que não faz nada. Decisão
// da discussão "Pendências da reforma dos comandos e skills" (D4, P2).
//
// 🔴 A `chave` É `biblioteca`, e o rótulo é "Arquivos". Não é descuido:
// `arquivos` é a chave de "Assistentes externos" (que ERA "Arquivos" até
// 2026-09-02) em `_CONFIG_REPINTORES`, em `_PADROES_POR_CATEGORIA` e no
// trilho — três lugares, zero verificação. Reaproveitá-la apagaria aquela
// categoria sem um erro sequer.
//
// ⚠️ A posição da tag <script> deste arquivo no index.html é a posição da
// categoria no trilho: logo abaixo de "Assistentes externos", que é a vizinha
// de assunto (ela diz PARA ONDE a biblioteca vai; esta diz COMO se lê).
//
// Glifo monocromático, nunca emoji, como as outras: `▥` — uma pasta com
// divisões, o que a biblioteca é.
(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  // Os valores espelham `PADROES_DA_BIBLIOTECA` em `padroes_de_fabrica.py`.
  // Uma opção nova entra aqui E lá — a tela não inventa valor.
  const opcao = (nome, valor, titulo, desc, extra = '') => `
        <label class="config-opcao">
          <input type="radio" name="${nome}" value="${valor}" />
          <span class="config-opcao-marca"></span>
          <span class="config-opcao-corpo">
            <span class="config-opcao-titulo">${titulo}</span>
            <span class="config-opcao-desc">${desc}</span>${extra}
          </span>
        </label>`;

  registrarCategoriaConfig({
    chave: 'biblioteca',
    rotulo: t('comum.arquivos'),
    icone: '▥',
    resumo: t('config.biblioteca.como_o_programa_reconhece_os'),
    conteudo: `
      <div class="config-cartao" data-config-busca="skill principal SKILL.md description nome da pasta arquivo fixo biblioteca">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.biblioteca.qual_arquivo_e_o_principal')}</div>
          <p class="config-cartao-dica">${t('config.biblioteca.uma_skill_e_uma_pasta')}</p>
        </div>
        <div class="config-opcoes" id="cfb-principal">
${opcao('cfb-principal', 'nome-da-pasta',
        (t('config.biblioteca.o_md_com_o_mesmo') + ' ' + '<span class="config-opcao-padrao">' + t('comum.padrao_min') + '</span>'),
        t('config.biblioteca.a_regra_fica_visivel_na'),
        `<span class="config-opcao-arvore">Padrões de interface/
├── <b>padroes-de-interface.md</b>
└── configuracao-inicial.md</span>`)}
${opcao('cfb-principal', 'nome-fixo',
        t('config.biblioteca.um_arquivo_com_nome_fixo'),
        t('config.biblioteca.o_mesmo_nome_em_toda'),
        `<span class="config-opcao-campo"><label for="cfb-nome-fixo">${t('config.biblioteca.nome_do_arquivo')}</label>
              <input type="text" id="cfb-nome-fixo" spellcheck="false" autocomplete="off" /></span>
            <span class="config-opcao-arvore">Padrões de interface/
├── <b>SKILL.md</b>
└── configuracao-inicial.md</span>`)}
${opcao('cfb-principal', 'description',
        t('config.biblioteca.o_que_tem_description_no'),
        t('config.biblioteca.so_um_arquivo_da_pasta'),
        `<span class="config-opcao-arvore">Padrões de interface/
├── <b>padroes-de-interface.md</b>   ← description: …
└── configuracao-inicial.md</span>`)}
        </div>
        <p class="config-nota">${t('config.biblioteca.pasta_com_um_md_so')}</p>
      </div>

      <div class="config-cartao" data-config-busca="empate recusar avisar primeiro ordem alfabética">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.biblioteca.quando_nenhum_arquivo_bate_ou')}</div>
          <p class="config-cartao-dica">${t('config.biblioteca.o_que_a_copia_faz')}</p>
        </div>
        <div class="config-opcoes" id="cfb-empate">
${opcao('cfb-empate', 'recusar',
        (t('config.biblioteca.nao_copiar_e_avisar') + ' ' + '<span class="config-opcao-padrao">' + t('comum.padrao_min') + '</span>'),
        t('config.biblioteca.o_item_fica_desligado_e'))}
${opcao('cfb-empate', 'primeiro',
        t('config.biblioteca.usar_o_primeiro_em_ordem'),
        t('config.biblioteca.copia_sempre_o_principal_pode'))}
        </div>
      </div>`,
    acoes: ('<button class="btn btn-positive" id="btn-save-biblioteca">' + t('botao.salvar') + '</button>'),
  });
})();
