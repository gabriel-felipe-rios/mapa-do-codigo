// ═══════════════════════════ ABA: CONFIGURAÇÕES — CATEGORIAS ══
// Registro das categorias do trilho da esquerda.
//
// Antes, cada área de configuração se pendurava direto no fim da página
// (`#ptab-configs .screen-body`), separada da anterior por um <hr>. Quem
// abria a aba via uma página só, e o que não coubesse na primeira tela
// simplesmente não existia até alguém rolar.
//
// Agora cada área se registra como uma categoria e recebe três lugares:
//   1. um botão no trilho,
//   2. uma seção no painel rolável (só a da categoria aberta fica visível),
//   3. um grupo de botões na barra de ações do rodapé.
//
// O contrato é o mesmo dos `*-template.js`: quem registra continua sendo o
// próprio módulo da área, então acrescentar uma configuração nova não exige
// editar este arquivo — basta chamar `registrarCategoriaConfig`.
//
// Este arquivo precisa ser carregado ANTES de `config-template.js` e dos
// demais templates de configuração (ver ordem dos <script> no index.html).

// Categoria aberta quando a aba é montada: a primeira registrada.
let _categoriaConfigAberta = null;

/**
 * Registra uma categoria da aba Configurações.
 *
 * @param {string} chave     Identificador sem acento, usado nos ids/data-*.
 * @param {string} rotulo    Nome mostrado no trilho e no cabeçalho da seção.
 * @param {string} icone     Um caractere, à esquerda do rótulo no trilho.
 * @param {string} resumo    Linha curta ao lado do título da seção.
 * @param {string} conteudo  HTML dos cartões da seção.
 * @param {string} acoes     HTML dos botões que vão para a barra do rodapé.
 * @param {boolean} padrao   Injeta o "Restaurar padrão" antes dos `acoes`.
 * @param {string} lado      Aceito e ignorado (sobrou do tempo das extensões).
  */
function registrarCategoriaConfig({ chave, rotulo, icone, resumo = '', conteudo,
                                   acoes = '', padrao = true, lado = 'programa',
                                   deExtensao = false }) {
  const trilho  = document.getElementById('config-trilho');
  const rolagem = document.getElementById('config-rolagem');
  const barra   = document.getElementById('config-barra-acoes');
  // ⚠️ FALHA SILENCIOSA VIRA RASTRO. Sair daqui sem dizer nada é o que faz uma
  // categoria simplesmente não existir na tela — nem no trilho, nem em "Ordem
  // das abas" — sem erro nenhum para procurar. A causa é sempre a mesma: a tag
  // <script> desta categoria veio ANTES de `config-template.js`, que é quem
  // cria a casca.
  if (!trilho || !rolagem || !barra) {
    console.error('[config] a categoria "%s" não foi registrada: a casca de '
                  + 'Configurações ainda não existe. Mova o <script> dela para '
                  + 'DEPOIS de config-template.js no index.html.', chave);
    return;
  }

  // `data-taborder-rotulo`: o `textContent` do botão inclui o ícone, e a
  // pílula de "Ordem das abas" sairia como "◆Modelo e contexto".
  trilho.insertAdjacentHTML('beforeend', `
    <button class="config-trilho-btn" data-categoria="${chave}"
            data-taborder-rotulo="${rotulo}">
      <span class="config-trilho-icone">${icone}</span>${rotulo}
    </button>`);

  // O `id` existe para "Ordem das abas" poder MOVER a seção junto do botão.
  // Sem ele `_applyGroupOrderToDom` reordenava os botões e saía calado ao não
  // achar o painel — os dois ficavam em ordens diferentes.
  rolagem.insertAdjacentHTML('beforeend', `
    <section class="config-secao hidden" id="config-secao-${chave}" data-categoria="${chave}">
      <div class="config-secao-cabecalho">
        <h2>${rotulo}</h2>
        ${resumo ? `<span>${resumo}</span>` : ''}
      </div>
      ${conteudo}
    </section>`);

  // O "Restaurar padrão" é INJETADO, e não copiado em cada categoria. Ele
  // existia em três das oito, com três implementações diferentes; assim as
  // nove ficam iguais por construção, e a próxima categoria nasce com ele.
  // Reset primeiro, Salvar depois — o `.config-acoes` alinha à direita.
  const botaoPadrao = padrao
    ? `<button class="btn btn-muted" id="btn-reset-${chave}">${t('botao.restaurar')}</button>`
    : '';
  if (botaoPadrao || acoes) {
    barra.insertAdjacentHTML('beforeend',
      `<div class="config-acoes hidden" data-categoria="${chave}">${botaoPadrao}${acoes}</div>`);
  }

  if (!_categoriaConfigAberta) _categoriaConfigAberta = chave;
}

