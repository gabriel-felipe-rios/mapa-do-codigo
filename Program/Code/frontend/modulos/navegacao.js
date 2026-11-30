// ══════════════════════════════════════════════════════ TELA: PROJETO ══
//
// ── Este arquivo era 571 linhas, e virou dois ─────────────────────────────
//
// Pelo teto de 500 da AMF:
//
//   navegacao.js        entrar e sair de um projeto, e ligar a tela
//   navegacao-abas.js   as sub-abas lembradas por projeto
//
// São scripts clássicos, não módulos: as funções e os `let` do topo continuam
// globais, e o `index.html` carrega os dois na ordem acima.
function bindProjectScreen() {
  document.getElementById('btn-back').addEventListener('click', goBackToProjects);

  // Abas principais
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => { c.classList.remove('active'); c.classList.add('hidden'); });
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      target.classList.remove('hidden');
      target.classList.add('active');
      // Lembra qual aba principal ficou ativa NESTE projeto — é o que permite
      // `enterProject` restaurá-la ao voltar pra esta aba de projeto, em vez
      // de sempre cair em "Projeto" (ver `_projAbaAtiva`, mais abaixo).
      if (currentProject) _projAbaAtiva[currentProject] = btn.dataset.tab;
      if (btn.dataset.tab === 'tab-documentacao') initDocumentacao();
      if (btn.dataset.tab === 'tab-agentes') initAgentesTab();
      if (btn.dataset.tab === 'tab-mapas') initMapasTab();
      if (btn.dataset.tab === 'tab-analise' && typeof initCodigoTab === 'function') initCodigoTab();
    });
  });

  // Sub-abas (aba Projeto)
  document.querySelectorAll('.subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.subtab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.subtab-content').forEach(c => { c.classList.remove('active'); c.classList.add('hidden'); });
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.subtab);
      target.classList.remove('hidden');
      target.classList.add('active');
    });
  });

  // Sub-abas internas de Projeto › Preparar projeto
  document.querySelectorAll('.prep-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.prep-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.prep-tab-content').forEach(c => { c.classList.remove('active'); c.classList.add('hidden'); });
      btn.classList.add('active');
      const alvo = document.getElementById(btn.dataset.prep);
      if (!alvo) return;
      alvo.classList.remove('hidden');
      alvo.classList.add('active');
    });
  });

  // Sub-abas internas da aba Análise
  document.querySelectorAll('.analise-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.analise-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.analise-tab-content').forEach(c => { c.classList.remove('active'); c.classList.add('hidden'); });
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.analise);
      target.classList.remove('hidden');
      target.classList.add('active');
      if (btn.dataset.analise === 'analise-relacoes' && typeof initRelacoesTab === 'function') {
        initRelacoesTab();
      }
      if (btn.dataset.analise === 'analise-achados' && typeof initAchadosTab === 'function') initAchadosTab();
      if (btn.dataset.analise === 'analise-codigo' && typeof initCodigoTab === 'function') initCodigoTab();
    });
  });

  // Sub-abas da aba Arquivos
  document.querySelectorAll('.arq-subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.arq-subtab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.arq-subtab-content').forEach(c => { c.classList.remove('active'); c.classList.add('hidden'); });
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.arqsubtab);
      target.classList.remove('hidden');
      target.classList.add('active');
    });
  });

  // Filtros Tree-sitter
  document.querySelectorAll('.ts-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => tsSetFilter(btn.dataset.filter));
  });

  // Botão de copiar trecho de código.
  // ⚠️ Sobrou UM: o de Símbolos (Tree-sitter), no formato antigo — é o que
  // mantém `copyCodeLines` (utils.js) justificada.
  document.getElementById('btn-copy-ts').addEventListener('click', () => copyCodeLines('ts-code-lines', 'btn-copy-ts'));

  // Verificação: o «▶ Analisar» é desenhado por lsp.js (o clique chega por `mdLigar`).
  document.getElementById('documentacao-tecnica-preview-toggle').addEventListener('click', () => {
    const body = document.getElementById('documentacao-tecnica-preview-body');
    const arrow = document.getElementById('documentacao-tecnica-preview-arrow');
    const estaAberto = !body.classList.contains('hidden');
    body.classList.toggle('hidden', estaAberto);
    arrow.textContent = estaAberto ? '▸' : '▾';
  });
  document.getElementById('documentacao-tecnica-show-ignored').addEventListener('change', () => {
    if (_docTecnicaPreviewData) renderDocTecnicaTree(_docTecnicaPreviewData);
  });
  document.getElementById('btn-close-prompt-modal').addEventListener('click', closePromptModal);
  document.getElementById('modal-prompt-view').addEventListener('click', e => {
    if (e.target === e.currentTarget) closePromptModal();
  });

  // Botões workspace
  document.getElementById('btn-browse-root').addEventListener('click', browseAndSetRoot);
  document.getElementById('btn-add-working').addEventListener('click', browseAndAddWorking);
  document.getElementById('btn-browse-main-file').addEventListener('click', browseAndSetMainFile);
  document.getElementById('btn-clear-main-file').addEventListener('click', clearMainFile);

  // Dropdowns de adicionar (Remover e Contexto)
  setupDropdown('btn-add-ignore-toggle', 'add-ignore-menu');
  setupDropdown('btn-add-context-toggle', 'add-context-menu');
  document.getElementById('btn-add-ignore').addEventListener('click', browseAndAddIgnoreFolder);
  document.getElementById('btn-add-ignore-file').addEventListener('click', browseAndAddIgnoreFile);
  document.getElementById('btn-add-context').addEventListener('click', browseAndAddContextFolder);
  document.getElementById('btn-add-context-file').addEventListener('click', browseAndAddContextFile);

  if (typeof atualizarTravaIA === 'function') atualizarTravaIA();

  // Drop zones
  setupDropZone(document.getElementById('section-root'), async (path) => {
    workspaceConfig.root_folder = path;
    await saveWorkspace();
    renderWorkspace();
    showToast(t('navegacao.pasta_raiz_definida'));
  });

  setupDropZone(document.getElementById('section-working'), async (path) => {
    if (!workspaceConfig.working_folders.includes(path)) {
      workspaceConfig.working_folders.push(path);
      await saveWorkspace();
      renderWorkspace();
      showToast(t('navegacao.pasta_de_trabalho_adicionada'));
    }
  });

  setupDropZone(document.getElementById('section-main-file'), async (path) => {
    workspaceConfig.main_file = path;
    await saveWorkspace();
    renderMainFile();
    showToast(t('navegacao.arquivo_principal_definido'));
  });

  // As zonas de soltar de Remover e Contexto sem leitura moram no componente
  // delas (`projeto-caminhos.js`, `_pcamLigar`): arrastar da Estrutura e
  // arrastar do Explorer caem no mesmo painel.
}

