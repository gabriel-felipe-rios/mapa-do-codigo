// ══════════════════════════════ ACESSO RÁPIDO: OS DOIS MODOS ══
// A pergunta deste arquivo: **o que cada modo procura, e como cada resultado
// vira uma linha.** Quem desenha a barra, abre, fecha e navega é
// `acesso-rapido.js` — a casca. Os dois se separam porque são duas perguntas,
// e juntos passariam do teto de 500 linhas da AMF.
//
// Todo modo devolve a MESMA forma, e é isso que deixa a casca desenhar sem
// saber de que modo veio a linha:
//
//   { itens: [ … ], vazio: 'texto quando não há nada' }
//
// e todo item é:
//
//   { nome, caminho, trecho, score, tecla, motivo, executar, recente }
//
// - `nome`     o que aparece em negrito
// - `caminho`  a linha cinza ao lado (caminho de arquivo, ou a aba de origem)
// - `trecho`   segunda linha, quando há
// - `score`    a porcentagem do modo Semântico, ou `null`
// - `icone`    um glifo à esquerda, quando o comando declarou um
// - `tecla`    o texto da tecla, à direita — vem do registro (`teclas.js`)
// - `teclaVazia` verdadeiro quando o comando não tem tecla nenhuma: a coluna da
//   direita diz "sem tecla" em vez de ficar em branco, que se confunde com uma
//   linha que simplesmente não tem coluna de tecla (arquivo, aba)
// - `motivo`   por que está indisponível; com motivo, a linha fica cinza
// - `executar` o que o clique (ou o Enter) faz
// - `recente`  como este item é gravado em "Usados recentemente", ou `null`
//

// ── Os dois modos ───────────────────────────────────────────────────────────
//
// A ordem aqui é só a ordem de declaração; quem manda na ordem da fila de
// botões é `settings.acesso_rapido_modos`, que o usuário arruma na tela.
//
// `precisaDeProjeto` é o que faz o modo sumir da fila quando não há projeto
// aberto — em vez de aparecer e devolver lista vazia.
//
// `listaSemTermo`: os dois modos (Comando e Ir para aba) são de memória, já têm
// a lista inteira na mão e a mostram ANTES da primeira letra — abrir o modo
// Comando e ver a caixa vazia é não descobrir que o programa tem comandos.
const ACESSO_RAPIDO_MODOS = [
  {
    chave: 'comando', rotulo: t('comum.comando'), precisaDeProjeto: false,
    listaSemTermo: true, titulo: t('acesso.rapido.modos.comandos_do_programa'),
    dica: t('acesso.rapido.modos.o_que_voce_quer_fazer'),
    buscar: async (termo) => _acrModoComando(termo),
    // ⚠️ `listar` é a MESMA resposta, sem `async`. Os dois modos de memória já
    // têm a lista na mão, e a barra a desenha antes da primeira letra — um
    // `await` ali faria a caixa piscar vazia por um quadro.
    listar: (termo) => _acrModoComando(termo),
  },
  {
    chave: 'aba', rotulo: t('acesso.rapido.modos.ir_para_aba'), precisaDeProjeto: false,
    listaSemTermo: true, titulo: t('acesso.rapido.modos.abas_do_programa'),
    dica: t('acesso.rapido.modos.nome_da_aba'),
    buscar: async (termo) => _acrModoAba(termo),
    listar: (termo) => _acrModoAba(termo),
  },
];

function acessoRapidoModo(chave) {
  return ACESSO_RAPIDO_MODOS.find((m) => m.chave === chave) || null;
}