/** Mostra uma categoria e esconde as outras — trilho, seção e barra juntos. */
function abrirCategoriaConfig(chave) {
  document.querySelectorAll('#config-trilho .config-trilho-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.categoria === chave);
  });
  document.querySelectorAll('#config-rolagem .config-secao').forEach(secao => {
    secao.classList.toggle('hidden', secao.dataset.categoria !== chave);
  });
  document.querySelectorAll('#config-barra-acoes .config-acoes').forEach(grupo => {
    grupo.classList.toggle('hidden', grupo.dataset.categoria !== chave);
  });
  const rolagem = document.getElementById('config-rolagem');
  if (rolagem) rolagem.scrollTop = 0;
  _categoriaConfigAberta = chave;
}

// Um clique, um caminho. As três categorias com estado próprio continuam
// tendo o método delas no backend — não dá para "restaurar" uma lista de
// extensões escrevendo números —, mas o BOTÃO é o mesmo, e a tela repinta
// sempre com o que foi de fato gravado, nunca com o que deveria ter sido.
const _CONFIG_RESTAURADORES = {
  // Arquivos que o programa lê: as TRÊS vistas que gravam voltam à fábrica (o
  // botão é da categoria — decisão do usuário em 23/09/2026). "Aparência: onde
  // procurar" não tem mais entrada: virou duas partes das Exceções.
  extensoes: async () => {
    const r = await window.pywebview.api.reset_arquivos_lidos();
    if (r && r.success && typeof _extAdotarConfig === 'function') _extAdotarConfig(r);
    return r;
  },
  ordem: async () => {
    const r = await window.pywebview.api.save_tab_order({});
    if (r && r.success && typeof aplicarOrdemDeFabrica === 'function') aplicarOrdemDeFabrica();
    return r;
  },
  // Idioma: volta para o português e recarrega — a tela inteira troca de
  // língua, não só a categoria (ver config-idioma.js).
  idioma: async () => {
    const r = await window.pywebview.api.set_idioma('pt-BR');
    if (r && r.success) setTimeout(() => location.reload(), 300);
    return r;
  },
};

// Quem repinta cada categoria depois de restaurar. Uma TABELA, e não um `if`
// por categoria — a lista cresce, e a categoria esquecida no `if` fica com a
// tela mostrando o número velho enquanto o disco já tem o novo.
//
// Fora daqui de propósito: `extensoes` repinta dentro do próprio
// restaurador (é lá que a lista devolvida chega); `modelo`, `tempos`, `rotinas`
// e `confirmacoes` vivem em `limites.js` e passam pelo `initLimitesConfig`, que
// roda para todas; `ordem` repinta dentro do próprio restaurador (`aplicarOrdemDeFabrica`).
const _CONFIG_REPINTORES = {
  mcp:          () => initMcpConfig(),
  // ⚠️ `mcp` e `mcps` são categorias diferentes: limites dos dois do
  // programa × destino da pasta dos de terceiro. O 's' não é erro de digitação.
  mcps:         () => initConfigMcps(),
  tema:         () => initConfigTema(),
  render:       () => initConfigRender(),
  preparar:     () => initConfigPreparar(),
  arquivos:     () => initConfigArquivos(),
  // `biblioteca` é Configurações › Arquivos; `arquivos` é Assistentes externos.
  biblioteca:   () => initConfigBiblioteca(),
  notificacoes: () => initConfigNotificacoes(),
  'acesso-rapido': () => initConfigAcessoRapido(),
  teclado:      () => initConfigTeclado(),
  achados:      () => initConfigAchados(),
  icones:       async () => { await initConfigIcones(); await _icRecarregarMapa(); },
};

