// ══════════════════════════════════════════════ TEMPLATE: aba Explicações ══
// A quinta aba da tela principal, depois de MCP: as explicações do programa num
// lugar só. Dez sub-abas; as cinco primeiras:
//
//   Como funciona   o caminho de uma pergunta e as partes do programa;
//   Automação       a mesma tela que morava em Automação › Explicações — o
//                   markup vem de `agentes/referencia-template.js`, que escreve
//                   em `#explicacoes-automacao-corpo`, e a lógica de
//                   `agentes/referencia.js`. Só mudou de lugar;
//   Linguagens      as linguagens lidas e o que cada uma tem
//                   (`explicacoes-linguagens.js`);
//   Não é código    o que o programa faz com JSON, Markdown, texto e os outros
//                   Formatos especiais — o que lê, o que documenta e como o
//                   Detector decide refazer. A tabela e os cartões vêm de
//                   `explicacoesDesenharNaoCodigo` (explicacoes-linguagens.js);
//   Como adicionar  um cartão por categoria da biblioteca; clicar abre embaixo
//                   a explicação e os prompts (`explicacoes-como-adicionar.js`,
//                   que veio de Arquivos › Como adicionar).
//
// Depois delas, as da discussão «Ícones de arquivo e de pasta» (D14, D15):
// Ciclo da Automação, Tratamento de arquivo grande, Proteção contra arquivo
// grande e IA local — só texto, montado por `_exPagina` logo abaixo — e MCP, a
// explicação do servidor que morava na aba MCP (Como funciona · Ferramentas ·
// Partes), preenchida por `mcp-explica.js` e `mcp-ferramentas.js`.
//
// Escreve no `#ptab-explicacoes` que o `index.html` criou; a lógica está em
// `explicacoes.js`. Não depende de projeto aberto.
//
// ⚠️ ESTE SCRIPT CARREGA ANTES DE `agentes/referencia-template.js`: é ele que
// cria a casa onde aquele escreve.
//
// ⚠️ AVISO: o markup é um template literal. Uma crase perdida, ainda que dentro
// de um comentário de HTML, fecha a string e derruba o programa.
// ── Construtor das páginas de texto (discussão «Ícones de arquivo e de pasta», D14)
// Ciclo da Automação, Tratamento e Proteção de arquivo grande e IA local são só
// texto em seções; cada página é uma lista de blocos, e todo texto vem de
// `t(prefixo + '.' + chave)`. Os blocos usam as classes `.ex-*` de
// `estilos/explicacoes.css`:
//   ['sec', k]                 título da seção (k) e a frase de baixo (k_sub)
//   ['fluxo', [[cor, k], …]]   caixas ligadas por seta: rótulo k_n, título k_t, texto k
//   ['fila', [[cor, k], …]]    cartões de borda colorida; o texto k traz o <b> do título
//   ['caixas', [[cor, k, nLi, comRotulo], …]]  cartões com título k_t, texto k,
//                              rótulo k_q (se comRotulo) e nLi itens k_li1…
//   ['tabela', k, nCol, nLin]  cabeçalho k_c1…, células k_r1_c1…
//   ['aviso', k] · ['nota', k] · ['cod', k] · ['html', T => '…']
// As cores são as do preview aprovado: distinguem as caixas, não são estado.
// Os textos trazem <b>, <i> e <code> de propósito: são do pacote de idiomas,
// não de quem usa, e entram como HTML.
function _exPagina(prefixo, blocos) {
  const T = k => t(prefixo + '.' + k);
  const cor = c => `style="--cor:var(--${c})"`;
  const bloco = ([tipo, a, b, c]) => {
    if (tipo === 'sec') return `<div class="ex-h">${T(a)}</div><p class="ex-sub">${T(a + '_sub')}</p>`;
    if (tipo === 'fluxo') return `<div class="ex-fluxo">${a.map(([c1, k], i) => (i ? '<div class="ex-seta-ligacao">→</div>' : '')
      + `<div class="ex-passo" ${cor(c1)}><div class="ex-rot">${T(k + '_n')}</div><h3>${T(k + '_t')}</h3><p>${T(k)}</p></div>`).join('')}</div>`;
    if (tipo === 'fila') return `<div class="ex-partes ex-fila">${a.map(([c1, k]) => `<div class="ex-parte" ${cor(c1)}><p>${T(k)}</p></div>`).join('')}</div>`;
    if (tipo === 'caixas') return `<div class="ex-partes">${a.map(([c1, k, nLi, rot]) => `<div class="ex-parte" ${cor(c1)}>`
      + (rot ? `<div class="ex-rot">${T(k + '_q')}</div>` : '') + `<h3>${T(k + '_t')}</h3><p>${T(k)}</p>`
      + (nLi ? `<ul class="ex-lista">${Array.from({ length: nLi }, (_, i) => `<li>${T(k + '_li' + (i + 1))}</li>`).join('')}</ul>` : '')
      + '</div>').join('')}</div>`;
    if (tipo === 'tabela') {
      const n = Array.from({ length: b }, (_, i) => i + 1);
      return `<div class="ex-scroll"><table class="ex-tabela"><thead><tr>${n.map(i => `<th>${T(a + '_c' + i)}</th>`).join('')}</tr></thead><tbody>`
        + Array.from({ length: c }, (_, r) => `<tr>${n.map(i => `<td>${T(a + '_r' + (r + 1) + '_c' + i)}</td>`).join('')}</tr>`).join('')
        + '</tbody></table></div>';
    }
    if (tipo === 'aviso') return `<div class="ex-aviso">${T(a)}</div>`;
    if (tipo === 'nota') return `<div class="ex-nota">${T(a)}</div>`;
    if (tipo === 'cod') return `<div class="ex-cod-bloco">${T(a)}</div>`;
    if (tipo === 'html') return a(T);
    return '';
  };
  return `<div class="ex-rolagem"><div class="ex-hero"><div><h2>${T('titulo')}</h2><p>${T('intro')}</p></div></div>`
    + blocos.map(bloco).join('') + '</div>';
}

