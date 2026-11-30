// ══════════════════════════════════════════════════════ ABA: ARQUIVOS ══
//
// ── Este arquivo era 588 linhas, e virou dois ─────────────────────────────
//
// Pelo teto de 500 da AMF:
//
//   arquivos.js         a biblioteca DENTRO de um projeto (ligar/desligar)
//   arquivos-global.js  a mesma biblioteca na tela Projetos (sem ligar)
//
// São scripts clássicos, não módulos: as funções e os `const` do topo continuam
// globais, e o `index.html` carrega os dois na ordem acima.
//
// ⚠️ OS DOIS CARDS SÃO DOIS DE PROPÓSITO. O do projeto liga e desliga; o global
// não tem onde ligar. Unificá-los faria o card global crescer um botão que não
// tem destino.

// `origem`: a categoria tem o par Do programa / Geral — é o que faz aparecer o
// botão de alternar no cartão e o que o Preparar lê para saber o que copiar.
// `split`: a lista se parte em duas sub-listas. Os dois andavam juntos até
// "Regras e instruções" ganhar origem (D16) sem ganhar a partição: ela já se
// divide por TIPO (regra/instrução), e duas barras na mesma lista brigariam.
const ARQ_KINDS = [
  { key: 'skills',         listId: 'arq-skills-list',         icon: '📄', label: t('arquivos.rotulo.skill'),         emptyPath: 'User data/Skills/',         origem: true, split: true },
  { key: 'comandos',       listId: 'arq-comandos-list',       icon: '⌨️', label: t('arquivos.rotulo.comando'),       emptyPath: 'User data/Comandos/',       origem: true, split: true },
  { key: 'mcps',           listId: 'arq-mcps-list',           icon: '🔌', label: 'MCP',           emptyPath: 'User data/MCPs/',           origem: true, split: true },
  { key: 'instrucoes-base',   listId: 'arq-instrucoes-base-list',   icon: '📘', label: t('arquivos.instrucao_base'),    emptyPath: 'User data/Instruções base/', origem: true, split: true },
  { key: 'agentes',           listId: 'arq-agentes-list',           icon: '🤖', label: t('arquivos.rotulo.agente'),            emptyPath: 'User data/Agentes/', origem: true, split: true },
  { key: 'hooks',             listId: 'arq-hooks-list',             icon: '⚡', label: t('arquivos.rotulo.hook'),              emptyPath: 'User data/Hooks/', origem: true, split: true },
];

// O MCP que o programa traz pronto — só a categoria `mcps` tem itens
// aqui. Não são favoritáveis, deletáveis nem configuráveis pela estrela: é
// fato do item, não escolha do usuário (ver `Saída dos comandos/Discussões/
// Nome do programa e os dois servidores MCP/Briefing.md`, D7/D13).
// O nome da PASTA do item (não traduzido: é o que está no disco). «Outros
// projetos» é do programa desde 2026-11-30 — o código mora em
// `Program/Code/server/outros_projetos/`.
const ARQ_MCPS_DO_PROGRAMA = ['mapa do código', 'outros projetos'];
function _arqEhMcpDoPrograma(kind, item) {
  return kind.key === 'mcps' && ARQ_MCPS_DO_PROGRAMA.includes((item.name || '').toLowerCase());
}

// Item FIXO do programa, em qualquer categoria que os tenha: o servidor MCP «Mapa do código» e a instrução base
// «Mapa do código» (aditiva: ligar anexa um bloco ao fim do CLAUDE.md, desligar retira só o bloco). Em Instruções base
// quem diz é a marca `origem: 'programa'` do metadado; nos MCPs, o nome.
function _arqEhFixoDoPrograma(kind, item) {
  return _arqEhMcpDoPrograma(kind, item) || (kind.key === 'instrucoes-base' && !!item.do_programa);
}