/** O nome da categoria como o trilho o mostra, para a frase da confirmação. */
function _configRotuloDaCategoria(chave) {
  const btn = document.querySelector(
    `#config-trilho .config-trilho-btn[data-categoria="${chave}"]`);
  // `data-taborder-rotulo` existe justamente porque o `textContent` do botão
  // inclui o ícone — "◆Modelo e contexto".
  return (btn && btn.dataset.taborderRotulo) || t('config.categorias.esta_categoria');
}

/**
 * Repinta um pedaço da tela sem deixar a falha dele derrubar o resto.
 *
 * ⚠️ Cada passo é ISOLADO, e isso é a correção de um defeito real: os passos
 * eram chamadas em sequência no mesmo `async`, então uma exceção no
 * `initLimitesConfig` — que roda para TODAS as categorias — pulava em silêncio
 * a repintura da categoria E o toast do fim. O disco já tinha o valor novo, a
 * tela continuava com o velho, e não sobrava nem mensagem de erro: o usuário
 * concluía que o botão não tinha feito nada, e só via a mudança ao reabrir o
 * programa.
 */
async function _configRepintar(qual, fn) {
  if (!fn) return;
  try {
    await fn();
  } catch (e) {
    console.error(`[config] falha ao repintar "${qual}" depois de restaurar:`, e);
  }
}

async function _configRestaurarPadrao(chave) {
  // ⚠️ A CONFIRMAÇÃO NÃO É OPCIONAL, e não passa pelo "Perguntar antes de
  // remover" da categoria Confirmações: aquele campo governa o que apaga
  // conteúdo do usuário (chat, tarefa, relatório). Este botão apaga OUTRA
  // coisa — números afinados à mão —, e apaga do mesmo jeito: `restaurar_padroes`
  // grava no disco na hora, sem passar pelo "Salvar" que está do lado dele e
  // sem desfazer. Um clique sem pergunta já custou vinte valores calibrados.
  abrirModalPadrao({
    title: t('botao.restaurar'),
    bodyHtml:
      `<p>${t('config.categorias.isto_devolve_ao_estado_de', [_configRotuloDaCategoria(chave)])}</p>
       <p>${t('config.categorias.a_gravacao_e_imediata_nao')}</p>`,
    confirmLabel: t('botao.restaurar'),
    onConfirm: async (_overlay, showErr) => {
      const erro = await _configAplicarPadrao(chave);
      if (erro) { showErr((t('config.categorias.nao_deu_para_restaurar') + ' ') + erro); return false; }
    },
  });
}

/** Restaura de fato e repinta. Devolve a mensagem de erro, ou nada se deu certo. */
async function _configAplicarPadrao(chave) {
  const proprio = _CONFIG_RESTAURADORES[chave];
  const r = proprio
    ? await proprio()
    : await window.pywebview.api.restaurar_padroes(chave);
  if (!r || !r.success) return (r && r.error) || t('comum.erro_desconhecido_min');

  // Repinta a partir do que voltou — nunca do que "deveria" ter sido gravado.
  if (r.settings) appSettings = Object.assign({}, appSettings, r.settings);
  await _configRepintar('limites',
                        typeof initLimitesConfig === 'function' ? initLimitesConfig : null);
  await _configRepintar(chave, _CONFIG_REPINTORES[chave]);
  showToast(t('config.categorias.padrao_restaurado'));
}

/** Liga os botões do trilho e abre a categoria corrente. */
function initConfigCategorias() {
  const trilho = document.getElementById('config-trilho');
  if (!trilho) return;

  // Delegado na barra, e não botão a botão: as categorias se registram em
  // momentos diferentes, e um listener por botão perderia as que chegam
  // depois — a mesma razão do clique do trilho, logo abaixo.
  const barra = document.getElementById('config-barra-acoes');
  if (barra && !barra._wiredReset) {
    barra._wiredReset = true;
    barra.addEventListener('click', e => {
      const btn = e.target.closest('[id^="btn-reset-"]');
      if (btn) _configRestaurarPadrao(btn.id.replace('btn-reset-', ''));
    });
  }

  if (!trilho._wired) {
    trilho._wired = true;
    trilho.addEventListener('click', e => {
      const btn = e.target.closest('.config-trilho-btn');
      if (btn) abrirCategoriaConfig(btn.dataset.categoria);
    });
  }

  if (_categoriaConfigAberta) abrirCategoriaConfig(_categoriaConfigAberta);
}
