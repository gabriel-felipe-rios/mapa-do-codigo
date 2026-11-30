// ── Eventos ─────────────────────────────────────────────────────────────

function ligarEventos() {
  $('btn-expandir').onclick = () => {
    if (!estado.raiz) return;
    estado.abertas = pastasAteNivel(estado.raiz, 0, Infinity, new Set());
    renderizarArvore();
  };
  $('btn-recolher').onclick = () => {
    estado.abertas = new Set();
    renderizarArvore();
  };
  $('btn-recarregar').onclick = () => {
    if (estado.projeto) carregarProjeto(true);
  };
  $('btn-buscar').onclick = () => executarBusca();
  // Por nome busca enquanto se digita (com um atraso curto); Por conteúdo e Semântico só com Enter ou o botão.
  let temporizadorDaBusca = null;
  $('campo-busca').oninput = () => {
    if (estado.modo !== 'nome') return;
    clearTimeout(temporizadorDaBusca);
    temporizadorDaBusca = setTimeout(() => filtrarPorNome($('campo-busca').value), 250);
  };
  $('campo-busca').onkeydown = (evento) => {
    if (evento.key === 'Enter') executarBusca();
  };
  document.querySelectorAll('#busca-modos .bsa-modo-btn').forEach((botao) => {
    botao.onclick = () => {
      if (botao.disabled) return;
      estado.modo = botao.dataset.modo;
      document.querySelectorAll('#busca-modos .bsa-modo-btn').forEach((outro) => outro.classList.toggle('active', outro === botao));
      // Trocar de modo limpa a caixa e o painel, como na Documentação.
      $('campo-busca').value = '';
      estado.buscaAtual += 1;
      fecharBuscaNoCodigo();
    };
  });
  document.querySelectorAll('#raiox-abas .doc-subtab-btn').forEach((botao) => {
    botao.onclick = () => {
      estado.aba = botao.dataset.aba;
      renderizarRaioX();
    };
  });
  $('toggle-marcas').onclick = () => alternarMarcas();
  $('marca-anterior').onclick = () => irMarca(-1);
  $('marca-proxima').onclick = () => irMarca(1);
  ligarMinimapa();
  // Um clique em qualquer lugar tira o destaque da linha; as setas são exceção, porque andam a partir dele.
  document.addEventListener('pointerdown', (evento) => {
    if (evento.target.closest && evento.target.closest('.marca-nav')) return;
    limparDestaque();
  }, true);
  $('codigo').onscroll = () => atualizarJanelaDoMapa();
  $('btn-copiar-caminho').onclick = () => copiar(estado.arquivo);
  $('btn-copiar-codigo').onclick = () => copiar(`${estado.arquivo}\n\n${estado.texto}`);
}

// ── Entrada da aba: liga os eventos uma vez e carrega o projeto aberto no programa ──

let codigoLigado = false;

// Chamada toda vez que a sub-aba Código aparece. Só recarrega a árvore se o projeto aberto mudou.
function initCodigoTab() {
  if (!codigoLigado) {
    codigoLigado = true;
    ligarEventos();
    ligarMenuDeContexto();
    ligarDicas();
    ligarDivisoria({ divisoria: $('divisoria-esquerda'), painel: $('painel-arvore'), lado: 'esquerda', minimo: 200, minimoDoOutro: 420 });
    ligarDivisoria({ divisoria: $('divisoria-direita'), painel: $('painel-raiox'), lado: 'direita', minimo: 280, minimoDoOutro: 320 });
  }
  if (!currentProject) return mostrarAvisoDoCodigo(t('analise.codigo.eventos.abra_um_projeto_para_ver'));
  if (estado.projeto && estado.projeto.id === currentProject) return;
  carregarProjeto(false);
}

function mostrarAvisoDoCodigo(texto) {
  const lista = $('arvore');
  lista.innerHTML = '';
  lista.append(aviso(texto));
}

// Lê a árvore do projeto aberto. Com `recarregar`, mantém o arquivo que está na tela.
async function carregarProjeto(recarregar = false) {
  const resposta = await chamar('get_codigo_projeto', recarregar);
  if (!resposta.ok) return mostrarAvisoDoCodigo(resposta.erro);
  estado.projeto = resposta.dados;
  estado.raiz = montarArvore(resposta.dados.arvore);
  if (!recarregar) {
    estado.abertas = pastasAteNivel(estado.raiz, 0, 2, new Set());
    estado.arquivo = null;
    estado.texto = '';
    estado.raioX = null;
    estado.marcasPorLinha = null;
    limparVisor();
  }
  $('campo-busca').value = '';
  renderizarArvore();
  if (recarregar && estado.arquivo) abrirArquivo(estado.arquivo, estado.linhaDestaque);
}