async function enterProject(name) {
  // Guarda a navegação do projeto que está SAINDO, antes de `currentProject`
  // trocar. O listener de clique já mantém isto em dia, mas ele só dispara em
  // clique: a primeira troca de aba depois de um `showScreen` programático não
  // teria passado por ele.
  _abasLembrarDoProjeto();
  currentProject = name;
  workspaceConfig = { root_folder: null, working_folders: [], ignore_list: [], context_items: [], main_file: null };

  // Abas de projetos abertos: entrar num projeto que ainda não estava na lista
  // abre uma aba nova; entrar num que já estava só troca qual fica `.active`.
  const jaEstavaAberto = openProjects.includes(name);
  if (!jaEstavaAberto) openProjects.push(name);
  if (typeof renderOpenProjectTabs === 'function') renderOpenProjectTabs();

  // Um projeto sendo aberto PELA PRIMEIRA VEZ cai na primeira de tudo. Para
  // quem já estava aberto, este reset é só o ponto de partida — a navegação
  // salva é reposta logo abaixo, por cima.
  // ⚠️ DAQUI ATÉ O `finally` A MEMÓRIA DE ABAS FICA TRANCADA. Tudo o que
  // acontece no meio é o programa repondo a tela, com o DOM a meio caminho
  // entre o projeto que saiu e o que entrou — e o listener de clique não pode
  // confundir isso com o usuário navegando. Ver `_abasRestaurando`.
  _abasRestaurando = true;
  try {
    _resetSubAbas();
    // Reentrar num projeto JÁ aberto restaura a aba principal em que ele estava
    // (`_projAbaAtiva`, app.js) em vez de sempre cair em "Projeto" — sem isto,
    // simplesmente trocar de aba de projeto (não abrir um novo) resetava a
    // navegação toda vez, o que incomoda muito mais agora que trocar de aba é
    // um gesto comum. Um projeto sendo aberto PELA PRIMEIRA VEZ continua caindo
    // na primeira aba, como sempre.
    const abaSalva = jaEstavaAberto && _projAbaAtiva[name];
    const btnSalvo = abaSalva && document.querySelector(`.tab-btn[data-tab="${abaSalva}"]`);
    if (btnSalvo) {
      // `.click()` e não só trocar classes: é o mesmo caminho do usuário
      // clicando, então os `init*Tab()` de cada aba rodam de novo — sem isso a
      // aba restaurada apareceria com o conteúdo de antes de o projeto ter sido
      // recarregado.
      btnSalvo.click();
      // E as SUB-abas dela. Vem DEPOIS do clique de cima: as barras de dentro
      // só existem para ser clicadas quando o painel delas é o que está na
      // tela, e é o `init` da aba principal que monta as que nascem em tempo
      // de execução.
      if (jaEstavaAberto) _abasRestaurarDoProjeto(name, document.getElementById(abaSalva));
    } else {
      _resetTabPrincipal();
    }
  } finally {
    // No `finally`: um erro em qualquer `init*Tab()` deixaria a memória de
    // abas trancada para o resto da sessão, e a partir daí nenhuma navegação
    // do usuário seria gravada.
    _abasRestaurando = false;
  }
  // ⚠️ AQUI HAVIA UM `visualizarResetar()`, E ELE SAIU DE PROPÓSITO.
  //
  // Ele existia porque o Visualizar (Automação) guardava o estado ao vivo em
  // globais de módulo sem noção de projeto: sem zerar, o primeiro repaint ao
  // entrar num projeto usava o estado do projeto ANTERIOR. Agora o estado é
  // por projeto (`_visPorProjeto`, em visualizar-acionamentos.js), então não
  // há mais o que vazar de um para o outro — e continuar zerando faria o
  // oposto do que se quer: apagaria o que aquele projeto acumulou enquanto a
  // aba dele estava atrás, que é exatamente a informação que a mudança para
  // baldes por projeto existe para preservar.
  //
  // `visualizarResetar` continua viva e continua sendo chamada pelo botão
  // "Limpar dados gerados", que é o gesto que de fato apaga o que foi gerado.
  // Quem repinta o desenho ao entrar num projeto é `_visCarregar` →
  // `_visDesenhar`, pelo dispatch da sub-aba (ver `initAgentesTab`).

  showScreen('project-screen'); // mostra imediatamente, sem esperar LM Studio

  loadWorkspace(); // sem await — popula workspace em background
  initArquivosTab(); // sem await — carrega aba Arquivos em background
  // O Preparar saiu da aba Arquivos e virou sub-aba de Projeto: a prévia dele
  // era disparada pelo `initArquivosTab`, e agora se carrega sozinha.
  initPrepararTab(); // sem await — carrega presets e prévia em background
  // A bolinha de "tem coisa rodando" na aba Automação. Começa aqui porque só
  // faz sentido dentro de um projeto. Ver `abas-processando.js`.
  iniciarSinalDasAbas();
}

