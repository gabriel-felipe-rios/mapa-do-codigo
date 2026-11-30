// ═══════════ Configurações → Arquivos que o programa lê → EXCEÇÕES ══
// Cada parte do programa que lê de um jeito próprio PARTE de uma lista e guarda
// só a diferença (D39, D48): o que o usuário acrescentou fica em cima, em
// verde; o que retirou, embaixo, em vermelho. Grava
// `arquivos-que-o-programa-le-excecoes.json`.
//
// «posso ter coisa que eu queira colocar, posso ter coisa que eu queira
// retirar… tem que ter uma separação clara» — por isso os dois lados têm cor,
// rótulo e bloco próprios, e nunca se misturam numa lista só.
//
// De onde cada parte parte:
//   · Documentação Técnica → a lista de código, do RASCUNHO de O que é código:
//     desmarcar uma linguagem ali muda o que ela documenta, e a tela mostra já;
//   · Busca visual · texto e cor / · imagem → as listas de fábrica da Aparência;
//   · Busca de usos → o conjunto dela (as linguagens que o índice de símbolos
//     entende, mais .html e .css) — não a lista de código, de propósito: ver o
//     "NÃO UNIFICAR" em `agentes/cobertura.py`.
// As três últimas bases vêm do backend (`bases`, em `load_arquivos_lidos`).
// A conta é a mesma de `configuracoes_extensoes_excecoes.aplicar_excecao`.
//
// O estado (`_extExcecoes`, `_extBases`) mora na casca, `config-extensoes.js`.

const EXT_PARTES = [
  { chave: 'documentacao_tecnica', titulo: t('comum.documentacao_tecnica'),
    dica: t('config.arquivos.lidos.excecoes.quais_arquivos_a_documentacao_tecnic'),
    base: t('config.arquivos.lidos.excecoes.a_lista_de_codigo'), exemplo: t('config.arquivos.lidos.excecoes.extensao_ex_env') },
  { chave: 'busca_visual_codigo', titulo: t('config.arquivos.lidos.excecoes.busca_visual_texto_e_cor'),
    dica: t('config.arquivos.lidos.excecoes.aparencia_busca_por_cor_e'),
    base: t('config.arquivos.lidos.excecoes.a_lista_da_busca_visual'), exemplo: t('config.arquivos.lidos.excecoes.extensao_ex_vue') },
  { chave: 'busca_visual_imagens', titulo: t('config.arquivos.lidos.excecoes.busca_visual_imagem'),
    dica: (t('config.arquivos.lidos.excecoes.aparencia_busca_por_imagem_le') + ' ')
      + '<code>.png</code>, <code>.jpg</code>, <code>.jpeg</code>, <code>.ico</code> e <code>.webp</code> '
      + t('config.arquivos.lidos.excecoes.dependem_da_biblioteca_pillow_sem'),
    base: t('config.arquivos.lidos.excecoes.a_lista_de_imagens'), exemplo: t('config.arquivos.lidos.excecoes.extensao_ex_gif') },
  { chave: 'busca_de_usos', titulo: t('config.arquivos.lidos.excecoes.busca_de_usos'),
    dica: t('config.arquivos.lidos.excecoes.analise_simbolos_e_me_usam'),
    base: t('config.arquivos.lidos.excecoes.a_lista_da_busca_de'), exemplo: t('config.arquivos.lidos.excecoes.extensao_ex_svg') },
];

// As duas buscas visuais não leem a mesma extensão: ler um arquivo como texto
// E como imagem devolveria o mesmo achado duas vezes, com respostas que se
// contradizem (no backend, `_normalizar_extensoes_aparencia`).
const EXT_PARTE_VIZINHA = {
  busca_visual_codigo: 'busca_visual_imagens',
  busca_visual_imagens: 'busca_visual_codigo',
};

// A lista de onde a parte parte, hoje.
function _extBaseDaParte(chave) {
  if (chave === 'documentacao_tecnica') return _extListaDeCodigo();
  return (_extBases && _extBases[chave]) || [];
}

// O que a parte lê: a base menos o retirado, mais o acrescentado.
function _extListaDaParte(chave) {
  const exc = _extExcecoes[chave];
  const fora = new Set(exc.retirar);
  const saida = _extBaseDaParte(chave).filter(e => !fora.has(e));
  for (const e of exc.acrescentar) if (!saida.includes(e)) saida.push(e);
  return saida;
}

function _extExcecoesDesenhar() {
  const alvo = document.getElementById('ext-excecoes');
  if (!alvo || !_extExcecoes) return;
  alvo.innerHTML = '';
  for (const parte of EXT_PARTES) alvo.appendChild(_extCartaoDaParte(parte));
}

