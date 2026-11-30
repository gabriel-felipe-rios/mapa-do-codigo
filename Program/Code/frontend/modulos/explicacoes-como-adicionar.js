// ═══════════════════ ABA EXPLICAÇÕES — "Como adicionar" (informativa) ══
//
// Um cartão por categoria da biblioteca — Agentes · Comandos · Hooks ·
// Instruções base · MCPs · Skills —, com «o que é» e «Onde mora». Clicar num
// cartão abre, embaixo dele, a explicação do formato e os prompts que fazem uma
// IA produzir o item já nesse formato.
//
// ⚠️ ESTE CÓDIGO ERA A SUB-ABA Arquivos › Como adicionar (`arquivos-como-
// adicionar.js`), e mudou de lugar em 2026-11-29 sem mudar o que desenha: a
// vista de cada categoria (`cadVista`) é a mesma. Só a barra de sub-abas virou
// a grade de cartões.
//
// O TEXTO NÃO MORA AQUI. Ele mora em `Program/Idiomas/`, por língua: em
// `Esquemas e prompts/<língua>/Como adicionar/<Categoria>/` (`categoria.json`,
// os prompts em `.txt`, os guias em `Contrato/` e `Material de apoio/`) e em
// `Textos/<língua>/Como adicionar/<Categoria>.md` (a explicação). Chega inteiro
// por `listar_como_adicionar`. Este arquivo só desenha e copia.
//
// `cadMontarPainel` é chamada por `explicacoes.js` a cada abertura da sub-aba.

// O cartão de cada categoria: a letra, «o que é» e «Onde mora». A chave é o
// nome da pasta da categoria em `Como adicionar/`; pasta sem cartão aqui aparece
// com o nome e a explicação dela, sem a frase curta.
const CAD_CARTOES = {
  'Agentes':         { letra: 'A', oque: t('explicacoes.como.adicionar.quem_faz_uma_tarefa_sozinho'), mora: '.claude/agents/' },
  'Comandos':        { letra: 'C', oque: t('explicacoes.como.adicionar.um_atalho_com_barra_ex'), mora: '.claude/commands/' },
  'Hooks':           { letra: 'H', oque: t('explicacoes.como.adicionar.um_comando_que_roda_sozinho'), mora: '.claude/settings.json' },
  'Instruções base': { letra: 'I', oque: t('explicacoes.como.adicionar.o_que_o_assistente_precisa'), mora: 'CLAUDE.md' },
  'MCPs':            { letra: 'M', oque: t('explicacoes.como.adicionar.um_servidor_que_da_ferramentas'), mora: '.mcp.json' },
  'Skills':          { letra: 'S', oque: t('explicacoes.como.adicionar.uma_tarefa_que_o_assistente'), mora: '.claude/skills/' },
};

// O que está na tela agora, como texto. Remontar a cada abertura com o mesmo
// texto perderia a rolagem de quem estava lendo; NÃO remontar nunca fazia a
// edição de um arquivo da pasta só aparecer ao reiniciar. Remonta quando mudou.
let _cadAssinatura = null;
// O cartão aberto (o nome da pasta), ou null — sobrevive à remontagem.
let _cadAberta = null;
// Dois cliques seguidos não montam duas vezes.
let _cadMontando = false;

