// ══════════════════════════════════ ABA Explicações — sub-aba Linguagens ══
// As linguagens que o programa lê, a tabela de comparação e, embaixo, a
// definição e o exemplo de cada recurso. Tudo ligado, sem interruptor.
//
// ⚠️ DUAS LISTAS. `EXPLICACOES_LINGUAS` são as que entram na comparação;
// `EXPLICACOES_LINGUAS_FORA` são lidas mas ficam fora dela — HTML e CSS não têm
// função nem classe, e Vue, Svelte e Astro escrevem o código num <script> em
// JavaScript ou TypeScript. As duas juntas são o padrão de fábrica de
// `backend/modulos/linguagens.py` (LANGUAGE_GROUPS, sem os Formatos especiais):
// linguagem nova lá entra aqui também.
//
// A tabela é referência GERAL — o que cada linguagem tem na própria sintaxe —
// e não o que o programa extrai de cada uma (isso depende das regras de
// leitura de cada linguagem). «Privado» e «Genérico» ficam como estão, com a
// explicação embaixo.
//
// Separado de `explicacoes.js` porque é só dado e desenho: a tabela muda
// quando uma linguagem entra, e o resto da aba não.

const EXPLICACOES_LINGUAS = ['Python', 'JavaScript', 'TypeScript', 'Java', 'C#', 'Go', 'Rust',
  'Kotlin', 'C', 'C++', 'PHP', 'Ruby', 'Swift', 'Dart', 'Lua', 'PowerShell', 'Shell', 'Batch', 'SQL'];
const EXPLICACOES_LINGUAS_FORA = ['HTML', 'CSS', 'Vue', 'Svelte', 'Astro'];

const EXPLICACOES_RECURSOS = [
  { nome: t('comum.funcao'), def: t('explicacoes.linguagens.um_bloco_de_codigo_com'),
    exemplo: { Python: 'def somar(a, b):\n    return a + b', JavaScript: t('explicacoes.linguagens.function_somar_a_b_return'), Go: t('explicacoes.linguagens.func_somar_a_b_int') },
    quem: t('explicacoes.linguagens.quase_todas_tem_em_java') },
  { nome: t('comum.classe'), def: t('explicacoes.linguagens.um_molde_para_criar_objetos'),
    exemplo: { Python: 'class Pedido:\n    def __init__(self):\n        self.itens = []', JavaScript: 'class Pedido {\n  constructor() {\n    this.itens = [];\n  }\n}', Go: t('explicacoes.linguagens.type_pedido_struct_itens_string') },
    quem: t('explicacoes.linguagens.go_nao_tem_classe_usa') },
  { nome: t('explicacoes.linguagens.heranca'), def: t('explicacoes.linguagens.uma_classe_filha_reaproveita_o'),
    exemplo: { Python: 'class Gato(Animal):\n    ...', JavaScript: 'class Gato extends Animal {\n  ...\n}', Java: 'class Gato extends Animal {\n  ...\n}' },
    quem: t('explicacoes.linguagens.go_nao_tem_heranca_de') },
  { nome: t('explicacoes.linguagens.interface'), def: t('explicacoes.linguagens.um_contrato_lista_o_que'),
    exemplo: { Java: 'interface Pagavel {\n  void pagar();\n}', TypeScript: 'interface Pagavel {\n  pagar(): void;\n}', Go: 'type Pagavel interface {\n  Pagar()\n}' },
    quem: t('explicacoes.linguagens.python_nao_tem_interface_propria') },
  { nome: t('explicacoes.linguagens.import'), def: t('explicacoes.linguagens.trazer_codigo_de_outro_arquivo'),
    exemplo: { Python: 'import json', JavaScript: "import { x } from './x.js';", Go: t('explicacoes.linguagens.import_fmt') },
    quem: t('explicacoes.linguagens.em_c_e_include_e') },
  { nome: t('explicacoes.linguagens.pacote_modulo'), def: t('explicacoes.linguagens.como_o_codigo_e_agrupado'),
    exemplo: { Python: '# arquivo ou pasta com __init__.py', Java: 'package loja.vendas;', Go: 'package vendas' },
    quem: t('explicacoes.linguagens.em_python_e_javascript_o') },
  { nome: t('explicacoes.linguagens.privado'), def: t('explicacoes.linguagens.parte_que_so_o_proprio'),
    exemplo: { Python: t('explicacoes.linguagens.contador_0_convencao_privado'), JavaScript: '#saldo = 0;   // campo privado', Java: 'private int saldo;', Go: 'saldo := 0   // minúscula = privado' },
    quem: t('explicacoes.linguagens.python_nao_impede_de_fato') },
  { nome: t('explicacoes.linguagens.generico'), def: t('explicacoes.linguagens.funcao_ou_classe_que_funciona'),
    exemplo: { Java: ('class Caixa' + '<T>' + ' ' + t('explicacoes.linguagens.t_valor')), TypeScript: ('function primeiro' + '<T>' + t('explicacoes.linguagens.l_t_t_return_l')), Go: t('explicacoes.linguagens.func_primeiro_t_any_l') },
    quem: t('explicacoes.linguagens.python_aceita_a_sintaxe_de') },
];