// Barra de uma medida (Proteção › Por que tokens; IA local › paralelismo).
function _exBarra(rotulo, valor, largura, corCss) {
  return `<div class="ex-barra-l"><span>${rotulo}</span><span>${valor}</span></div>`
    + `<div class="ex-barra"><i style="width:${largura}%;background:${corCss}"></i></div>`;
}

// Caixas numeradas sem rótulo (Tratamento › Como o arquivo é cortado e Quem lê o quê).
function _exPassosNumerados(T, prefixo, numeros) {
  const cores = ['blue', 'green', 'amber', 'purple'];
  return `<div class="ex-fluxo">${numeros.map((n, i) => (i ? '<div class="ex-seta-ligacao">→</div>' : '')
    + `<div class="ex-passo" style="--cor:var(--${cores[i]})"><div class="n">${n}</div><h3>${T(prefixo + (i + 1) + '_t')}</h3><p>${T(prefixo + (i + 1))}</p></div>`).join('')}</div>`;
}

const _EX_CICLO = ['explicacoes.ciclo', [
  ['sec', 'caminho'], ['fluxo', [['blue', 'm1'], ['green', 'm2'], ['amber', 'm3']]],
  ['sec', 'filas'], ['fila', [['blue', 'f1'], ['purple', 'f2'], ['red', 'f3']]],
  ['sec', 'espera'], ['fluxo', [['purple', 'e1'], ['green', 'e2'], ['amber', 'e3']]],
  ['sec', 'parar'], ['tabela', 'pr', 2, 3], ['aviso', 'aviso_parar'],
  ['sec', 'classifica'], ['fila', [['blue', 'k1'], ['green', 'k2'], ['amber', 'k3'], ['red', 'k4'], ['purple', 'k5'], ['blue', 'k6']]],
  ['sec', 'exemplo'], ['fila', [['blue', 'x1'], ['green', 'x2'], ['amber', 'x3'], ['purple', 'x4'], ['purple', 'x5'], ['red', 'x6']]],
  ['sec', 'tela'], ['fila', [['blue', 'v1'], ['green', 'v2'], ['amber', 'v3'], ['red', 'v4']]],
]];