async function cadMontarPainel() {
  const corpo = document.getElementById('explicacoes-como-adicionar-corpo');
  if (!corpo || _cadMontando) return;
  _cadMontando = true;
  try {
    let r;
    try {
      r = await window.pywebview.api.listar_como_adicionar();
    } catch (e) {
      r = { success: false, error: String(e && e.message || e) };
    }

    // ⚠️ A comparação vem ANTES de limpar: igual ao que está na tela, não toca
    // em nada — é o que mantém a rolagem e as marcas de quem só voltou à aba.
    const assinatura = JSON.stringify(r);
    if (assinatura === _cadAssinatura) return;
    _cadAssinatura = assinatura;

    // Quem rola é o pai (`.ex-rolagem`, overflow-y: auto), não o corpo.
    const rolador = corpo.parentElement || corpo;
    const rolagem = rolador.scrollTop;
    corpo.innerHTML = '';

    if (!r || !r.success) {
      corpo.appendChild(cadAviso(`${t('explicacoes.como.adicionar.nao_foi_possivel_ler_o', [(r && r.error) || t('explicacoes.como.adicionar.sem_resposta_do_programa')])}`));
    } else if (!(r.categorias || []).length) {
      corpo.appendChild(cadAviso(t('explicacoes.como.adicionar.a_pasta_program_idiomas_esquemas'), true));
    } else {
      cadDesenhar(corpo, r.categorias);
    }
    rolador.scrollTop = rolagem;
  } finally {
    _cadMontando = false;
  }
}

function cadAviso(texto, html) {
  const p = document.createElement('p');
  p.className = 'cad-erro';
  if (html) p.innerHTML = texto; else p.textContent = texto;
  return p;
}

function cadMd(texto) {
  return typeof renderMarkdown === 'function' ? renderMarkdown(texto || '') : escapeHtml(texto || '');
}

// ── Os cartões e as vistas ──────────────────────────────────────────────────
// Em ordem alfabética, como no desenho aceito. Clicar abre a vista embaixo do
// cartão (o cartão aberto ocupa a linha inteira da grade); clicar de novo, ou
// em outro cartão, fecha.
function cadDesenhar(corpo, categorias) {
  const nomeDe = c => (c.categoria && c.categoria.nome) || c.pasta;
  const ordenadas = [...categorias].sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), LINGUA_DA_TELA));
  const cartoes = [];
  // ⚠️ A VISTA NÃO MORA DENTRO DO CARTÃO. Antes o cartão aberto ocupava a linha
  // inteira da grade e empurrava os vizinhos de lugar — a tela «pulava» para o
  // lado a cada clique. Agora os cartões ficam parados e a vista da categoria
  // aberta aparece num painel só, embaixo da grade, na largura toda.
  const vistas = {};
  for (const c of ordenadas) {
    const info = CAD_CARTOES[c.pasta] || {};
    const cartao = document.createElement('div');
    cartao.className = 'ex-card cad-cartao';
    cartao.dataset.cadPasta = c.pasta;
    cartao.innerHTML = `
      <button type="button" class="cad-cartao-cab">
        <h3><span class="sym">${escapeHtml(info.letra || nomeDe(c).charAt(0))}</span>${escapeHtml(nomeDe(c))}</h3>
        ${info.oque ? `<p>${info.oque}</p>` : ''}
        ${info.mora ? `<div class="ex-quem">${t('explicacoes.como.adicionar.onde_mora', [escapeHtml(info.mora)])}</div>` : ''}
      </button>`;
    vistas[c.pasta] = cadVista(c);
    cartoes.push(cartao);
  }
  const detalhe = document.createElement('div');
  detalhe.className = 'cad-detalhe';
  const marcar = () => {
    cartoes.forEach(k => k.classList.toggle('aberto', k.dataset.cadPasta === _cadAberta));
    const vista = _cadAberta && vistas[_cadAberta];
    detalhe.replaceChildren(...(vista ? [vista] : []));
    detalhe.classList.toggle('hidden', !vista);
  };
  // onclick, e não addEventListener: a vista é remontada quando o texto muda, e
  // cada remontagem empilharia mais um ouvinte (dois cliques = abre e fecha).
  corpo.onclick = (e) => {
    const cab = e.target.closest('.cad-cartao-cab');
    if (!cab) return;
    const pasta = cab.parentElement.dataset.cadPasta;
    _cadAberta = _cadAberta === pasta ? null : pasta;
    marcar();
    if (_cadAberta) detalhe.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  cartoes.forEach(k => corpo.appendChild(k));
  corpo.appendChild(detalhe);
  marcar();
}