// 2 = tem · 1 = parcial ou de outro jeito · 0 = não tem — na ordem de
// EXPLICACOES_RECURSOS.
const EXPLICACOES_MATRIZ = {
  'Python':     [2, 2, 2, 1, 2, 2, 1, 1],
  'JavaScript': [2, 2, 2, 0, 2, 1, 2, 0],
  'TypeScript': [2, 2, 2, 2, 2, 1, 2, 2],
  'Java':       [2, 2, 2, 2, 2, 2, 2, 2],
  'C#':         [2, 2, 2, 2, 2, 2, 2, 2],
  'Go':         [2, 1, 0, 2, 2, 2, 2, 2],
  'Rust':       [2, 1, 0, 2, 2, 1, 1, 2],
  'Kotlin':     [2, 2, 2, 2, 2, 2, 2, 2],
  'C':          [2, 1, 0, 0, 1, 1, 1, 0],
  'C++':        [2, 2, 2, 1, 1, 2, 2, 2],
  'PHP':        [2, 2, 2, 2, 2, 2, 2, 0],
  'Ruby':       [2, 2, 2, 1, 2, 2, 2, 0],
  'Swift':      [2, 2, 2, 2, 2, 2, 2, 2],
  'Dart':       [2, 2, 2, 1, 2, 2, 2, 2],
  'Lua':        [2, 0, 0, 0, 2, 1, 1, 0],
  'PowerShell': [2, 2, 2, 0, 2, 1, 1, 0],
  // Shell e Batch: `source`/`call` trazem outro arquivo; `local`/`setlocal`
  // escondem a variável. Batch não tem função — tem rótulo chamado com `call :x`.
  'Shell':      [2, 0, 0, 0, 1, 0, 1, 0],
  'Batch':      [1, 0, 0, 0, 1, 0, 1, 0],
  // SQL: função e procedimento existem, mas dependem do banco; o schema agrupa,
  // e o GRANT decide quem vê.
  'SQL':        [1, 0, 0, 0, 0, 1, 1, 0],
};

// Um cartão de número no topo da página (o mesmo desenho em Não é código).
function _explicacoesKpis(alvo, itens) {
  const el = document.getElementById(alvo);
  if (el) el.innerHTML = itens.map(([n, rotulo, cor]) =>
    `<div class="ex-kpi" style="--cor:var(--${cor})"><b>${n}</b><span>${escapeHtml(rotulo)}</span></div>`).join('');
}

function explicacoesDesenharLinguagens() {
  const chips = document.getElementById('ex-chips-linguas');
  const fora = document.getElementById('ex-chips-fora');
  const tabela = document.getElementById('ex-tabela-linguas');
  const defs = document.getElementById('ex-recursos');
  if (!chips || !fora || !tabela || !defs || tabela.childElementCount) return;
  const classe = v => v === 2 ? 'ex-tem' : (v === 1 ? 'ex-parc' : 'ex-nao');
  const texto = v => v === 2 ? t('explicacoes.linguagens.tem') : (v === 1 ? t('explicacoes.linguagens.parcial') : t('explicacoes.linguagens.nao'));
  const chip = l => `<span class="ex-lg-chip">${escapeHtml(l)}</span>`;

  const total = EXPLICACOES_LINGUAS.length + EXPLICACOES_LINGUAS_FORA.length;
  chips.innerHTML = EXPLICACOES_LINGUAS.map(chip).join('');
  fora.innerHTML = EXPLICACOES_LINGUAS_FORA.map(chip).join('');
  document.getElementById('ex-n-comp').textContent = EXPLICACOES_LINGUAS.length;
  document.getElementById('ex-n-fora').textContent = EXPLICACOES_LINGUAS_FORA.length;
  const tag = document.getElementById('ex-tag-linguas');
  if (tag) tag.textContent = t('explicacoes.n_linguagens', [total]);
  _explicacoesKpis('ex-kpis-linguas', [
    [total, t('explicacoes.lg.kpi_lidas'), 'blue'],
    [EXPLICACOES_LINGUAS.length, t('explicacoes.lg.kpi_comp'), 'green'],
    [EXPLICACOES_RECURSOS.length, t('explicacoes.lg.kpi_rec'), 'purple'],
  ]);
  tabela.innerHTML = `<tr><th class="lg">${t('explicacoes.linguagens.linguagem')}</th>${EXPLICACOES_RECURSOS.map(r => `<th>${escapeHtml(r.nome)}</th>`).join('')}</tr>`
    + EXPLICACOES_LINGUAS.map(l => `<tr><td class="lgc">${escapeHtml(l)}</td>${EXPLICACOES_MATRIZ[l]
        .map(v => `<td class="${classe(v)}">${texto(v)}</td>`).join('')}</tr>`).join('');
  defs.innerHTML = EXPLICACOES_RECURSOS.map(r => {
    const ex = Object.entries(r.exemplo).map(([lg, cod]) =>
      `<div class="ex-quem ex-quem-lg"><b>${escapeHtml(lg)}</b></div><div class="ex-cod">${escapeHtml(cod)}</div>`).join('');
    return `<div class="ex-card"><h3><span class="sym">${escapeHtml(r.nome.charAt(0))}</span>${escapeHtml(r.nome)}</h3>`
      + `<p>${escapeHtml(r.def)}</p>${ex}<div class="ex-quem"><b>${escapeHtml(t('explicacoes.lg.observacao'))}</b> ${escapeHtml(r.quem)}</div></div>`;
  }).join('');

  // Busca: esconde as linhas que não batem e destaca as que batem.
  const busca = document.getElementById('ex-busca-linguas');
  if (busca && !busca.dataset.ligado) {
    busca.dataset.ligado = '1';
    busca.addEventListener('input', () => {
      const q = busca.value.trim().toLowerCase();
      const linhas = [...tabela.querySelectorAll('tr')].slice(1);
      let n = 0;
      linhas.forEach(tr => {
        const bate = !q || tr.querySelector('td.lgc').textContent.toLowerCase().includes(q);
        tr.classList.toggle('hidden', !bate);
        tr.classList.toggle('ex-destaque', !!q && bate);
        if (bate) n++;
      });
      document.getElementById('ex-conta-linguas').textContent = q ? t('explicacoes.lg.conta', [n, linhas.length]) : '';
    });
  }
}


