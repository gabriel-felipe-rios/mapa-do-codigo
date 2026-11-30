// ═══════════════════════════════ COMPONENTE: BUSCA DE ÁRVORE (Símbolos e Relações) ══
//
// Liga a barra `.bsa-*` de uma tela às linhas da árvore dela. Mesmo padrão de
// todas as buscas do programa: Por nome e Por conteúdo mostram os resultados no
// painel da direita (`busca-resultados.js`), com a miniatura de cada item. A
// árvore não muda. Clicar num item expande as pastas até ele e o seleciona; Esc
// fecha o painel.
//
//   'nome'     — casa os caminhos já desenhados na árvore (sem ir ao backend).
//   'conteudo' — pergunta ao backend quais arquivos contêm o termo
//                (`search_code_content`) e mostra os que estão nesta árvore.
//                Só dispara no Enter/botão, porque é uma varredura de disco.
//
// `cfg`: { input, botao, modos, aviso, container, arvore, painel }
//   input/botao/modos/aviso/container — ids de elementos do template
//   arvore  — () => instância de arvore-pastas.js (tem `expandirAte`)
//   painel  — seletor do painel da direita, onde os resultados aparecem

function ligarBuscaArvore(cfg) {
  const input = document.getElementById(cfg.input);
  const botao = document.getElementById(cfg.botao);
  const modos = document.getElementById(cfg.modos);
  if (!input || input._bsaWired) return;
  input._bsaWired = true;

  let modo = 'nome';
  let numero = 0;  // a busca mais nova ganha; a resposta de uma busca velha é descartada

  const arvoreDaTela = () => document.getElementById(cfg.container);
  const painel = () => document.querySelector(cfg.painel);

  // Os itens da árvore: pastas e arquivos das linhas já desenhadas.
  function itensDaArvore() {
    const container = arvoreDaTela();
    if (!container) return [];
    return [...container.querySelectorAll('[data-caminho]')].map(el => ({
      nome: el.querySelector('.arvp-nome')?.textContent || el.dataset.caminho.split('/').pop(),
      caminho: el.dataset.caminho,
      ehPasta: el.classList.contains('arvp-pasta'),
    }));
  }

  // Mostra os resultados no painel da direita, no lugar do que estava lá.
  function mostrar(itens, vazio, avisoDoTopo = '') {
    const host = painel();
    if (!host) return;
    let caixa = host.querySelector(':scope > .busca-resultados');
    if (!caixa) {
      caixa = document.createElement('div');
      caixa.className = 'busca-resultados';
      host.append(caixa);
    }
    for (const filho of host.children) {
      if (filho === caixa) continue;
      if (filho.dataset.buscaVisivel === undefined) {
        filho.dataset.buscaVisivel = filho.classList.contains('hidden') ? '0' : '1';
      }
      filho.classList.add('hidden');
    }
    caixa.classList.remove('hidden');
    mostrarResultadosDaBusca(caixa, itens, { vazio, aviso: avisoDoTopo, aoAbrir: abrirItem, aoFechar: fechar });
  }

  // Tira os resultados e devolve ao painel o que estava nele.
  function fechar() {
    esquecerResultadosDaBusca();
    const host = painel();
    if (!host) return;
    const caixa = host.querySelector(':scope > .busca-resultados');
    if (caixa) {
      caixa.innerHTML = '';
      caixa.classList.add('hidden');
    }
    for (const filho of host.children) {
      if (filho === caixa) continue;
      if (filho.dataset.buscaVisivel === '1') filho.classList.remove('hidden');
      delete filho.dataset.buscaVisivel;
    }
  }

  // Clique num resultado: fecha o painel, expande as pastas até o item e seleciona o arquivo.
  function abrirItem(item) {
    fechar();
    cfg.arvore?.()?.expandirAte(item.caminho);
    if (item.ehPasta) return;
    const linha = arvoreDaTela()?.querySelector(`[data-caminho="${CSS.escape(item.caminho)}"]`);
    linha?.click();
  }

  function buscarNome(termo) {
    numero += 1;
    const achados = itensDaArvore().filter(item => item.caminho.toLowerCase().includes(termo));
    mostrar(achados, t('comum.nenhum_arquivo_ou_pasta_com'));
  }

  async function buscarConteudo(termo) {
    const minha = ++numero;
    mostrar([], t('busca.arvore.procurando'));
    const r = await window.pywebview.api.search_code_content(currentProject, termo);
    if (minha !== numero) return;
    if (!r.success) return mostrar([], `${t('busca.arvore.erro_na_busca', [r.error])}`);
    const encontrados = new Set(r.paths || []);
    const itens = itensDaArvore().filter(item => !item.ehPasta && encontrados.has(item.caminho));
    mostrar(itens, `${t('busca.arvore.nenhum_arquivo_desta_tela_contem', [termo])}`, r.truncated ? t('busca.arvore.a_varredura_foi_cortada_no') : '');
  }

  const buscar = () => {
    const termo = input.value.trim();
    if (!termo) return fechar();
    if (modo === 'conteudo') buscarConteudo(termo);
    else buscarNome(termo.toLowerCase());
  };

  // Por nome busca enquanto se digita, com um atraso curto; por conteúdo, só no Enter ou no botão.
  let temporizador = null;
  input.addEventListener('input', () => {
    if (!input.value.trim()) return fechar();
    if (modo !== 'nome') return;
    clearTimeout(temporizador);
    temporizador = setTimeout(buscar, 250);
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') buscar(); });
  botao?.addEventListener('click', buscar);

  modos?.querySelectorAll('.bsa-modo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      modos.querySelectorAll('.bsa-modo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      modo = btn.dataset.mode;
      // Trocar de modo limpa a caixa e o painel, como nas outras abas.
      input.value = '';
      numero += 1;
      fechar();
    });
  });
}