function cadVista(c) {
  const vista = document.createElement('div');
  vista.className = 'cad-vista';
  const guia = document.createElement('div');
  guia.className = 'cad-guia';
  vista.appendChild(guia);

  const cat = c.categoria;
  if (!cat || c.erro) {
    guia.innerHTML = `<div class="cad-guia-cab"><span class="cad-guia-nome">${escapeHtml(c.pasta)}</span></div>`;
    guia.appendChild(cadAviso(`${t('explicacoes.como.adicionar.esta_categoria_nao_pode_ser', [c.erro || t('explicacoes.como.adicionar.categoria_json_vazio')])}<língua>/Como adicionar/${c.pasta}/.`));
    return vista;
  }

  guia.innerHTML = `
    <div class="cad-guia-cab">
      <span class="cad-guia-ic">${escapeHtml(cat.icone || '')}</span>
      <span class="cad-guia-nome">${escapeHtml(cat.nome || c.pasta)}</span>
      ${cat.destino ? `<code class="cad-secao-caminho">${escapeHtml(cat.destino)}</code>` : ''}
    </div>
    <div class="cad-guia-oque">${cadMd((c.explicacao || '').trim())}</div>`;

  if (cat.tabela) guia.appendChild(cadTabela(c));
  if (cat.botao) {
    const fileira = document.createElement('div');
    fileira.className = 'cad-guia-botoes';
    const botao = cadBotao('btn btn-utility btn-sm', cat.botao.rotulo || t('explicacoes.como.adicionar.copiar_prompt'));
    botao.addEventListener('click', () => cadCopiarPrompt(c, cat.botao.prompt, cat.botao.contrato || cat.contrato, cat.nome || c.pasta));
    fileira.appendChild(botao);
    guia.appendChild(fileira);
  }
  if (cat.nota) {
    const nota = document.createElement('p');
    nota.className = 'config-nota';
    nota.innerHTML = cadMd(cat.nota);
    guia.appendChild(nota);
  }
  if (cat.apoio) guia.appendChild(cadApoio(c));
  return vista;
}

function cadBotao(classe, rotulo) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = classe;
  botao.textContent = rotulo;
  return botao;
}

// ── A tabela dos tipos ──────────────────────────────────────────────────────
function cadTabela(c) {
  const cat = c.categoria;
  const tab = cat.tabela;
  const colunas = tab.colunas || [];
  const tabela = document.createElement('table');
  tabela.className = 'ext-tabela cad-tipos';
  tabela.innerHTML = `
    <thead><tr>
      ${colunas.map((col, i) => `<th${i === 0 ? ' style="width:32%"' : ''}>${escapeHtml(col)}</th>`).join('')}
      <th class="cad-col-btn"></th>
    </tr></thead><tbody></tbody>`;
  const corpo = tabela.querySelector('tbody');

  for (const linha of tab.linhas || []) {
    const tr = document.createElement('tr');
    const pasta = linha.pasta ? ` <span class="cad-tipo-pasta">${escapeHtml(linha.pasta)}</span>` : '';
    const numero = linha.numero ? ` <span class="cad-tipo-pasta">${t('explicacoes.como.adicionar.tipo_n', [escapeHtml(String(linha.numero))])}</span>` : '';
    const usa = linha.usa ? `<br><span class="cad-usa">${t('explicacoes.como.adicionar.usa', [escapeHtml(linha.usa)])}</span>` : '';
    tr.innerHTML = `
      <td><b>${escapeHtml(linha.nome || '')}</b>${pasta}${numero}</td>
      <td>${cadMd(linha.texto)}${usa}</td>`;

    const td = document.createElement('td');
    td.className = 'cad-col-btn';
    const botao = cadBotao('btn btn-utility btn-xs', t('explicacoes.como.adicionar.copiar_prompt'));
    botao.addEventListener('click', () => cadCopiarPrompt(c, linha.prompt, linha.contrato || cat.contrato, linha.nome));
    td.appendChild(botao);
    tr.appendChild(td);
    corpo.appendChild(tr);
  }
  return tabela;
}