// Aba PRINCIPAL só (Projeto/Automação/…) — separada de
// `_resetSubAbas` porque `enterProject` às vezes restaura a principal salva
// em vez de resetá-la, mas as sub-abas aninhadas sempre voltam pra primeira.
function _resetTabPrincipal() {
  document.querySelectorAll('.tab-btn').forEach((b, i)       => b.classList.toggle('active', i === 0));
  document.querySelectorAll('.tab-content').forEach((c, i)   => { c.classList.toggle('active', i === 0); c.classList.toggle('hidden', i !== 0); });
}

function _resetSubAbas() {
  document.querySelectorAll('.subtab-btn').forEach((b, i)    => b.classList.toggle('active', i === 0));
  document.querySelectorAll('.subtab-content').forEach((c, i) => { c.classList.toggle('active', i === 0); c.classList.toggle('hidden', i !== 0); });
  document.querySelectorAll('.analise-tab-btn').forEach((b, i)     => b.classList.toggle('active', i === 0));
  document.querySelectorAll('.analise-tab-content').forEach((c, i) => { c.classList.toggle('active', i === 0); c.classList.toggle('hidden', i !== 0); });
  document.querySelectorAll('.mapas-tab-btn').forEach((b, i)       => b.classList.toggle('active', i === 0));
  document.querySelectorAll('.mapas-tab-content').forEach((c, i)   => { c.classList.toggle('active', i === 0); c.classList.toggle('hidden', i !== 0); });
  document.querySelectorAll('.prep-tab-btn').forEach((b, i)        => b.classList.toggle('active', i === 0));
  document.querySelectorAll('.prep-tab-content').forEach((c, i)    => { c.classList.toggle('active', i === 0); c.classList.toggle('hidden', i !== 0); });
}

function resetToFirstTab() {
  _resetTabPrincipal();
  _resetSubAbas();
}