async function initArquivosTab() {
  const ws = await window.pywebview.api.load_workspace(currentProject);
  const activated = ws.success ? (ws.config.activated || {}) : {};

  // O preset é lido ANTES das listas porque cada categoria mostra o destino
  // dele no cabeçalho: o usuário precisa ver para onde o item vai antes de
  // clicar em ligar, e não depois, no toast.
  const cfg = await window.pywebview.api.load_assistentes_config(currentProject);
  _arqPreset = (cfg && cfg.success) ? cfg : null;
  _arqPintarBarraDePreset();

  // Projeto importado com skill/comando já copiado na mão, sem nunca ter
  // passado pelo "ligar" do programa: sem isto, `activated` vem vazio e o
  // card mostra Inativo com o arquivo presente no disco («tá tudo inativo
  // sendo que tá ligado»). Confere o disco do mesmo jeito que a prévia do
  // Preparar projeto (`_preparar_item_ja_esta`).
  const noDisco = await window.pywebview.api.listar_ativos_no_disco(currentProject);
  const ativosNoDisco = (noDisco && noDisco.success) ? (noDisco.ativos || {}) : {};

  for (const kind of ARQ_KINDS) {
    const r = await window.pywebview.api.list_arquivos(kind.key);
    const ligados = new Set(activated[kind.key] || []);
    const doDisco = ativosNoDisco[kind.key] || {};
    for (const nome of Object.keys(doDisco)) {
      if (doDisco[nome]) ligados.add(nome);
    }
    renderArquivosCategory(kind, r.success ? r.items : [], [...ligados]);
  }
  await _arqPintarOrfaos();
}

// Entradas "ligado" cujo item sumiu da biblioteca (apagado ou renomeado). A
// lista não as mostra — só existe "Ativo" em item que existe — então sem esta
// linha o registro velho fica invisível até uma pasta com o mesmo caminho
// renascer e acordar como "ligada". O botão limpa SÓ o que a linha lista, e só
// no clique: limpar sozinho apagaria o "ligado" de uma pasta renomeada por
// engano antes de o usuário desfazer o rename.
async function _arqPintarOrfaos() {
  const r = await window.pywebview.api.listar_ativados_orfaos(currentProject);
  if (!r || !r.success) return;
  for (const kind of ARQ_KINDS) {
    const container = document.getElementById(kind.listId);
    if (!container) continue;
    container.querySelectorAll('.arq-orfaos').forEach(el => el.remove());
    const sobra = (r.orfaos || {})[kind.key] || [];
    if (!sobra.length) continue;
    const linha = document.createElement('div');
    linha.className = 'arq-orfaos';
    linha.innerHTML = `${t('arquivos.ligado_sem_item_na_biblioteca', [sobra.length, tPlural(sobra.length)])}`
      + `<button type="button" class="arq-mini-btn arq-orfaos-btn" title="${escapeHtml(sobra.join('\n'))}">${t('arquivos.limpar_min')}</button>`;
    linha.querySelector('.arq-orfaos-btn').addEventListener('click', async () => {
      const l = await window.pywebview.api.limpar_ativados_orfaos(currentProject, kind.key);
      if (!l || !l.success) { showToast((l && l.error) || t('arquivos.erro_ao_limpar'), true); return; }
      linha.remove();
      showToast(`${t('arquivos.registro_sem_item_removido', [l.removidos.length, tPlural(l.removidos.length), tPlural(l.removidos.length)])}`);
    });
    // Abaixo da frase de destino, quando ela existe; senão no topo.
    const destino = container.querySelector('.arq-destino');
    if (destino) destino.after(linha); else container.insertBefore(linha, container.firstChild);
  }
}

// A configuração de presets da aba Arquivos, como o backend a devolveu. Fica em
// módulo porque as sete categorias a consultam ao pintar o destino, e pedi-la
// sete vezes seria sete idas ao disco para a mesma resposta.
let _arqPreset = null;

// O que "ligar" faz nas categorias que NÃO passam pelo preset. Elas têm destino
// próprio e deliberado, e antes ficavam sem frase nenhuma — o que fazia parecer
// que o programa não sabia para onde mandá-las. A frase começa igual em todas
// ("Ligar ...") para as sete sub-abas se lerem do mesmo jeito.
const ARQ_DESTINO_FIXO = {
};