// ── Modo Comando ─────────────────────────────────────────────────────────────
//
// Não tem catálogo próprio: lista o que o registro de teclas conhece. Toda
// tecla registrada já é um comando — tem `id`, `rotulo`, `grupo`, `ativo`,
// `motivo` e `fazer` —, e comando sem tecla nenhuma é caso legítimo: aparece
// com a direita vazia.
//
// ⚠️ O item indisponível NÃO some: fica cinza, com o motivo. Sumir com ele
// deixaria o usuário procurando um comando que existe.
function _acrModoComando(termo) {
  const alvo = termo.trim().toLowerCase();
  const todos = obterTeclas();
  const itens = todos
    .filter((c) => {
      if (!alvo) return true;
      return (c.grupo + ' ' + c.rotulo).toLowerCase().includes(alvo);
    })
    .map((c) => {
      const indisponivel = c.ativo && !c.ativo();
      // O grupo na frente é o "Python: Run file" do VS Code.
      const comPrefixo = !!c.grupo;
      return {
        nome: comPrefixo ? `${c.grupo}: ${c.rotulo}` : c.rotulo,
        caminho: '', trecho: '', score: null,
        icone: c.icone,
        tecla: c.tecla || t('acesso.rapido.modos.sem_tecla'), teclaVazia: !c.tecla,
        motivo: indisponivel ? c.motivo : '',
        executar: indisponivel ? null : () => c.fazer(),
        recente: { modo: 'comando', chave: c.id, nome: c.rotulo },
      };
    });
  return { itens, vazio: t('acesso.rapido.modos.nenhum_comando_com_esse_nome') };
}

// Reexecutar um comando vindo de "Usados recentemente": o `id` foi gravado, e
// o `fazer` é resolvido agora — a extensão que o registrou pode ter sido
// desligada desde então.
function _acrExecutarComando(id) {
  const comando = obterTeclas().find((c) => c.id === id);
  if (!comando) { showToast(t('acesso.rapido.modos.esse_comando_nao_existe_mais'), true); return; }
  if (comando.ativo && !comando.ativo()) { showToast(comando.motivo || t('acesso.rapido.modos.indisponivel_agora'), true); return; }
  comando.fazer();
}

// ── Modo "Ir para aba" ───────────────────────────────────────────────────────
//
// Também sem catálogo próprio: as abas do programa JÁ SÃO uma lista, marcada no
// DOM com `[data-taborder-group]` — é a mesma marcação que a tela "Ordem das
// abas" descobre (`tab-order.js`). Escrever aqui uma segunda lista de abas
// seria a lista que diverge da primeira no dia em que alguém acrescentar uma
// aba.
//
// ⚠️ O atributo de navegação de cada botão varia (`data-tab`, `data-asubtab`,
// `data-categoria`…) e é descoberto do mesmo jeito que lá: é o único `data-*`
// do botão que não começa com `taborder`.
//
// ⚠️ `data-taborder-rotulo` GANHA do `textContent` quando existe. O botão de
// uma categoria de Configurações tem o glifo dentro, e o `textContent` sairia
// "◆Modelo e contexto".
//
// Cada aba sai com três coisas além do rótulo, e as três são o que "ir até
// ela" precisa saber (ver `_acrIrParaAba`):
//
// - `painelId`  o id do PAINEL que o botão abre — é o valor de navegação com
//               o prefixo `data-taborder-painel` na frente, quando a barra
//               declara um (o trilho de Configurações: `data-categoria`
//               vale "modelo", e o painel é `config-secao-modelo`). É por
//               ele que uma sub-aba acha a aba de cima: o `paiId` de uma
//               barra é o `painelId` de algum botão de outra;
// - `paiId`     o painel de cima, ou '' para uma aba de primeiro nível;
// - `telaId`    em que TELA a barra mora — `projects-screen` (Projetos,
//               Arquivos, Configurações) ou `project-screen` (dentro de um
//               projeto). As duas nunca estão visíveis ao mesmo tempo;
// - `barra`     a chave da barra (`data-taborder-group`), por onde o botão é
//               reencontrado na hora do clique.
function _acrBotoesDaBarra(barra) {
  return [...barra.children].filter((el) => el.tagName === 'BUTTON');
}