// ── Sub-aba Não é código ─────────────────────────────────────────────────────
// A mesma tabela de Linguagens, com os Formatos especiais nas linhas e as
// partes do programa nas colunas — para se ler do mesmo jeito. Hoje todas as
// linhas são iguais: o programa trata todo formato especial da mesma forma.
// Embaixo, um cartão por parte: o que ela faz com código e com o resto.
const EXPLICACOES_FORMATOS = ['.json', '.jsonc', '.md', '.txt', '.xml', '.yml', '.yaml', '.toml', '.ini'];

// chave da parte em `explicacoes.nc.*` → 2 tem · 1 parcial ou de outro jeito · 0 não.
const EXPLICACOES_PARTES_NC = [
  ['resumo', 1], ['indice', 0], ['doc', 1], ['pastas', 2], ['detector', 1], ['embedding', 2],
];

function explicacoesDesenharNaoCodigo() {
  const tabela = document.getElementById('ex-tabela-nc');
  const defs = document.getElementById('ex-partes-nc');
  if (!tabela || !defs || tabela.childElementCount) return;
  const classe = v => v === 2 ? 'ex-tem' : (v === 1 ? 'ex-parc' : 'ex-nao');
  const texto = v => v === 2 ? t('explicacoes.linguagens.tem') : (v === 1 ? t('explicacoes.linguagens.parcial') : t('explicacoes.linguagens.nao'));
  const nome = k => t('explicacoes.nc.' + k);

  const chips = document.getElementById('ex-chips-nc');
  if (chips) chips.innerHTML = EXPLICACOES_FORMATOS.map(e => `<span class="ex-lg-chip">${escapeHtml(e)}</span>`).join('');
  const iguais = document.getElementById('ex-nc-iguais');
  if (iguais) iguais.textContent = t('explicacoes.nc.iguais', [EXPLICACOES_FORMATOS.length]);
  _explicacoesKpis('ex-kpis-nc', [
    [EXPLICACOES_FORMATOS.length, t('explicacoes.nc.kpi_formatos'), 'blue'],
    [EXPLICACOES_PARTES_NC.length, t('explicacoes.nc.kpi_partes'), 'amber'],
    [4, t('explicacoes.nc.kpi_passos'), 'purple'],
  ]);
  tabela.innerHTML = `<tr><th class="lg">${t('explicacoes.nc.formato')}</th>${EXPLICACOES_PARTES_NC.map(([k]) => `<th>${escapeHtml(nome(k))}</th>`).join('')}</tr>`
    + EXPLICACOES_FORMATOS.map(f => `<tr><td class="lgc">${escapeHtml(f)}</td>${EXPLICACOES_PARTES_NC
        .map(([, v]) => `<td class="${classe(v)}">${texto(v)}</td>`).join('')}</tr>`).join('');
  defs.innerHTML = EXPLICACOES_PARTES_NC.map(([k]) =>
    `<div class="ex-card"><h3><span class="sym">${escapeHtml(nome(k).charAt(0))}</span>${escapeHtml(nome(k))}</h3>`
    + `<p><b>${escapeHtml(t('explicacoes.nc.col_codigo'))}:</b> ${escapeHtml(t('explicacoes.nc.' + k + '_cod'))}</p>`
    + `<div class="ex-quem"><b>${escapeHtml(t('explicacoes.nc.col_nao_codigo'))}:</b> ${escapeHtml(t('explicacoes.nc.' + k + '_nc'))}</div></div>`
  ).join('');
}