/** A frase de destino desta categoria, em HTML — `null` só se nem o preset nem
 *  a tabela fixa souberem dizer nada. */
function _arqFraseDeDestino(kind) {
  if (ARQ_DESTINO_FIXO[kind]) return ARQ_DESTINO_FIXO[kind];
  if (!_arqPreset) return null;
  const cat = (_arqPreset.categorias || []).find(c => c.kind === kind);
  if (!cat) return null;
  const preset = (_arqPreset.presets || []).find(p => p.nome === _arqPreset.escolhido);
  if (!preset) return null;
  const conf = (preset.categorias || {})[kind] || {};
  const destino = (conf.destino || '').trim();

  // Hooks: o destino é o arquivo de configuração do assistente (`arquivos_hooks.py`).
  if (kind === 'hooks') return arqHookFraseDeDestino(preset, destino);
  if (cat.so_destino) {
    return destino
      ? `${t('arquivos.ligar_registra_o_servidor_em', [escapeHtml(destino)])}`
      : `${t('arquivos.o_preset_nao_registra_mcp', [escapeHtml(preset.nome)])}`;
  }
  // `raiz_quando_vazio`: em Instruções base o campo vazio quer dizer A RAIZ, e
  // não "não copia" — por isso a frase não pode ser a mesma das outras.
  if (!destino) {
    return cat.raiz_quando_vazio
      ? t('arquivos.ligar_copia_para_a_raiz')
      : `${t('arquivos.o_preset_nao_copia_esta', [escapeHtml(preset.nome)])}`;
  }
  return `${t('arquivos.ligar_copia_para', [escapeHtml(destino), conf.formato === 'pasta' ? t('arquivos.uma_pasta_por_item') : t('arquivos.arquivos_soltos')])}`;
}

// A barra com o preset em uso. Um <select>, e não só um rótulo: o projeto pode
// usar um assistente diferente do padrão do programa, e trocar aqui é onde a
// pergunta nasce — na hora de ligar o item, não em Configurações.
// ⚠️ A BARRA MORA EM PROJETO › PREPARAR PROJETO, e não mais no topo da aba
// Arquivos. Motivo, nas palavras do usuário: *"tem várias configurações pra mesma
// coisa"* — havia um seletor de preset no Preparar e outro aqui, os dois por
// projeto, os dois feitos uma vez só. Juntar os dois num lugar é o que faz esse
// gesto ser único.
//
// ⚠️ MAS `_arqPreset` CONTINUA SENDO CARREGADO NA ABA ARQUIVOS. Ele não
// alimenta só esta barra: alimenta `_arqFraseDeDestino`, que escreve "Ligar
// copia para …" no topo das SETE categorias. Mover a leitura junto com a barra
// apagaria as sete frases — é a coisa mais fácil de errar nesta mudança.
function _arqPintarBarraDePreset() {
  // O destino é o painel do Preparar. Enquanto ele não existir (a aba Arquivos
  // pode pintar primeiro — `enterProject` dispara as duas sem `await`), esta
  // função sai quieta: `initPrepararTab` pinta de novo quando chegar a vez dela.
  const casa = document.getElementById('prep-preset-arquivos');
  if (!casa || !_arqPreset) return;
  let barra = casa.querySelector('.arq-preset-barra');
  if (!barra) {
    barra = document.createElement('div');
    barra.className = 'arq-preset-barra';
    casa.appendChild(barra);
  }
  const presets = _arqPreset.presets || [];
  barra.innerHTML = `
    <span class="arq-preset-rotulo">${t('comum.assistente_externo')}</span>
    <select class="arq-preset-select">
      ${presets.map(p => `<option value="${escapeHtml(p.nome)}"${
        p.nome === _arqPreset.escolhido ? ' selected' : ''}>${escapeHtml(p.nome)}</option>`).join('')}
    </select>
    <span class="arq-preset-dica">${t('arquivos.e_ele_que_diz_para')}</span>`;
  // ⚠️ O `<select>` é declarado em `preparar-template.js` (#prep-preset-arquivos)
  // e preenchido AQUI — módulos diferentes, sem uma referência ligando os dois.
  // Renomear o id de lá deixa esta barra sem casa, e sem erro nenhum.
  // ⚠️ TROCAR AQUI REPINTA A ABA ARQUIVOS, e esse acoplamento entre duas abas
  // nasceu quando a barra mudou de casa. É necessário: as sete frases de destino
  // de lá dependem do preset escolhido aqui, e deixá-las velhas faria a tela
  // prometer um destino que o próximo "ligar" não cumpriria.
  barra.querySelector('.arq-preset-select').addEventListener('change', async (ev) => {
    await window.pywebview.api.escolher_assistente_do_projeto(currentProject, ev.target.value);
    initArquivosTab();
    if (typeof prepPintarDestinos === 'function') prepPintarDestinos();
  });
}