function _acrAbasDoPrograma() {
  const abas = [];
  document.querySelectorAll('[data-taborder-group]').forEach((barra) => {
    const grupo = barra.dataset.taborderLabel || barra.dataset.taborderGroup;
    const chaveDaBarra = barra.dataset.taborderGroup;
    const paiId = barra.dataset.taborderParent || '';
    const prefixo = barra.dataset.taborderPainel || '';
    const tela = barra.closest('.screen');
    const telaId = tela ? tela.id : '';
    const diretos = _acrBotoesDaBarra(barra);
    const botaoModelo = diretos.find((el) =>
      Object.keys(el.dataset).some((k) => !k.startsWith('taborder')));
    if (!botaoModelo) return;
    const atributo = Object.keys(botaoModelo.dataset).find((k) => !k.startsWith('taborder'));
    const empurrar = (botao, extras) => {
      if (!botao.dataset[atributo]) return;
      // Aba escondida não entra.
      if (botao.classList.contains('hidden')) return;
      abas.push(Object.assign({
        id: botao.dataset[atributo],
        painelId: prefixo + botao.dataset[atributo],
        rotulo: (botao.dataset.taborderRotulo || botao.textContent).trim(),
        grupo, paiId, telaId, barra: chaveDaBarra,
      }, extras || {}));
    };
    diretos.forEach((botao) => empurrar(botao, null));
  });
  return abas;
}

// O botão de uma aba, achado NA HORA do clique e não guardado na lista: várias
// barras são remontadas por `innerHTML`,
// e uma referência guardada apontaria para um botão que já saiu do DOM.
function _acrBotaoDaAba(aba) {
  for (const barra of document.querySelectorAll('[data-taborder-group]')) {
    if (barra.dataset.taborderGroup !== aba.barra) continue;
    const botao = _acrBotoesDaBarra(barra).find((b) =>
      Object.keys(b.dataset).some((k) => !k.startsWith('taborder') && b.dataset[k] === aba.id));
    if (botao) return botao;
  }
  return null;
}

// Uma aba está fora de alcance quando a tela dela não é a que está aberta e
// não há como chegar lá: as abas de DENTRO do projeto, sem projeto aberto.
// (O contrário — uma aba da tela Projetos com um projeto aberto — tem
// caminho: `goBackToProjects`, que é o "← Projetos".)
function _acrMotivoDaAba(aba) {
  if (aba.telaId === 'project-screen' && !currentProject) return _ACR_SEM_PROJETO_ABA;
  return '';
}
const _ACR_SEM_PROJETO_ABA = t('acesso.rapido.modos.nenhum_projeto_aberto');

/**
 * Leva a tela até uma aba — de qualquer nível, em qualquer das duas telas.
 *
 * ⚠️ ISTO ERA O DEFEITO "clico para ir e ele não vai" (06/09/2026), e eram
 * três casos, não um:
 *
 * 1. **A aba de cima era procurada só entre as `.tab-btn`**, as abas
 *    principais de dentro do projeto. Uma categoria de Configurações tem
 *    como pai `ptab-configs`, que é um `.main-tab-btn[data-ptab]` da tela
 *    Projetos; a sub-aba de Preparar projeto tem como pai `subtab-preparar`,
 *    que é ele mesmo uma sub-aba. Nos dois casos o pai não era achado, o
 *    botão de baixo era clicado com o painel dele escondido, e nada mudava
 *    na tela. Agora o pai é achado pelo `painelId` de qualquer barra, e a
 *    subida é RECURSIVA — o nível não importa.
 * 2. **As duas telas.** Dentro de um projeto, clicar em "Configurações"
 *    trocava a aba da tela Projetos — que não estava visível. Ir a uma aba
 *    da outra tela passa primeiro por `goBackToProjects`, que é o mesmo
 *    caminho do "← Projetos" (com a pergunta de "tem coisa rodando", se as
 *    Configurações pedirem — e se o usuário desistir, a ida para).
 * 3. **Sem projeto aberto, as abas de dentro do projeto** apareciam e não
 *    iam a lugar nenhum. Agora ficam cinza, com o motivo — a mesma regra do
 *    modo Comando: sumir com elas esconderia que existem.
 *
 * ⚠️ `async`, e quem precisa que a tela JÁ esteja lá espera por ela
 * (`acessoRapidoIrParaPainel` devolve esta promessa). A subida recursiva
 * cede o fio entre um nível e outro, então "cliquei e o elemento ainda não
 * existe" é a leitura errada de quem não esperou.
 */