const _EX_ARQUIVO_GRANDE = ['explicacoes.arquivo_grande', [
  ['sec', 'orcamento'],
  ['html', T => `<div class="ex-pergunta">${T('pergunta')}</div>`],
  ['caixas', [['green', 'sim'], ['amber', 'nao']]],
  ['sec', 'exemplo'],
  ['html', T => `<div class="ex-papeis">${[1, 2, 3].map(g => `<div class="ex-grupo-papeis"><div class="ex-rot">${t('explicacoes.arquivo_grande.costura_n', [g, g * 4 - 3, g * 4])}</div>`
    + `<div class="ex-mini">${[0, 1, 2, 3].map(i => `<span>${g * 4 - 3 + i}</span>`).join('')}</div></div>`).join('')}</div>`
    + `<div class="ex-setas">↓ ↓ ↓</div><div class="ex-aviso ex-final">${T('final')}</div>`],
  ['nota', 'nota_rodadas'],
  ['sec', 'corte'], ['html', T => _exPassosNumerados(T, 'c', [1, 2, 3, 4])],
  ['cod', 'divisao'], ['nota', 'nota_conta'], ['aviso', 'aviso_limite'],
  ['sec', 'quem'], ['html', T => _exPassosNumerados(T, 'q', ['P1', 'C', '≥2', '✓'])],
  ['sec', 'lugares'], ['tabela', 'lg', 3, 2], ['aviso', 'aviso_para'],
]];

const _EX_PROTECAO = ['explicacoes.protecao', [
  ['sec', 'portoes'], ['fluxo', [['blue', 'p1'], ['green', 'p2'], ['amber', 'p3']]],
  ['html', T => `<div class="ex-partes ex-fila"><div class="ex-parte" style="--cor:var(--green)"><p>${T('ok')}</p></div><div class="ex-parte" style="--cor:var(--red)"><p>${T('fora')}</p></div></div>`],
  ['sec', 'tokens'],
  ['html', T => `<div class="ex-medidas">${_exBarra(T('barra_car'), T('barra_car_v'), 100, 'var(--blue)')}${_exBarra(T('barra_tok'), T('barra_tok_v'), 24, 'var(--green)')}</div>`],
  ['nota', 'barra_nota'],
  ['sec', 'tetos'], ['fila', [['blue', 't1'], ['green', 't2'], ['amber', 't3']]],
  ['sec', 'dividir'], ['tabela', 'dv', 2, 2], ['aviso', 'aviso_onde'],
  ['sec', 'passo'], ['fila', [['blue', 's1'], ['green', 's2'], ['amber', 's3']]], ['aviso', 'aviso_nao_cabe'],
  ['sec', 'janela'], ['fila', [['blue', 'j1'], ['red', 'j2'], ['green', 'j3']]],
  ['sec', 'resultado'], ['fila', [['blue', 'r1'], ['green', 'r2'], ['amber', 'r3']]],
]];