function _extCartaoDaParte(parte) {
  const cartao = document.createElement('div');
  cartao.className = 'config-cartao';
  cartao.dataset.configBusca = `${t('config.arquivos.lidos.excecoes.extensao_extensoes_excecoes_acrescen', [parte.titulo])}`;
  const base = _extBaseDaParte(parte.chave);
  // A lista de código tem dezenas de extensões: vira um chip com a contagem.
  const chipsDaBase = parte.chave === 'documentacao_tecnica'
    ? `<span class="ext-chip padrao">${t('rotinas.comum.n_extensoes', [base.length])}</span>`
    : base.map(e => `<span class="ext-chip padrao">${escapeHtml(e)}</span>`).join('');
  cartao.innerHTML = `
    <div class="config-cartao-cabecalho">
      <div class="config-cartao-titulo">${parte.titulo}</div>
      <p class="config-cartao-dica">${parte.dica}</p>
    </div>
    <div class="exc-base"><span class="rot">${t('config.arquivos.lidos.excecoes.parte_de')}</span><b>${parte.base}</b>${chipsDaBase}</div>
    <div class="exc-botoes">
      <input class="ext-input" placeholder="${parte.exemplo}">
      <button class="btn-exc mais" type="button" data-exc-lado="acrescentar">${t('config.arquivos.lidos.excecoes.acrescentar')}</button>
      <button class="btn-exc menos" type="button" data-exc-lado="retirar">${t('config.arquivos.lidos.excecoes.retirar')}</button>
    </div>
    <div class="exc-bloco mais"><span class="tit">${t('config.arquivos.lidos.excecoes.acrescentadas_passam_a_ser_lidas')}</span></div>
    <div class="exc-bloco menos"><span class="tit">${t('config.arquivos.lidos.excecoes.retiradas_deixam_de_ser_lidas')}</span></div>`;
  const exc = _extExcecoes[parte.chave];
  _extPintarLado(cartao.querySelector('.exc-bloco.mais'), exc, 'acrescentar');
  _extPintarLado(cartao.querySelector('.exc-bloco.menos'), exc, 'retirar');
  const campo = cartao.querySelector('input');
  cartao.querySelectorAll('[data-exc-lado]').forEach(botao => {
    botao.addEventListener('click', () => _extExcecaoNova(parte, botao.dataset.excLado, campo.value));
  });
  // Enter acrescenta: é o gesto mais comum; retirar pede o clique explícito.
  campo.addEventListener('keydown', e => {
    if (e.key === 'Enter') _extExcecaoNova(parte, 'acrescentar', campo.value);
  });
  return cartao;
}

function _extPintarLado(bloco, exc, lado) {
  const lista = exc[lado];
  if (!lista.length) {
    bloco.insertAdjacentHTML('beforeend',
      `<span class="vazio">${lado === 'acrescentar' ? t('config.arquivos.lidos.excecoes.nada_acrescentado') : t('config.arquivos.lidos.excecoes.nada_retirado')}</span>`);
    return;
  }
  const chips = document.createElement('div');
  chips.className = 'ext-chips';
  for (const ext of lista) {
    const chip = document.createElement('span');
    chip.className = 'ext-chip ' + (lado === 'acrescentar' ? 'mais' : 'menos');
    chip.innerHTML = lado === 'acrescentar'
      ? `+ ${escapeHtml(ext)}<span class="x" title="${t('config.arquivos.lidos.excecoes.desfazer_a_excecao')}">✕</span>`
      : `− <span class="nome">${escapeHtml(ext)}</span><span class="x" title="${t('config.arquivos.lidos.excecoes.desfazer_a_excecao')}">✕</span>`;
    chip.querySelector('.x').addEventListener('click', () => {
      exc[lado] = exc[lado].filter(e => e !== ext);
      _extExcecoesMudou();
    });
    chips.appendChild(chip);
  }
  bloco.appendChild(chips);
}

// Acrescentar o que estava retirado desfaz a retirada; retirar o que estava
// acrescentado desfaz o acréscimo. Acrescentar o que a base já tem, ou
// retirar o que ela não tem, não faz nada — e a notificação diz por quê.
function _extExcecaoNova(parte, lado, bruto) {
  const ext = _extNormalizarExt(bruto);
  if (!ext || ext === '.') { showToast(t('config.arquivos.lidos.excecoes.escreva_a_extensao_ex_vue'), true); return; }
  const exc = _extExcecoes[parte.chave];
  const naBase = _extBaseDaParte(parte.chave).includes(ext);
  if (lado === 'acrescentar') {
    if (exc.retirar.includes(ext)) exc.retirar = exc.retirar.filter(e => e !== ext);
    else if (naBase) { showToast(`${t('config.arquivos.lidos.excecoes.ja_e_lida_esta_em', [ext, parte.base])}`); return; }
    else if (!exc.acrescentar.includes(ext)) exc.acrescentar.push(ext);
    const vizinha = EXT_PARTE_VIZINHA[parte.chave];
    if (vizinha && _extListaDaParte(vizinha).includes(ext)) {
      const outra = _extExcecoes[vizinha];
      outra.acrescentar = outra.acrescentar.filter(e => e !== ext);
      if (_extBaseDaParte(vizinha).includes(ext) && !outra.retirar.includes(ext)) outra.retirar.push(ext);
      showToast(`${t('config.arquivos.lidos.excecoes.saiu_da_outra_busca_visual', [ext])}`);
    }
  } else {
    if (exc.acrescentar.includes(ext)) exc.acrescentar = exc.acrescentar.filter(e => e !== ext);
    else if (!naBase) { showToast(`${t('config.arquivos.lidos.excecoes.nao_e_lida_nao_esta', [ext, parte.base])}`); return; }
    else if (!exc.retirar.includes(ext)) exc.retirar.push(ext);
  }
  _extExcecoesMudou();
}

function _extExcecoesMudou() {
  _extMarcarSuja('excecoes');
  _extExcecoesDesenhar();
}
