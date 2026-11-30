// ══ TELA PROJETOS → aba Arquivos (a biblioteca GLOBAL) ════════════════════
//
// A mesma biblioteca, vista de fora de qualquer projeto.
//
// ⚠️ AQUI NÃO EXISTE "LIGAR". Ligar um item é copiá-lo para dentro de um
// projeto, e nesta tela não há projeto — o card global mostra o que existe e
// deixa editar, e nada mais. É essa a diferença com `_arqCardProjeto`, na
// casca, e é por isso que os dois cards são dois.
//
// ⚠️ `GARQ_KINDS` NÃO É `ARQ_KINDS`. A tela global mostra categorias que a do
// projeto não mostra (e vice-versa); igualar as duas listas faria aparecer aqui
// uma categoria cujo card sabe ligar — sem ter onde.

// ══════════════════════════════════════════════════════ TELA: PROJETOS — ABA ARQUIVOS (global) ══
const GARQ_KINDS = [
  { key: 'skills',         listId: 'garq-skills-list',         icon: '📄', label: t('arquivos.rotulo.skill'),         emptyPath: 'User data/Skills/',         origem: true, split: true },
  { key: 'comandos',       listId: 'garq-comandos-list',       icon: '⌨️', label: t('arquivos.rotulo.comando'),       emptyPath: 'User data/Comandos/',       origem: true, split: true },
  { key: 'mcps',           listId: 'garq-mcps-list',           icon: '🔌', label: 'MCP',           emptyPath: 'User data/MCPs/',           origem: true, split: true },
  { key: 'instrucoes-base',   listId: 'garq-instrucoes-base-list',   icon: '📘', label: t('arquivos.global.instrucao_base'),    emptyPath: 'User data/Instruções base/', origem: true, split: true },
  { key: 'agentes',           listId: 'garq-agentes-list',           icon: '🤖', label: t('arquivos.rotulo.agente'),            emptyPath: 'User data/Agentes/', origem: true, split: true },
  { key: 'hooks',             listId: 'garq-hooks-list',             icon: '⚡', label: t('arquivos.rotulo.hook'),              emptyPath: 'User data/Hooks/', origem: true, split: true },
];

async function initGlobalArquivosTab() {
  // "Como adicionar" saiu desta aba: mora em Explicações › Como adicionar.
  for (const kind of GARQ_KINDS) {
    const r = await window.pywebview.api.list_arquivos(kind.key);
    renderGlobalArquivosCategory(kind, r.success ? r.items : []);
  }
}

// ⛔ Aqui vivia `_garqLigarVisoesDeAgente`, o alternador entre a lista de
// agentes e o formulário do assistente externo. Ele saiu em 2026-09-02, com o
// formulário: o assistente externo virou uma categoria de Configurações, e a
// sub-aba Agentes voltou a ter UMA visão só (D16).
//
// ⚠️ Ele chamava `initArquivosAssistentes` atrás de um `typeof`, e é por isso
// que nada quebrava visivelmente quando metade da tela sumia — o recurso
// simplesmente desaparecia. Se aparecer outra referência àquele nome, é resto.

function renderGlobalArquivosCategory(kind, items) {
  const container = document.getElementById(kind.listId);
  if (!container) return;
  // ⚠️ A BARRA DE AGENTES VAI DENTRO DO PAINEL, à direita do trilho — é onde as
  // pílulas de todas as outras categorias nascem (`_arqRenderSemTrilho` recebe
  // o painel, não o container). Fora dele ela virava uma faixa da largura
  // inteira ACIMA do trilho, deixando um retângulo vazio ao lado — e a sub-aba
  // Agentes era a única com essa silhueta.
  //
  // O elemento é o do template, estável: `_arqComTrilho` o MOVE para dentro do
  // painel a cada pintura, e por isso os ouvintes e a visão escolhida
  // atravessam as repinturas. Ver o ⚠️ de `_arqComTrilho`.
  //
  // ⚠️ A guarda `naLista` que existia aqui saiu junto com a segunda visão: não
  // há mais para onde a lista se esconder, então a barra é sempre a da vez.
  _arqRenderList(container, kind, items, (item) => _arqCardGlobal(kind, item));

  // ⛔ Aqui existiam os botões "⚙ formatar" e "＋ criar". Saíram de propósito:
  // desde que uma pasta com qualquer arquivo solto dentro já é um item, criar
  // pela tela virou o caminho longo para o que arrastar a pasta faz num
  // segundo. Quem precisa do formato certo pega o prompt pronto na sub-aba
  // "Como adicionar" e manda a IA gerar. Os dois que ficaram — remover e a
  // estrelinha — são os que a tela faz melhor que o explorador de arquivos.
  //
  // ⛔ AGENTE TAMBÉM NÃO TEM MAIS. Existiu um «＋ Novo agente» com um editor
  // do frontmatter, e saiu em 2026-11-30 a pedido do usuário: o agente se
  // escreve por fora, como skill, comando, MCP, instrução base e hook — basta
  // copiar a pasta para a biblioteca e ele aparece aqui. Um editor só para um
  // tipo ficava velho rápido (os campos e as ferramentas mudam a cada versão
  // do assistente externo).
}