const _EX_IA_LOCAL = ['explicacoes.ia_local', [
  ['sec', 'pistas'], ['caixas', [['green', 'emb', 3, true], ['purple', 'txt', 3, true]]],
  ['sec', 'quem'], ['fila', [['green', 'quem_on'], ['amber', 'quem_off']]],
  ['sec', 'janela'],
  ['html', T => `<div class="ex-medidas"><div class="ex-barra-l"><span>${T('jan_rot')}</span><span>100%</span></div>`
    + `<div class="ex-barra"><i style="width:70%;background:rgba(var(--blue-rgb),.55)"></i></div>`
    + `<div class="ex-barra-l"><span>${T('jan_teto')}</span><span>${T('jan_passa')}</span></div></div>`],
  ['nota', 'jan_nota'],
  ['sec', 'uma'], ['fila', [['purple', 'u1'], ['blue', 'u2'], ['green', 'u3'], ['amber', 'u4']]], ['nota', 'uma_nota'],
  ['aviso', 'aviso_lm'],
  ['sec', 'acha'], ['fila', [['blue', 'a1'], ['green', 'a2'], ['amber', 'a3'], ['purple', 'a4']]],
  ['sec', 'paralelo'],
  ['html', T => `<div class="ex-medidas">${_exBarra(T('p1_r'), T('p1'), 25, 'rgba(var(--blue-rgb),.55)')}${_exBarra(T('p4_r'), T('p4'), 100, 'rgba(var(--purple-rgb),.55)')}</div>`],
  ['nota', 'paralelo_nota'],
  ['sec', 'dentro'], ['caixas', [['green', 'in', 0, true], ['blue', 'out', 0, true]]], ['nota', 'dentro_nota'],
  ['aviso', 'dica'],
]];