async function _acrIrParaAba(aba) {
  const motivo = _acrMotivoDaAba(aba);
  if (motivo) { showToast(`${t('acesso.rapido.modos.essa_aba_nao_esta_disponivel', [motivo])}`, true); return false; }

  // A tela certa, primeiro. `currentProject` continua preenchido se o
  // usuário respondeu "não" à pergunta de saída — e aí a ida para aqui.
  if (aba.telaId === 'projects-screen' && currentProject) {
    if (typeof goBackToProjects !== 'function') return false;
    await goBackToProjects();
    if (currentProject) return false;
  }

  // A aba de cima, depois — e a de cima dela, até o primeiro nível. A barra
  // de dentro só responde a clique quando o painel dela é o que está na tela.
  if (aba.paiId) {
    const pai = _acrAbasDoPrograma().find((a) => a.painelId === aba.paiId);
    if (pai && !await _acrIrParaAba(pai)) return false;
  }

  const botao = _acrBotaoDaAba(aba);
  if (!botao) { showToast(t('acesso.rapido.modos.essa_aba_nao_esta_disponivel_2'), true); return false; }
  if (!botao.classList.contains('active')) botao.click();
  return true;
}

// O "Trabalhos: Oficina" — a aba de cima na frente da sub-aba, como o VS Code
// escreve "View: Toggle…". Segue o interruptor "Ir para aba mostra a aba de
// cima na frente" (Configurações › Acesso rápido); aba de primeiro nível não
// tem o que pôr na frente.
function _acrNomeDaAba(a, abas) {
  if (!_acrConfig().prefixoAba) return a.rotulo;
  const pai = a.paiId ? abas.find((x) => x.painelId === a.paiId) : null;
  const prefixo = a.prefixoDoPai || (pai && pai.rotulo);
  return prefixo ? `${prefixo}: ${a.rotulo}` : a.rotulo;
}

function _acrModoAba(termo) {
  const alvo = termo.trim().toLowerCase();
  const abas = _acrAbasDoPrograma();
  const itens = abas
    .map((a) => Object.assign({ nomeNaBarra: _acrNomeDaAba(a, abas) }, a))
    .filter((a) => !alvo || (a.grupo + ' ' + a.nomeNaBarra).toLowerCase().includes(alvo))
    .map((a) => {
      const motivo = _acrMotivoDaAba(a);
      return {
        nome: a.nomeNaBarra, caminho: a.grupo, trecho: '', score: null,
        tecla: '', motivo,
        executar: motivo ? null : () => _acrIrParaAba(a),
        recente: { modo: 'aba', chave: a.id, nome: a.rotulo },
      };
    });
  return { itens, vazio: t('acesso.rapido.modos.nenhuma_aba_com_esse_nome') };
}

// ── Executar um item de "Usados recentemente" ────────────────────────────────
// Levar a tela até um painel pelo id dele — a aba, ou a sub-aba com a aba de
// cima junto. É o que os comandos do catálogo usam para agir numa aba que ainda
// não foi aberta: o `fazer` leva o usuário até lá e só então age, que é o que
// ele quis dizer ao digitar o nome do comando.
//
// ⚠️ Devolve uma PROMESSA, e quem age no painel logo depois espera por ela:
// a ida a uma sub-aba passa pela aba de cima primeiro, e cede o fio entre um
// nível e outro (ver `_acrIrParaAba`).
// eslint-disable-next-line no-unused-vars
async function acessoRapidoIrParaPainel(painelId) {
  const aba = _acrAbasDoPrograma().find((a) => a.id === painelId || a.painelId === painelId);
  if (!aba) return false;
  return _acrIrParaAba(aba);
}

// eslint-disable-next-line no-unused-vars
function acessoRapidoExecutarRecente(recente) {
  if (recente.modo === 'comando') return _acrExecutarComando(recente.chave);
  if (recente.modo === 'aba') {
    const aba = _acrAbasDoPrograma().find((a) => a.id === recente.chave);
    if (!aba) { showToast(t('acesso.rapido.modos.essa_aba_nao_esta_disponivel_2'), true); return; }
    return _acrIrParaAba(aba);
  }
  return undefined;
}
