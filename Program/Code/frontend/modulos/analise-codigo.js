// Teste 2 · visualização do código. Só mostra o que o backend lê. Nada aqui grava nada.

// Variação: as cores da tabela 2 da pauta. Cada grupo tem a sua forma (ver a CSS da variação).
// Cores do índice: do vermelho até o anil, na ordem dos 10 tipos do original (pauta, D51).
// O import ainda não tem passo no espectro: a A34 decide se ele entra e com que cor.
const CORES_DO_TIPO = {
  import: '#e879f9',
  class: '#ef4444', function: '#f97316', method: '#f59e0b', interface: '#eab308', struct: '#84cc16',
  impl: '#22c55e', enum: '#14b8a6', type: '#0ea5e9', constant: '#3b82f6', variable: '#6366f1',
};
const ROTULO_DO_TIPO = {
  import: 'import',
  class: t('analise.codigo.tipo.classe'), function: t('analise.codigo.tipo.funcao'), method: t('analise.codigo.tipo.metodo'), interface: t('analise.codigo.tipo.interface'), struct: t('analise.codigo.tipo.estrutura'),
  impl: t('analise.codigo.tipo.implementacao'), enum: t('analise.codigo.tipo.enumeracao'), type: t('analise.codigo.tipo.tipo'), constant: t('analise.codigo.tipo.constante'), variable: t('analise.codigo.tipo.variavel'),
};
const PALETA = ['blue', 'teal', 'purple', 'amber', 'rosa', 'green', 'sky', 'coral', 'yellow', 'mint', 'indigo'];

// Marcas no código: cada tipo na sua cor.
// Termo e uso: lilás e ciano (D52, A25). A borda cinza diz que é referência, então a cor pode repetir as do índice.
// A definição não é marca de referência: usa a cor do seu tipo.
const COR_DA_MARCA = { termo: '#c084fc', uso: '#22d3ee' };

// Operações de disco: do vermelho até o azul, na ordem do original, sem o «Deleta» genérico (D50).
// A borda preta que diz que é operação de disco está no CSS (#raiox-corpo[data-aba="disco"]).
const OPERACOES_DE_DISCO = {
  read_file: { rotulo: t('analise.codigo.disco.ler_arquivo'), cor: '#ef4444' },
  write_file: { rotulo: t('analise.codigo.disco.gravar_arquivo'), cor: '#f97316' },
  read_dir: { rotulo: t('analise.codigo.disco.listar_pasta'), cor: '#f59e0b' },
  create_dir: { rotulo: t('analise.codigo.disco.criar_pasta'), cor: '#eab308' },
  delete_file: { rotulo: t('analise.codigo.disco.apagar_arquivo'), cor: '#84cc16' },
  delete_dir: { rotulo: t('analise.codigo.disco.apagar_pasta'), cor: '#22c55e' },
  check_file: { rotulo: t('analise.codigo.disco.verificar_arquivo'), cor: '#14b8a6' },
  check_dir: { rotulo: t('analise.codigo.disco.verificar_pasta'), cor: '#0ea5e9' },
  check_path: { rotulo: t('analise.codigo.disco.verificar_caminho'), cor: '#3b82f6' },
};

// Ligações: amarelo, rosa e turquesa (D52, A25). A borda branca diz que é ligação.
const COR_DA_LIGACAO = { usa: '#fde047', usado_por: '#fb7185', ambos: '#2dd4bf' };

// Olho da pasta na árvore: abre o conteúdo da pasta no visor.
const OLHO_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';

const estado = {
  projeto: null,        // resposta de montar_projeto (árvore, contagens e ícones)
  raiz: null,           // árvore de pastas montada a partir da lista de arquivos
  abertas: new Set(),   // pastas abertas na árvore (caminhos)
  arquivo: null,        // caminho do arquivo aberto no visor
  texto: '',            // texto do arquivo aberto
  tipos: [],            // tipo de sintaxe de cada caractere do texto (vem do Prism)
  raioX: null,          // resposta de raio_x do arquivo aberto (ou {erro})
  marcasPorLinha: null, // marcações calculadas para o arquivo aberto
  marcas: true,         // as marcações estão ligadas?
  linhaDestaque: 0,     // linha destacada no código
  aba: 'resumo',        // aba do raio-x que está na tela
  modo: 'nome',         // modo de busca: nome, conteudo ou semantica
  buscaAtual: 0,        // número da última busca: a resposta de uma busca velha não é mostrada
  grafo: null,          // gráfico de ligações na tela (para parar a simulação ao trocar de aba)
  pastaAtual: null,     // pasta mostrada no lugar do código (null = mostrando um arquivo)
  fluxoCadeia: null,    // cadeia aberta na aba Pipeline (null = a primeira)
  fluxoAte: true,       // o fluxo da cadeia mostra só o caminho até o arquivo (ou a cadeia inteira)
  ordemMarcas: 'codigo', // as listas de Marcações: 'codigo' (uma lista na ordem do arquivo) ou 'tipo' (grupos, na ordem do arquivo)
};

const $ = (id) => document.getElementById(id);

function corVar(nome) {
  return nome.startsWith('#') ? nome : `var(--${nome})`;
}

// Número com o separador de milhar do português: 1000 vira 1.000.
function numero(valor) {
  return Number(valor).toLocaleString(LINGUA_DA_TELA);
}

function corDoTipo(tipo) {
  return corVar(CORES_DO_TIPO[tipo] || 'cinza');
}

function rotuloDoTipo(tipo) {
  return ROTULO_DO_TIPO[tipo] || tipo;
}

// Uma cor fixa para cada texto (área, bloco): o mesmo nome sempre leva a mesma cor.
function corDeTexto(texto) {
  let hash = 0;
  for (const caractere of String(texto)) hash = (hash * 31 + caractere.charCodeAt(0)) >>> 0;
  return corVar(PALETA[hash % PALETA.length]);
}

// A ponte do programa responde {success, dados} ou {success, error}; as telas desta aba leem {ok, dados} ou {ok, erro}.
// O projeto é sempre o que está aberto no programa (currentProject), como nas outras abas.
async function chamar(metodo, ...args) {
  const resposta = await window.pywebview.api[metodo](currentProject, ...args);
  return resposta.success ? { ok: true, dados: resposta.dados } : { ok: false, erro: resposta.error };
}

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function aviso(texto, classe = 'aviso') {
  return criar('div', classe, texto);
}


function extensaoDe(nome) {
  const ponto = nome.lastIndexOf('.');
  return ponto > 0 ? nome.slice(ponto + 1).toLowerCase() : '';
}

function nomeBase(caminho) {
  return caminho.split('/').pop();
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function iconeSvg(svg) {
  const span = criar('span', 'arvp-icone');
  span.innerHTML = svg || '';  // o desenho vem da cópia local dos ícones do programa
  return span;
}

function barraMini(fracao, cor) {
  const fundo = criar('div', 'barra-mini');
  const cheia = criar('div', 'barra-cheia');
  cheia.style.width = `${Math.max(0, Math.min(1, fracao)) * 100}%`;
  cheia.style.background = cor;
  fundo.append(cheia);
  return fundo;
}