document.getElementById('ptab-explicacoes').innerHTML = `
  <div class="agentes-subtabs-bar" id="explicacoes-subtabs" data-taborder-group="explicacoes_subtabs" data-taborder-label="${t('tab.order.sub_abas_de_explicacoes')}" data-taborder-parent="ptab-explicacoes">
    <button class="agentes-subtab-btn active" data-asubtab="explicacoes-como-funciona">${t('explicacoes.como_funciona')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-automacao">${t('comum.automacao')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-linguagens">${t('comum.linguagens')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-nao-codigo">${t('explicacoes.nc.aba')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-como-adicionar">${t('explicacoes.como_adicionar')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-ciclo-automacao">${t('explicacoes.ciclo.aba')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-arquivo-grande">${t('explicacoes.arquivo_grande.aba')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-protecao-arquivo-grande">${t('explicacoes.protecao.aba')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-ia-local">${t('explicacoes.ia_local.aba')}</button>
    <button class="agentes-subtab-btn" data-asubtab="explicacoes-mcp">${t('explicacoes.mcp.aba')}</button>
  </div>

  <div id="explicacoes-como-funciona" class="agentes-subtab-content active">
    <div class="ex-rolagem">
      <div class="ex-hero"><div><h2>${t('explicacoes.como_o_programa_funciona')}</h2><p>${t('explicacoes.cf.intro')}</p></div><span class="ex-tag">${t('explicacoes.visao_geral')}</span></div>
      <div class="ex-frase">${t('explicacoes.em_uma_frase_o_programa')}</div>

      <div class="ex-h">${t('explicacoes.o_caminho_de_uma_pergunta')}</div>
      <p class="ex-sub">${t('explicacoes.cf.caminho_sub')}</p>
      <div class="ex-fluxo">
        <div class="ex-passo" style="--cor:#8b7bff"><span class="fita">${t('explicacoes.fita.comeco')}</span><div class="n">1</div><h3>${t('explicacoes.voce_pergunta')}</h3><div class="ex-exemplo-pergunta">${t('explicacoes.onde_e_gravado_o_log')}</div><p>${t('explicacoes.cf.p1')}</p><ul class="ex-lista"><li>${t('explicacoes.cf.p1_li1')}</li><li>${t('explicacoes.cf.p1_li2')}</li></ul></div>
        <div class="ex-seta-ligacao">→</div>
        <div class="ex-passo" style="--cor:#3ee0a6"><span class="fita">${t('explicacoes.fita.assistente')}</span><div class="n">2</div><h3>${t('explicacoes.o_assistente_chama_o_mcp')}</h3><p>${t('explicacoes.cf.p2')}</p><ul class="ex-lista"><li>${t('explicacoes.cf.p2_li1')}</li><li>${t('explicacoes.cf.p2_li2')}</li></ul></div>
        <div class="ex-seta-ligacao">→</div>
        <div class="ex-passo" style="--cor:#ffc14d"><span class="fita">${t('explicacoes.fita.mapa')}</span><div class="n">3</div><h3>${t('explicacoes.o_mcp_le_o_mapa')}</h3><p>${t('explicacoes.cf.p3')}</p><ul class="ex-lista"><li>${t('explicacoes.cf.p3_li1')}</li><li>${t('explicacoes.cf.p3_li2')}</li></ul></div>
        <div class="ex-seta-ligacao">→</div>
        <div class="ex-passo" style="--cor:#ff6b9d"><span class="fita">${t('explicacoes.fita.resposta')}</span><div class="n">4</div><h3>${t('explicacoes.resposta_com_arquivo_e_linha')}</h3><p>${t('explicacoes.cf.p4')}</p><ul class="ex-lista"><li>${t('explicacoes.cf.p4_li1')}</li><li>${t('explicacoes.cf.p4_li2')}</li></ul></div>
      </div>
      <div class="ex-nota">${t('explicacoes.cf.nota')}</div>

      <div class="ex-h">${t('explicacoes.as_partes_do_programa')}</div>
      <p class="ex-sub">${t('explicacoes.cf.partes_sub')}</p>
      <div class="ex-partes">${[
          ['#8b7bff', '📁', t('comum.projetos'), 'projetos'], ['#3ee0a6', '🧩', t('comum.arquivos'), 'arquivos'],
          ['#ffc14d', '⚙️', t('comum.configuracoes'), 'config'], ['#ff6b9d', '🔌', 'MCP', 'mcp'],
          ['#60a5fa', '📖', t('explicacoes.explicacoes'), 'explicacoes'],
        ].map(([c, ic, nome, k]) => `<div class="ex-parte" style="--cor:${c}"><div class="ic">${ic}</div><h3>${nome}</h3><p>${t('explicacoes.cf.' + k)}</p>`
          + `<div class="ex-fala"><b>${t('explicacoes.cf.recebe')}</b> ${t('explicacoes.cf.' + k + '_r')} · <b>${t('explicacoes.cf.entrega')}</b> ${t('explicacoes.cf.' + k + '_e')}</div></div>`).join('')}
      </div>
    </div>
  </div>

  <div id="explicacoes-automacao" class="agentes-subtab-content hidden">
    <div id="explicacoes-automacao-corpo" class="ex-automacao"></div>
  </div>

  <div id="explicacoes-linguagens" class="agentes-subtab-content hidden">
    <div class="ex-rolagem">
      <div class="ex-hero"><div><h2>${t('explicacoes.o_que_muda_entre_linguagens')}</h2><p>${t('explicacoes.as_linguagens_que_o_programa')}</p></div><span class="ex-tag" id="ex-tag-linguas"></span></div>
      <div class="ex-kpis" id="ex-kpis-linguas"></div>

      <div class="ex-h">${t('explicacoes.as_linguagens_lidas')}</div>
      <p class="ex-sub">${t('explicacoes.lg.grupos_sub')}</p>
      <div class="ex-partes">
        <div class="ex-parte" style="--cor:var(--green)"><h3>${t('explicacoes.lg.na_comp')} <span class="ex-conta" id="ex-n-comp"></span></h3><div class="ex-cab-linguas" id="ex-chips-linguas"></div></div>
        <div class="ex-parte" style="--cor:var(--purple)"><h3>${t('explicacoes.lg.fora_comp')} <span class="ex-conta" id="ex-n-fora"></span></h3><div class="ex-cab-linguas" id="ex-chips-fora"></div>
          <p>${t('explicacoes.lg.motivo_html')}</p><p>${t('explicacoes.lg.motivo_vue')}</p></div>
      </div>
      <div class="ex-nota">${t('explicacoes.html_e_css_tambem_sao')}</div>

      <div class="ex-h">${t('explicacoes.comparacao')}</div>
      <p class="ex-sub">${t('explicacoes.lg.comp_sub')}</p>
      <div class="ex-como-ler"><b>${t('explicacoes.lg.como_ler')}</b><span>${t('explicacoes.lg.como_ler_t')}</span><b>${t('explicacoes.lg.exemplo')}</b><span>${t('explicacoes.lg.exemplo_t')}</span></div>
      <div class="ex-busca"><input type="text" id="ex-busca-linguas" placeholder="${t('explicacoes.lg.busca')}"><span id="ex-conta-linguas"></span></div>
      <div class="ex-scroll"><table class="ex-heat" id="ex-tabela-linguas"></table></div>
      <div class="ex-leg">
        <span><i class="ex-leg-tem"></i>${t('explicacoes.linguagens.tem')}</span>
        <span><i class="ex-leg-parc"></i>${t('explicacoes.linguagens.parcial')}</span>
        <span><i class="ex-leg-nao"></i>${t('explicacoes.linguagens.nao')}</span>
      </div>

      <div class="ex-h">${t('explicacoes.o_que_e_cada_recurso')}</div>
      <p class="ex-sub">${t('explicacoes.lg.recursos_sub')}</p>
      <div class="ex-def" id="ex-recursos"></div>
      <div class="ex-nota">${t('explicacoes.tabela_de_referencia_geral_o')}</div>
    </div>
  </div>

  <div id="explicacoes-nao-codigo" class="agentes-subtab-content hidden">
    <div class="ex-rolagem">
      <div class="ex-hero"><div><h2>${t('explicacoes.nc.titulo')}</h2><p>${t('explicacoes.nc.intro')}</p></div><span class="ex-tag">${t('explicacoes.nc.tag')}</span></div>
      <div class="ex-kpis" id="ex-kpis-nc"></div>

      <div class="ex-h">${t('explicacoes.nc.quais_sao')}</div>
      <p class="ex-sub">${t('explicacoes.nc.quais_sub')}</p>
      <div class="ex-cab-linguas" id="ex-chips-nc"></div>
      <div class="ex-como-ler"><b>${t('explicacoes.nc.fora_t')}</b><span>${t('explicacoes.nc.fora')}</span><b>${t('explicacoes.nc.iguais_t')}</b><span id="ex-nc-iguais"></span></div>

      <div class="ex-h">${t('explicacoes.nc.o_que_cada_parte_faz')}</div>
      <p class="ex-sub">${t('explicacoes.nc.partes_sub')}</p>
      <div class="ex-def" id="ex-partes-nc"></div>

      <div class="ex-h">${t('explicacoes.nc.matriz')}</div>
      <p class="ex-sub">${t('explicacoes.nc.matriz_sub')}</p>
      <div class="ex-scroll"><table class="ex-heat" id="ex-tabela-nc"></table></div>
      <div class="ex-leg">
        <span><i class="ex-leg-tem"></i>${t('explicacoes.linguagens.tem')}</span>
        <span><i class="ex-leg-parc"></i>${t('explicacoes.linguagens.parcial')}</span>
        <span><i class="ex-leg-nao"></i>${t('explicacoes.linguagens.nao')}</span>
      </div>

      <div class="ex-h">${t('explicacoes.nc.ex')}</div>
      <p class="ex-sub">${t('explicacoes.nc.ex_sub')}</p>
      <div class="ex-partes">${[['1', 92, 'nao-refaz'], ['2', 71, 'refaz']].map(([n, pos, cls]) =>
        `<div class="ex-parte" style="--cor:var(--${cls === 'refaz' ? 'red' : 'green'})"><h3>${t('explicacoes.nc.caso' + n + '_t')}</h3><p>${t('explicacoes.nc.caso' + n)}</p>`
        + `<div class="ex-trilho"><i class="ex-trilho-limiar" style="left:90%"></i><i class="ex-trilho-marca" style="left:${pos}%"></i></div>`
        + `<div class="ex-escala"><span>0,0</span><span>${t('explicacoes.nc.limiar')}</span><span>${t('explicacoes.nc.igual')}</span></div>`
        + `<div class="ex-veredito ex-${cls}">${t('explicacoes.nc.caso' + n + '_v')}</div></div>`).join('')}</div>
      <div class="ex-nota">${t('explicacoes.nc.porque_nao_porcentagem')}</div>

      <div class="ex-h">${t('explicacoes.nc.quando_refaz')}</div>
      <p class="ex-sub">${t('explicacoes.nc.quando_sub')}</p>
      <div class="ex-fluxo">
        <div class="ex-passo" style="--cor:#8b7bff"><div class="n">1</div><h3>${t('explicacoes.nc.passo1_t')}</h3><p>${t('explicacoes.nc.passo1')}</p></div>
        <div class="ex-seta-ligacao">→</div>
        <div class="ex-passo" style="--cor:#3ee0a6"><div class="n">2</div><h3>${t('explicacoes.nc.passo2_t')}</h3><p>${t('explicacoes.nc.passo2')}</p></div>
        <div class="ex-seta-ligacao">→</div>
        <div class="ex-passo" style="--cor:#ffc14d"><div class="n">3</div><h3>${t('explicacoes.nc.passo3_t')}</h3><p>${t('explicacoes.nc.passo3')}</p></div>
        <div class="ex-seta-ligacao">→</div>
        <div class="ex-passo" style="--cor:#ff6b9d"><div class="n">4</div><h3>${t('explicacoes.nc.passo4_t')}</h3><p>${t('explicacoes.nc.passo4')}</p></div>
      </div>
      <div class="ex-nota">${t('explicacoes.nc.na_duvida')}</div>
    </div>
  </div>

  <div id="explicacoes-como-adicionar" class="agentes-subtab-content hidden">
    <div class="ex-rolagem">
      <div class="ex-hero"><div><h2>${t('explicacoes.como_adicionar')}</h2><p>${t('explicacoes.o_que_pode_ser_adicionado')}</p></div><span class="ex-tag">${t('explicacoes.tag')}</span></div>
      <div class="ex-def" id="explicacoes-como-adicionar-corpo"></div>
    </div>
  </div>
  <div id="explicacoes-ciclo-automacao" class="agentes-subtab-content hidden">${_exPagina(..._EX_CICLO)}</div>
  <div id="explicacoes-arquivo-grande" class="agentes-subtab-content hidden">${_exPagina(..._EX_ARQUIVO_GRANDE)}</div>
  <div id="explicacoes-protecao-arquivo-grande" class="agentes-subtab-content hidden">${_exPagina(..._EX_PROTECAO)}</div>
  <div id="explicacoes-ia-local" class="agentes-subtab-content hidden">${_exPagina(..._EX_IA_LOCAL)}</div>

  <div id="explicacoes-mcp" class="agentes-subtab-content hidden">
    <div class="ex-rolagem mcpx-escopo">
      <div class="mapa-toggle" id="explicacoes-mcp-toggle">
        <button class="mapa-toggle-btn active" type="button" data-exmcp="funciona">${t('mcp.como_funciona')}</button>
        <button class="mapa-toggle-btn" type="button" data-exmcp="ferramentas">${t('comum.ferramentas')}</button>
        <button class="mapa-toggle-btn" type="button" data-exmcp="partes">${t('mcp.partes')}</button>
      </div>
      <div id="mcp-funciona"></div>
      <div id="mcp-ferramentas" class="hidden"></div>
      <div id="mcp-partes" class="hidden"></div>
    </div>
  </div>
`;