function renderArquivosCategory(kind, items, activatedList) {
  const container = document.getElementById(kind.listId);
  if (!container) return;
  _arqRenderList(container, kind, items, (item) => _arqCardProjeto(kind, item, activatedList));

  const frase = _arqFraseDeDestino(kind.key);
  if (!frase) return;
  const linha = document.createElement('div');
  linha.className = 'arq-destino';
  // ⚠️ DIZER ONDE SE MUDA, e não só qual é. O seletor de preset saiu daqui para
  // Projeto › Preparar projeto; sem esta pista, o usuário lê "Ligar copia para
  // `.claude/agents/`" e não tem onde trocar — uma frase que informa e não deixa
  // agir é pior que nenhuma.
  linha.innerHTML = frase
    + (' ' + '<span class="arq-destino-onde">' + t('arquivos.projeto_preparar_projeto_assistente') + '</span>');
  container.insertBefore(linha, container.firstChild);
}

// Card por-projeto (com toggle de ativação).
function _arqCardProjeto(kind, item, activatedList) {
  const isOn = activatedList.includes(item.name);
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
          ${kind.key === 'hooks' ? arqHookLinha(item) : ''}
        </div>
      </div>
      <div class="import-actions">
        ${_arqEhFixoDoPrograma(kind, item) ? `<button type="button" class="arq-mini-btn arq-fixo-btn" disabled title="${t('arquivos.item_do_programa_nao_e')}">${t('arquivos.do_programa')}</button>` : ''}
        <label class="toggle-pill">
          <div class="toggle-track${isOn ? ' on' : ''}">
            <div class="toggle-knob"></div>
          </div>
          <span class="toggle-label${isOn ? ' on' : ''}">${isOn ? t('arquivos.ativo') : t('arquivos.inativo')}</span>
        </label>
      </div>
    </div>
    <div class="import-expand hidden"></div>`;

  card.querySelector('.import-left').addEventListener('click', () => arqToggleExpand(card, kind, item, true));

  const track = card.querySelector('.toggle-track');
  const label = card.querySelector('.toggle-label');
  // Hook que o assistente deste projeto não sabe receber: o ligar fica
  // desligado, com o porquê na dica (o backend recusa do mesmo jeito).
  const impede = kind.key === 'hooks' && !isOn ? arqHookImpedimento(item) : '';
  if (impede) {
    const pilula = card.querySelector('.toggle-pill');
    pilula.classList.add('arq-hook-impedido');
    pilula.title = impede;
  }
  card.querySelector('.toggle-pill').addEventListener('click', async () => {
    if (impede) { showToast(impede, true); return; }
    const nowOn = track.classList.contains('on');
    if (!nowOn) {
      const r = await window.pywebview.api.activate_item(currentProject, kind.key, item.name);
      if (!r.success) { showToast(r.error || t('arquivos.erro_ao_ativar'), true); return; }
      track.classList.add('on');
      label.classList.add('on');
      label.textContent = t('arquivos.ativo');
      showToast(r.message || `"${item.rotulo || item.name}" ativado.`);
    } else {
      const apagar = () => {
        track.classList.remove('on');
        label.classList.remove('on');
        label.textContent = t('arquivos.inativo');
        showToast(`"${item.rotulo || item.name}" desativado.`);
      };
      const r = await window.pywebview.api.deactivate_item(currentProject, kind.key, item.name);
      // ⚠️ `precisa_confirmar` só chega de UMA categoria: os MCPs de terceiro,
      // que são os únicos cujo desligar APAGA a cópia dentro do projeto. As
      // outras seis nunca devolvem esse campo, então o caminho delas continua
      // exatamente como era — o `r` nem chega a ser lido.
      //
      // ⚠️ E a pergunta só aparece quando a cópia FOI EDITADA. Perguntar sempre
      // viraria ruído que o usuário aprende a confirmar sem ler, e aí o aviso
      // deixaria de proteger o único caso em que ele importa.
      if (r && r.precisa_confirmar) {
        abrirModalPadrao({
          title: t('arquivos.esta_copia_foi_editada'),
          bodyHtml:
            `<p>${t('arquivos.a_pasta_dentro_do_projeto', [escapeHtml(r.pasta || '')])}</p>
             <p>${t('arquivos.desligar_um_mcp_apaga_essa')}</p>`,
          confirmLabel: t('arquivos.desligar_e_apagar'),
          onConfirm: async (_overlay, showErr) => {
            const rr = await window.pywebview.api.deactivate_item(
              currentProject, kind.key, item.name, true);
            if (!rr || !rr.success) { showErr((rr && rr.error) || t('arquivos.erro_ao_desligar')); return false; }
            apagar();
          },
        });
        return;
      }
      if (r && r.success === false) { showToast(r.error || t('arquivos.erro_ao_desligar'), true); return; }
      apagar();
    }
  });
  return card;
}

// ══════════════════════════════════════════════ Grupos (pastas da biblioteca) ══
//
// Um item da biblioteca é identificado pelo CAMINHO relativo à categoria
// ("Arquitetura modular/Arquitetura modular - Desktop"), não pelo nome: dois
// itens de mesmo nome em grupos diferentes são itens diferentes. `item.name` é
// o caminho — é ele que vai para o backend —, `item.rotulo` é a última parte,
// que o cartão mostra, e `item.grupo` é o resto.
//
// A árvore é montada AQUI, a partir da lista achatada, e não pedida pronta ao
// backend: `trilho-de-pastas.js` já sabe desenhar e filtrar qualquer árvore
// `{ nome, caminho, pastas, itens }`. Um segundo formato de resposta só para esta tela seria uma
// segunda coisa para manter em pé.
function _arqArvoreDeGrupos(items) {
  const raiz = { nome: '', caminho: '', pastas: [], itens: [] };
  for (const item of items) {
    let no = raiz;
    const partes = (item.grupo || '') ? item.grupo.split('/') : [];
    let caminho = '';
    for (const parte of partes) {
      caminho = caminho ? `${caminho}/${parte}` : parte;
      let filho = no.pastas.find(p => p.caminho === caminho);
      if (!filho) {
        filho = { nome: parte, caminho, pastas: [], itens: [] };
        no.pastas.push(filho);
      }
      no = filho;
    }
    no.itens.push(item);
  }
  return raiz;
}

// Envolve a lista de uma categoria num trilho de pastas + painel. O trilho é
// montado SEMPRE — mesmo sem grupo nenhum, e mesmo com a categoria vazia.
//
// Chegou a ser condicional ("só quando tem pasta"), e estava errado: as sete
// categorias ficavam com desenhos diferentes conforme o que havia dentro delas,
// e a que ainda não tinha pasta parecia não ter o recurso. Sempre montado, o
// lugar de cada coisa é o mesmo em toda sub-aba, e criar a primeira pasta não
// reorganiza a tela debaixo de quem está olhando.
// ⚠️ `cabecalho` É UM ELEMENTO JÁ EXISTENTE, e não um HTML a montar. Ele é
// reinserido no topo do painel a cada pintura — e `insertBefore` de um nó que
// já está no documento o MOVE em vez de clonar, então os ouvintes dele
// sobrevivem. É isso que permite a barra de visões de Agentes viver ao lado dos
// cartões (como a "Do programa / Gerais" de Comandos) sem ser recriada, sem
// perder o clique e sem esquecer qual visão estava aberta.
//
// ⚠️ QUEM RECEBE O PAINEL NÃO PODE ZERÁ-LO. `pintar` já o esvazia; um segundo
// `innerHTML = ''` dentro de `desenhar` levaria o cabeçalho junto.
function _arqSemAcento(txt) {
  return (txt || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// ⚠️ A BUSCA FICA FORA DO PAINEL: o painel é esvaziado a cada pintura, e um
// campo lá dentro perderia o foco a cada tecla. Buscando, o filtro ignora a
// pasta escolhida no trilho e procura em todas (Trilho de pastas › «Nunca
// redesenha por causa de busca»): quem procura não sabe onde a coisa está.
// Reusa `.bsa-*` (Barra de busca de árvore), o componente único de busca.
function _arqComTrilho(container, items, desenhar, cabecalho) {
  const arvore = _arqArvoreDeGrupos(items);
  const barra = document.createElement('div');
  barra.className = 'bsa-barra arq-busca';
  barra.innerHTML = `<div class="bsa-linha"><input type="search" class="bsa-input"
      placeholder="${escapeHtml(t('arquivos.buscar_por_nome'))}"></div>`;
  container.appendChild(barra);
  const campo = barra.querySelector('input');
  const layout = document.createElement('div');
  layout.className = 'arq-com-trilho';
  const trilho = document.createElement('div');
  trilho.className = 'trilho-pastas';
  trilho.innerHTML = trilhoPastasHtml(arvore);
  const painel = document.createElement('div');
  painel.className = 'arq-trilho-painel';
  layout.append(trilho, painel);
  container.appendChild(layout);

  let selecao = 'todos';
  const pintar = () => {
    const alvo = _arqSemAcento(campo.value).trim();
    trilhoPastasMarcarAtiva(trilho, alvo ? 'todos' : selecao);
    painel.innerHTML = '';
    if (cabecalho) painel.appendChild(cabecalho);
    const visiveis = alvo
      ? items.filter(i => _arqSemAcento((i.rotulo || i.name) + ' ' + (i.grupo || '')).includes(alvo))
      : trilhoPastasItensVisiveis(arvore, 'itens', selecao);
    desenhar(painel, visiveis, !!alvo);
  };
  campo.addEventListener('input', pintar);
  trilho.addEventListener('click', (ev) => {
    const nova = trilhoPastasSelecaoDoClique(ev.target, trilho);
    if (!nova) return;
    selecao = nova;
    pintar();
  });
  pintar();
}

// Renderiza a lista de uma categoria. Se `kind.split`, separa em sub-abas
// internas "Do programa / Gerais" por `item.origem`; senão, lista única.
function _arqRenderList(container, kind, items, buildCard, cabecalho) {
  container.innerHTML = '';

  _arqComTrilho(container, items, (alvo, visiveis, buscando) =>
    _arqRenderSemTrilho(alvo, kind, visiveis, buildCard, items.length === 0, buscando), cabecalho);
}

// `categoriaVazia` separa "esta pasta não tem nada" de "esta categoria inteira
// está vazia" — só a segunda merece a dica de onde criar a primeira pasta.
//
// ⚠️ As pílulas ("Favoritos / Gerais") são montadas MESMO
// com zero item, e isso é pedido: uma sub-aba vazia que não mostra a divisão
// parece uma sub-aba que não TEM divisão, e a tela muda de forma no dia em que
// o primeiro item chega. Com elas sempre de pé, o "0" já conta a história.
function _arqRenderSemTrilho(container, kind, items, buildCard, categoriaVazia, buscando) {
  // ⚠️ A dica é acrescentada NO FIM, depois das pílulas — nunca antes. Acima
  // delas ela empurrava a divisão "Do programa / Gerais" para baixo e a linha
  // de sub-abas trocava de lugar conforme a categoria tivesse conteúdo ou não.
  // Só sem sub-abas: com elas, o aviso vazio de cada sub-aba já basta.
  const dica = categoriaVazia && !kind.split ? document.createElement('div') : null;
  if (dica) {
    dica.className = 'arq-empty';
    dica.innerHTML = `
      ${t('arquivos.nenhuma_pasta_encontrada_em_crie', [escapeHtml(kind.emptyPath), escapeHtml(kind.label)])}`;
  }
  const comDica = () => { if (dica) container.appendChild(dica); };

  if (!kind.split) {
    items.forEach(item => container.appendChild(buildCard(item)));
    comDica();
    return;
  }

  // ⚠️ Só `mcps` tem os dois itens fixos do programa — eles saem de
  // "Favoritos"/"Gerais" (mesmo tendo `origem: 'programa'`, que aqui só
  // decide o accordion de Explicação/Ativar) e viram uma terceira sub-aba
  // própria, "Do programa" (D13 do briefing).
  // Favoritos · Gerais em todas; «Do programa» só em MCPs e Instruções base (Agentes: só Favoritos e Gerais).
  const temFixos = kind.key === 'mcps' || kind.key === 'instrucoes-base';
  const fixos = temFixos ? items.filter(i => _arqEhFixoDoPrograma(kind, i)) : [];
  const resto = temFixos ? items.filter(i => !_arqEhFixoDoPrograma(kind, i)) : items;
  const prog = resto.filter(i => i.origem === 'programa');
  const geral = resto.filter(i => i.origem !== 'programa');

  // [id, rótulo, itens]: a primeira aba é a que abre visível.
  const abas = [['prog', t('arquivos.favoritos'), prog], ['geral', t('arquivos.gerais'), geral]];
  if (temFixos) abas.push(['fixos', t('arquivos.do_programa_2'), fixos]);

  // Buscando, abre a primeira sub-aba que tem resultado — senão um item achado
  // em «Gerais» ficaria escondido atrás de «Favoritos» vazio.
  const ativa = buscando ? Math.max(0, abas.findIndex(([, , lista]) => lista.length)) : 0;
  const bar = document.createElement('div');
  bar.className = 'arq-inner-tabs';
  bar.innerHTML = abas.map(([id, rotulo, lista], i) =>
    `<button type="button" class="arq-inner-tab${i === ativa ? ' active' : ''}" data-seg="${id}">${rotulo} <span class="arq-inner-cnt">${lista.length}</span></button>`).join('');

  const segmentos = abas.map(([id, , lista], i) => _arqSegment(id, lista, buildCard, i !== ativa));

  bar.querySelectorAll('.arq-inner-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      bar.querySelectorAll('.arq-inner-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      segmentos.forEach(s => s.classList.toggle('hidden', s.dataset.seg !== btn.dataset.seg));
    });
  });

  // ⚠️ Sem a dica aqui: cada sub-aba vazia já diz «Nenhum item aqui ainda», e
  // os dois avisos juntos destoavam das outras categorias, que têm um só.
  container.append(bar, ...segmentos);
}

function _arqSegment(seg, items, buildCard, hidden) {
  const div = document.createElement('div');
  div.className = 'arq-inner-seg' + (hidden ? ' hidden' : '');
  div.dataset.seg = seg;
  if (items.length === 0) {
    div.innerHTML = `<div class="arq-inner-empty">${t('arquivos.nenhum_item_aqui_ainda')}</div>`;
  } else {
    items.forEach(item => div.appendChild(buildCard(item)));
  }
  return div;
}
