// ═════════════════════════ PIPELINE › LEITURAS — DADOS E CONTAGENS ══
// Funções puras sobre o que a rotina Pipeline gravou. Não tocam no DOM e não
// guardam estado: as cinco leituras chamam daqui.
//
// ⚠️ A fonte é o `_niveis.json`, lido pela MESMA função que o Mapa em níveis usa
// (`get_mapa_niveis_result`, em `mapas-pipeline-niveis.js::mnCarregar`) — áreas,
// blocos, cadeias, arquivos com descrição e passos com de, para, função, fase e
// frase. Nada aqui pede dado novo nem chama o modelo (P4): as Leituras só passam
// a mostrar o que já estava gravado. O único texto lido à parte é o do Markdown.

// As nove cores de cadeia, na ordem. A cor diz de qual cadeia é o passo: sem ela,
// a coluna «Fase 2» do Quadro por fase pareceria um fluxo só.
const VP_CORES_CADEIA = [
  'var(--teal)', 'var(--blue)', 'var(--purple)', 'var(--amber)', 'var(--green)',
  'var(--coral)', 'var(--indigo)', 'var(--rosa)', 'var(--ciano-mapa)',
];

function vpCorDaCadeia(cadeia) {
  return VP_CORES_CADEIA[(cadeia.n - 1) % VP_CORES_CADEIA.length];
}

function vpNomeBase(caminho) {
  const texto = String(caminho);
  return texto.includes('/') ? texto.slice(texto.lastIndexOf('/') + 1) : texto;
}

function vpPastaDe(caminho) {
  const texto = String(caminho);
  return texto.includes('/') ? texto.slice(0, texto.lastIndexOf('/')) : '';
}

// O resultado de `get_mapa_niveis_result` no formato que as leituras usam: cada
// cadeia ganha um número `n` (1, 2, 3…) pela ordem em que o arquivo as grava, e
// cada passo, a frase com o nome que as telas usam.
function vpAdaptarNiveis(r) {
  const cadeias = (r.cadeias || []).map((c, i) => ({
    n: i + 1,
    id: c.id,
    icone: c.icone || '',
    nome: c.nome || c.id,
    gatilho: c.gatilho || '',
    comeca: c.comeca_em || '',
    resumo: c.resumo || '',
    bloco: c.bloco || null,
    passos: (c.passos || []).map(p => ({
      n: p.n, fase: p.fase, de: p.de, para: p.para, via: p.via, frase: p.descricao || '',
    })),
    arquivos: (c.arquivos || []).map(a => ({ arquivo: a.arquivo, descricao: a.descricao || '', fase: a.fase })),
  }));
  return {
    projeto: r.projeto,
    geradoEm: (r.resumo && r.resumo.gerado_em) || '',
    areas: r.areas || [],
    blocos: r.blocos || [],
    cadeias,
  };
}

function vpFasesDe(cadeia) {
  return [...new Set(cadeia.passos.map(p => p.fase))].sort((a, b) => a - b);
}

// Quantas fases tem o programa todo: a maior, e não a contagem das que existem —
// as colunas do Quadro por fase são numeradas, e uma fase sem passo continua
// ocupando o lugar dela.
function vpTodasAsFases(cadeias) {
  const fases = cadeias.flatMap(vpFasesDe);
  return fases.length ? Array.from({ length: Math.max(...fases) }, (_, i) => i + 1) : [];
}

// Os quatro números do cabeçalho. `ligacoes` é o que o arquivo não traz pronto:
// 199 passos podem ser 118 pares distintos ou 199, e isso diz o tamanho real do
// fluxo. A chave inclui a FASE de propósito — o mesmo par em fases diferentes é
// outro momento do fluxo.
function vpMetricas(cadeias) {
  const passos = cadeias.flatMap(c => c.passos);
  return {
    cadeias: cadeias.length,
    passos: passos.length,
    ligacoes: new Set(passos.map(p => `${p.de}\n${p.para}\n${p.fase}`)).size,
    fases: vpTodasAsFases(cadeias).length,
  };
}