// ── Material de apoio ───────────────────────────────────────────────────────
// Linha com `arquivo` ganha «📋 Copiar» (copia o guia inteiro); sem `arquivo`
// é só explicação.
function cadApoio(c) {
  const apoio = c.categoria.apoio;
  const bloco = document.createElement('div');
  bloco.className = 'cad-apoio';
  bloco.innerHTML = `<div class="cad-apoio-tit">${escapeHtml(apoio.titulo || '')}</div>`;
  const tabela = document.createElement('table');
  tabela.className = 'ext-tabela cad-tipos';
  const corpo = document.createElement('tbody');
  tabela.appendChild(corpo);
  for (const linha of apoio.linhas || []) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td style="width:32%"><b>${escapeHtml(linha.nome || '')}</b></td><td>${cadMd(linha.texto)}</td>`;
    if (linha.arquivo) {
      const td = document.createElement('td');
      td.className = 'cad-col-btn';
      const botao = cadBotao('btn btn-muted btn-xs', t('explicacoes.como.adicionar.copiar'));
      botao.addEventListener('click', () => {
        const texto = c.textos[linha.arquivo];
        if (typeof texto !== 'string') { showToast(`${t('explicacoes.como.adicionar.arquivo_nao_encontrado', [linha.arquivo])}`, true); return; }
        copiarContexto(texto, `${linha.nome} copiado.`);
      });
      td.appendChild(botao);
      tr.appendChild(td);
    }
    corpo.appendChild(tr);
  }
  bloco.appendChild(tabela);
  return bloco;
}

// ── Copiar ──────────────────────────────────────────────────────────────────
// ⚠️ Tudo já está em memória: o texto veio inteiro na abertura. Buscar no
// backend DEPOIS do clique arriscaria perder o gesto do usuário, e a área de
// transferência do WebView2 falha calada sem ele. `copiarContexto` responde
// por notificação — é o que o botão COM RÓTULO faz (Padrões de interface ›
// Botões › Botão de copiar).
function cadCopiarPrompt(c, arquivo, contrato, nome) {
  const texto = c.textos[arquivo];
  if (typeof texto !== 'string') {
    showToast(`${t('explicacoes.como.adicionar.prompt_nao_encontrado', [arquivo || t('explicacoes.como.adicionar.sem_arquivo')])}`, true);
    return;
  }
  // O '\n\n' do fim é o espaço onde a pessoa escreve o pedido depois de colar.
  copiarContexto(cadComContrato(c, texto.trim(), contrato) + '\n\n',`${t('explicacoes.como.adicionar.prompt_de_copiado_cole_numa', [nome])}`);
}

// O pedido + as regras (o arquivo de prompt) + o contrato (o guia longo).
function cadComContrato(c, texto, contrato) {
  if (!contrato) return texto;
  const guia = c.textos[contrato];
  if (typeof guia !== 'string') return texto;
  const nome = contrato.split('/').pop();
  // O pedido do usuário («════ O QUE EU PRECISO AGORA ════») fica SEMPRE no
  // fim: o contrato entra antes dele, para quem cola só escrever embaixo.
  const marca = texto.search(/\n═{4,}[^\n]*═{4,}\n[\s\S]*$/);
  const explicacao = marca >= 0 ? texto.slice(0, marca) : texto;
  const pedido = marca >= 0 ? texto.slice(marca) : '';
  return `${t('explicacoes.como.adicionar.o_contrato', [explicacao, nome])}`
    + (t('explicacoes.como.adicionar.as_regras_completas_estao_abaixo') + '\n')
    + (t('explicacoes.como.adicionar.programa_estranho_de_um_jeito') + '\n\n')
    + guia.trimEnd() + '\n' + pedido;
}