// ⚠️ "SEM `tools`" NÃO É "SEM FERRAMENTA" — É O CONTRÁRIO, E O RÓTULO PRECISA
// DIZER ISSO COM PALAVRA. No Claude Code, um agente que OMITE `tools` no
// frontmatter herda TODAS as ferramentas da sessão. Um campo vazio na tela
// insinuaria um agente inofensivo onde há um agente com acesso total — o erro
// de leitura mais caro que esta lista pode induzir.
//
// Só a categoria Agentes tem esta linha: `ferramentas` só vem preenchido para
// ela (ver `list_arquivos`, ramo `kind == 'agentes'`), e o `undefined` das
// outras devolve string vazia — é o que as deixa intocadas.
function arqFerramentasDoAgente(item) {
  if (item.ferramentas === undefined) return '';
  const herda = !String(item.ferramentas).trim();
  const texto = herda ? t('arquivos.global.herda_todas_as_ferramentas') : item.ferramentas;
  const extra = herda ? ' arq-ferramentas-todas' : '';
  return '<div class="import-desc arq-ferramentas' + extra + '">\u{1F6E0} '
       + escapeHtml(texto) + '</div>';
}

function _arqCardGlobal(kind, item) {
  const isProg = item.origem === 'programa';
  const card = document.createElement('div');
  card.className = 'import-card';
  card.innerHTML = `
    <div class="import-row">
      <div class="import-left">
        <span class="import-caret">▸</span>
        <span class="import-icon">${kind.icon}</span>
        <div class="import-body">
          <div class="import-name">${escapeHtml(item.rotulo || item.name)}</div>
          ${item.description ? `<div class="import-desc">${escapeHtml(item.description)}</div>` : ''}
          ${arqFerramentasDoAgente(item)}
          ${kind.key === 'hooks' ? arqHookLinha(item) : ''}
        </div>
      </div>
      <div class="import-actions">
        <span class="badge-file-count">${t(item.file_count === 1 ? 'comum.1_arquivo' : 'comum.n_arquivos', [item.file_count])}</span>
        ${_arqEhFixoDoPrograma(kind, item) ? `
          <button type="button" class="arq-mini-btn arq-fixo-btn" disabled title="${t('arquivos.global.item_do_programa_nao_e')}">${t('arquivos.global.do_programa')}</button>
        ` : `
          ${kind.origem ? `<button type="button" class="arq-mini-btn arq-origem-btn" title="${t('arquivos.global.alternar_favoritos_gerais')}">${isProg ? t('arquivos.global.favorito') : t('arquivos.global.geral')}</button>` : ''}
          <button type="button" class="arq-mini-btn arq-del-btn" title="${t('arquivos.global.remover_da_biblioteca')}">${t('arquivos.global.remover')}</button>
        `}
      </div>
    </div>
    <div class="import-expand hidden"></div>`;
  card.querySelector('.import-left').addEventListener('click', () => arqToggleExpand(card, kind, item, false));
  const delBtn = card.querySelector('.arq-del-btn');
  if (delBtn) delBtn.addEventListener('click', () => arqDelete(kind.key, item.name, kind.label));
  const origemBtn = card.querySelector('.arq-origem-btn');
  if (origemBtn) origemBtn.addEventListener('click', () => arqToggleOrigem(kind.key, item.name, item.origem));
  return card;
}
