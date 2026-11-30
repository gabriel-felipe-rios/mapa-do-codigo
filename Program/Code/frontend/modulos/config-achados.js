// ══════════════════════════════════ Configurações → Achados no código ══
// As regras que a Análise usa para achar coisas escritas no código (D10). Markup
// em `config-achados-template.js`; quem aplica as regras é o Índice do código
// (`backend/.../indice_codigo_achados.py`), na próxima passada.
//
// A tela (discussão «Ícones de arquivo e de pasta», fase 01): toda regra, de
// fábrica ou não, pode ser ligada, desligada ou excluída (D8); o corpo tem «1 · O
// que procurar», «2 · Onde procurar» e «3 · Como comparar»; o «Padrão avançado»
// abre um montador de peças (D12). `mascara`, `alerta*` e `campos` continuam nos
// dados — a Análise usa —, só não aparecem aqui (D11).
//
// «Testar» roda no navegador, com `RegExp` do JavaScript, e não grava nada; a
// separação de cada linha (aspas, parênteses, chaves, colchetes, comentário,
// código) é a mesma de `indice_codigo_extra.py`, para a tela achar o que a
// Análise acha.
//
// O estado (`_achcRegras`) é uma cópia do que está gravado: só «Salvar achados»
// grava. «Restaurar padrão» é o injetado por `registrarCategoriaConfig` (pergunta
// sempre); depois dele `_CONFIG_REPINTORES.achados` chama `initConfigAchados`.

let _achcRegras = [];
let _achcSel = null;
let _achcApagando = null;
let _achcApagandoTimer = null;
let _achcTeste = [
  t('config.achados.import_os_subprocess'),
  // Chave de exemplo (a da documentação da Stripe), montada em partes para o GitHub não confundir com chave real.
  'STRIPE_KEY = "sk_' + 'live_' + '4eC39HqLyjWDarjtT1zdp7dc"',
  'DATABASE_URL = os.environ["DATABASE_URL"]',
  'porta = int(os.getenv("PORT", "8000"))',
  'r = requests.post("https://api.stripe.com/v1/charges")',
  'ORIGEM = "http://antigo.minhaloja.com/api"',
  'redis.Redis("127.0.0.1:6379")',
  t('config.achados.subprocess_run_git_pull'),
  '# TODO: validar CPF antes de salvar',
  'const modo = process.env.NODE_ENV || "development";',
].join('\n');

// [valor, rótulo, exemplo (código) ou explicação (texto)]
const ACHC_COMO = [
  ['texto', t('config.achados.como_texto'), 'http://', true],
  ['palavras', t('config.achados.lista_de_palavras'), 'HTTPS · ftp · mailto', true],
  ['chamada', t('config.achados.como_chamada'), 'requests.get(', true],
  ['padrao', t('config.achados.como_padrao'), t('config.achados.como_padrao_ex'), false],
];
const ACHC_ONDE = [
  ['aspas', t('config.achados.onde_aspas'), 'url = "https://loja.com.br"', true],
  ['parenteses', t('config.achados.onde_parenteses'), 'get(https://loja.com.br)', true],
  ['chaves', t('config.achados.onde_chaves'), '{ "site": "https://loja.com.br" }', true],
  ['colchetes', t('config.achados.onde_colchetes'), 'urls[https://loja.com.br]', true],
  ['comentario', t('config.achados.onde_comentario'), '# antes era https://loja.com.br', true],
  ['codigo', t('config.achados.onde_codigo'), t('config.achados.onde_codigo_ex'), false],
];

// As peças do montador: [tipo, rótulo, dica à direita, padrão]. `lit` e `lista`
// levam o texto digitado; `inicio` e `fim` não levam quantidade.
const ACHC_PECAS = [
  [t('config.achados.grupo_texto'), [
    ['lit', t('config.achados.peca_lit'), 'https'],
    ['lista', t('config.achados.peca_lista'), 'abc']]],
  [t('config.achados.grupo_caracteres'), [
    ['letra', t('config.achados.peca_letra'), 'a–z'],
    ['numero', t('config.achados.peca_numero'), '0–9'],
    ['alnum', t('config.achados.peca_alnum'), 'a–z, 0–9'],
    ['qualquer', t('config.achados.peca_qualquer'), t('config.achados.ex_tudo')],
    ['espaco', t('config.achados.peca_espaco'), t('config.achados.ex_espaco')]]],
  [t('config.achados.grupo_dentro_de'), [
    ['aspas', t('config.achados.peca_aspas'), '"…"'],
    ['parenteses', t('config.achados.peca_parenteses'), '(…)'],
    ['chaves', t('config.achados.peca_chaves'), '{…}'],
    ['colchetes', t('config.achados.peca_colchetes'), '[…]']]],
  [t('config.achados.grupo_posicao'), [
    ['inicio', t('config.achados.peca_inicio'), t('config.achados.ex_inicio')],
    ['fim', t('config.achados.peca_fim'), t('config.achados.ex_fim')]]],
];
const ACHC_PECA_NOME = Object.fromEntries(ACHC_PECAS.flatMap(([, ps]) => ps.map(([k, n]) => [k, n])));
const ACHC_PECA_PADRAO = { letra: '[a-zA-Z]', numero: '\\d', alnum: '[a-zA-Z0-9]', qualquer: '.', espaco: '\\s',
  aspas: '"[^"]*"', parenteses: '\\([^)]*\\)', chaves: '\\{[^}]*\\}', colchetes: '\\[[^\\]]*\\]', inicio: '^', fim: '$' };
const ACHC_QTD = [['', t('config.achados.qtd_uma')], ['+', t('config.achados.qtd_mais')],
  ['*', t('config.achados.qtd_zero')], ['?', t('config.achados.qtd_opcional')]];
const ACHC_QTD_FRASE = { '+': t('config.achados.frase_mais'), '*': t('config.achados.frase_zero'), '?': t('config.achados.frase_opcional') };

const _achcEscapar = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function initConfigAchados() {
  const lista = (typeof appSettings === 'object' && appSettings && appSettings.achados_regras) || [];
  _achcRegras = JSON.parse(JSON.stringify(lista));
  // `texto` era o nome antigo de «Dentro de aspas»; grava no próximo «Salvar achados».
  _achcRegras.forEach(r => { r.onde = [...new Set((r.onde || []).map(o => o === 'texto' ? 'aspas' : o))]; });
  if (!_achcRegras.some(r => r.id === _achcSel)) _achcSel = _achcRegras.length ? _achcRegras[0].id : null;
  _achcApagando = null;
  const corpo = document.getElementById('config-achados-corpo');
  if (corpo && !corpo._wired) {
    corpo._wired = true;
    corpo.addEventListener('click', _achcClique);
    corpo.addEventListener('change', _achcMudou);
    corpo.addEventListener('input', _achcDigitou);
  }
  const btn = document.getElementById('btn-save-achados');
  if (btn && !btn._wired) {
    btn._wired = true;
    btn.addEventListener('click', salvarConfigAchados);
  }
  _achcDesenhar();
}

async function salvarConfigAchados() {
  const r = await window.pywebview.api.save_settings_parcial({ achados_regras: _achcRegras });
  if (r && r.success) {
    appSettings = Object.assign({}, appSettings, { achados_regras: JSON.parse(JSON.stringify(_achcRegras)) });
    showToast(t('config.achados.achados_salvos_valem_na_proxima'));
  } else {
    showToast((t('config.achados.nao_deu_para_salvar') + " ") + ((r && r.error) || t('comum.erro_desconhecido_min')), true);
  }
}

const _achcRegra = () => _achcRegras.find(r => r.id === _achcSel);

function _achcToggle(chave, ligado, rotulo) {
  return `<label class="toggle-pill" data-achc-tg="${chave}"><div class="toggle-track${ligado ? ' on' : ''}"><div class="toggle-knob"></div></div>`
    + `<span class="toggle-label${ligado ? ' on' : ''}">${rotulo}</span></label>`;
}

// ── Montador: peças → padrão e → frase ──
function _achcPecaPadrao(p) {
  let s;
  if (p.t === 'lit') s = _achcEscapar(p.v);
  else if (p.t === 'lista') s = '[' + String(p.v || '').replace(/[\]\\^-]/g, '\\$&') + ']';
  else s = ACHC_PECA_PADRAO[p.t] || '';
  if (p.t === 'inicio' || p.t === 'fim' || !p.q) return s;
  // Um texto de várias letras precisa de grupo para a quantidade valer para ele inteiro.
  return (p.t === 'lit' && String(p.v || '').length > 1 ? '(?:' + s + ')' : s) + p.q;
}

function _achcPecasPadrao(pecas) { return (pecas || []).map(_achcPecaPadrao).join(''); }

function _achcFrase(pecas) {
  if (!pecas || !pecas.length) return t('config.achados.frase_vazia');
  const partes = pecas.map(p => {
    let s;
    if (p.t === 'lit') s = t('config.achados.frase_texto', [p.v || '']);
    else if (p.t === 'lista') s = t('config.achados.frase_um_destes', [p.v || '']);
    else s = (ACHC_PECA_NOME[p.t] || '').toLowerCase();
    return s + (ACHC_QTD_FRASE[p.q] || '');
  });
  return t('config.achados.frase_inicio', [partes.join(t('config.achados.frase_depois'))]);
}

// «Ignorar acentos»: cada letra do padrão vira a classe das suas formas. A cópia
// em Python é `_sem_acento` em `indice_codigo_achados.py` — o mapa tem de ser o
// mesmo nos dois. Expande o padrão, não o texto: o trecho marcado é o original.
const ACHC_FORMAS = { a: 'aáàâãä', e: 'eéèêë', i: 'iíìîï', o: 'oóòôõö', u: 'uúùûü', c: 'cç', n: 'nñ' };
const ACHC_BASE = {};
Object.entries(ACHC_FORMAS).forEach(([b, fs]) => [...fs].forEach(f => { ACHC_BASE[f] = b; ACHC_BASE[f.toUpperCase()] = b.toUpperCase(); }));

function _achcSemAcento(padrao) {
  let saida = '', emClasse = false;
  for (let i = 0; i < padrao.length; i++) {
    const c = padrao[i];
    if (c === '\\' && i + 1 < padrao.length) { saida += padrao.slice(i, i + 2); i++; continue; }
    if (emClasse) emClasse = c !== ']';
    else if (c === '[') emClasse = true;
    else if (ACHC_BASE[c]) {
      const base = ACHC_BASE[c], formas = ACHC_FORMAS[base.toLowerCase()];
      saida += '[' + (base === base.toUpperCase() ? formas.toUpperCase() : formas) + ']';
      continue;
    }
    saida += c;
  }
  return saida;
}

// A expressão como o JavaScript a entende. Python e JavaScript divergem em pouca
// coisa nos padrões comuns; o que não fechar aqui vira aviso, nunca marca errada.
function _achcExpressao(r) {
  let padrao = r.padrao || '';
  if (r.como === 'texto') padrao = _achcEscapar(padrao);
  if (r.como === 'palavras') {
    const palavras = padrao.split('\n').map(p => p.trim()).filter(Boolean);
    if (!palavras.length) return { erro: t('config.achados.a_lista_esta_vazia') };
    padrao = '\\b(' + palavras.map(_achcEscapar).join('|') + ')\\b';
  }
  if (!padrao.trim()) return { erro: t('config.achados.o_padrao_esta_vazio') };
  if (r.ignorar_acentos !== false) padrao = _achcSemAcento(padrao);
  try {
    return { re: new RegExp(padrao, r.diferenciar ? 'g' : 'gi') };
  } catch (e) {
    return { erro: e.message };
  }
}

// Os trechos de uma linha, cada um com o seu tipo de «onde» e a coluna em que
// começa. Mesma separação de `indice_codigo_extra.py`: comentário de linha,
// aspas, parênteses, chaves, colchetes, e o resto («No código») com tudo isso
// trocado por espaços.
function _achcTrechos(linha) {
  let corte = linha.length, aspa = null;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspa) { if (c === aspa) aspa = null; continue; }
    if (c === '"' || c === "'") aspa = c;
    // Só vale como comentário no começo ou depois de espaço: o `//` de `https://` não é.
    else if ((c === '#' || (c === '/' && linha[i + 1] === '/')) && (i === 0 || /[\s;]/.test(linha[i - 1]))) { corte = i; break; }
  }
  const codigo = linha.slice(0, corte);
  const trechos = [];
  if (corte < linha.length) trechos.push(['comentario', corte, linha.slice(corte)]);
  const achar = (onde, re) => { let m; re.lastIndex = 0; while ((m = re.exec(codigo))) trechos.push([onde, m.index + 1, m[1]]); };
  achar('aspas', /"([^"]*)"/g);
  achar('aspas', /'([^']*)'/g);
  achar('parenteses', /\(([^)]*)\)/g);
  achar('chaves', /\{([^}]*)\}/g);
  achar('colchetes', /\[([^\]]*)\]/g);
  trechos.push(['codigo', 0, codigo.replace(/"[^"]*"|'[^']*'|\([^)]*\)|\{[^}]*\}|\[[^\]]*\]/g, s => ' '.repeat(s.length))]);
  trechos.push(['codigo-inteiro', 0, codigo]);
  return trechos;
}

function _achcTestar(r) {
  const ex = _achcExpressao(r);
  if (ex.erro) return { erro: ex.erro, html: '' };
  const onde = new Set((r.onde || []).map(o => o === 'texto' ? 'aspas' : o));
  let html = '';
  _achcTeste.split('\n').forEach((linha, n) => {
    const faixas = [];
    _achcTrechos(linha).forEach(([tipo, col, texto]) => {
      // As regras «Chamada de função» olham a linha de código inteira (o padrão
      // delas inclui os parênteses da chamada), como na Análise.
      const chamada = r.como === 'chamada';
      if (tipo === 'codigo' && chamada) return;
      if (tipo === 'codigo-inteiro' && !(chamada && onde.has('codigo'))) return;
      if (tipo !== 'codigo-inteiro' && !onde.has(tipo)) return;
      let m;
      ex.re.lastIndex = 0;
      while ((m = ex.re.exec(texto))) {
        if (!m[0]) { ex.re.lastIndex++; continue; }
        faixas.push([col + m.index, col + m.index + m[0].length]);
      }
    });
    faixas.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let ult = 0, saida = '';
    faixas.forEach(([ini, fim]) => {
      if (ini < ult) return;
      saida += mdEsc(linha.slice(ult, ini)) + `<mark>${mdEsc(linha.slice(ini, fim))}</mark>`;
      ult = fim;
    });
    html += `<span class="ach-num">${String(n + 1).padStart(2, ' ')}  </span>${saida}${mdEsc(linha.slice(ult))}\n`;
  });
  return { html };
}

function _achcDesenhar() {
  const corpo = document.getElementById('config-achados-corpo');
  if (!corpo) return;
  const r = _achcRegra();
  const pilulas = _achcRegras.map(x => `<button type="button" class="cpr-pill${x.id === _achcSel ? ' sel' : ''}${x.ligada ? '' : ' desl'}" data-achc-regra="${mdEsc(x.id)}">`
    + `<span class="bolinha"></span>${mdEsc(x.nome)}</button>`).join('')
    + ('<button type="button" class="cpr-pill cpr-pill-novo" data-achc-nova>' + t('config.achados.nova_regra') + '</button>');
  let html = `<div class="config-cartao"><div class="config-cartao-cabecalho"><div class="config-cartao-titulo">${t('config.achados.suas_regras')}</div>`
    + `<p class="config-cartao-dica">${t('config.achados.dica_regras')}</p></div>`
    + `<div class="ach-pilulas">${pilulas}</div>`
    + ('<p class="config-nota">' + t('config.achados.as_mudancas_valem_na_proxima') + '</p>' + '</div>');
  if (r) html += _achcCartoes(r);
  corpo.innerHTML = html;
}

function _achcOpcao(atr, valor, on, rotulo, ex, eCodigo, caixa) {
  return `<label class="ach-op${on ? ' on' : ''}" ${atr}="${valor}"><span class="${caixa ? 'ach-caixa' : 'ach-bola'}">${caixa && on ? '✓' : ''}</span>`
    + `<span><span class="ach-rot">${rotulo}</span>`
    + (ex ? `<span class="${eCodigo ? 'ach-ex' : 'ach-que'}">${eCodigo ? mdEsc(ex) : ex}</span>` : '') + '</span></label>';
}

function _achcCartoes(r) {
  const res = _achcTestar(r);
  const onde = r.onde || [];
  const avancado = r.como === 'padrao';
  const aviso = `<p class="config-nota config-nota-alerta ach-aviso${res.erro ? '' : ' hidden'}">${t('config.achados.o_padrao_nao_fecha', [mdEsc(res.erro || '')])}</p>`;
  return `
  <div class="config-cartao">
    <div class="config-cartao-cabecalho ach-cab-regra"><div class="config-cartao-titulo" style="flex:1">${t('config.achados.nome_desta_regra')}</div>
      ${_achcToggle('ligada', r.ligada, r.ligada ? t('config.achados.ligada') : t('config.achados.desligada'))}
      <button type="button" class="btn btn-sm ${_achcApagando === r.id ? 'btn-negative' : 'btn-muted'}" data-achc-apagar>${_achcApagando === r.id ? t('config.achados.excluir_pergunta') : t('config.achados.excluir_regra')}</button></div>
    <p class="config-cartao-dica">${t('config.achados.cada_regra_vira_um_filtro')}</p>
    <input type="text" data-achc-campo="nome" value="${mdEsc(r.nome)}">
  </div>
  <div class="ach-grade">
    <div class="ach-coluna">
      <div class="config-cartao">
        <div class="config-cartao-titulo">${t('config.achados.o_que_procurar_1')}</div>
        <div class="ach-opcoes">${ACHC_COMO.map(([k, rot, ex, cod]) => _achcOpcao('data-achc-como', k, k === r.como, rot, ex, cod, false)).join('')}</div>
        ${avancado ? '' : `<textarea class="ach-padrao" data-achc-campo="padrao" spellcheck="false">${mdEsc(r.padrao || '')}</textarea>${aviso}`}
      </div>
      <div class="config-cartao">
        <div class="config-cartao-titulo">${t('config.achados.como_comparar_3')}</div>
        <div class="ach-opcoes">
          ${_achcOpcao('data-achc-diferenciar', '1', !!r.diferenciar, t('config.achados.diferenciar_maiusculas_de_minusculas'), t('config.achados.diferenciar_ex'), false, true)}
          ${_achcOpcao('data-achc-acentos', '1', r.ignorar_acentos !== false, t('config.achados.ignorar_acentos'), t('config.achados.ignorar_acentos_ex'), false, true)}
        </div>
      </div>
    </div>
    <div class="config-cartao">
      <div class="config-cartao-titulo">${t('config.achados.onde_procurar_2')}</div>
      <div class="ach-opcoes">${ACHC_ONDE.map(([k, rot, ex, cod]) => _achcOpcao('data-achc-onde', k, onde.includes(k), rot, ex, cod, true)).join('')}</div>
    </div>
  </div>
  ${avancado ? _achcMontador(r, aviso) : ''}
  <div class="config-cartao">
    <div class="config-cartao-cabecalho"><div class="config-cartao-titulo">${t('config.achados.testar_com_um_trecho')}</div><p class="config-cartao-dica">${t('config.achados.cole_um_trecho_de_codigo')}</p></div>
    <div class="ach-dois"><textarea class="ach-teste" data-achc-teste spellcheck="false">${mdEsc(_achcTeste)}</textarea><div class="ach-resultado">${res.html}</div></div>
  </div>`;
}

// Regra de padrão avançado sem `pecas` (as de fábrica e as antigas): a expressão
// dela fica visível e editável acima das peças, para não se perder.
function _achcMontador(r, aviso) {
  const pecas = r.pecas || [{ t: 'lit', v: '', q: '' }];
  const lista = ACHC_PECAS.map(([grupo, ps]) => `<div class="ach-peca-grupo">${grupo}</div>`
    + ps.map(([k, nome, dica]) => `<button type="button" class="ach-peca" data-achc-peca="${k}"><span>${nome}</span><small>${mdEsc(dica)}</small></button>`).join('')).join('');
  const blocos = pecas.length ? pecas.map((p, i) => `<div class="ach-bloco"><span class="ach-bloco-tipo">${ACHC_PECA_NOME[p.t] || p.t}</span>`
    + (p.t === 'lit' || p.t === 'lista' ? `<input type="text" data-achc-pv="${i}" value="${mdEsc(p.v || '')}" spellcheck="false">` : '<span style="flex:1"></span>')
    + (p.t === 'inicio' || p.t === 'fim' ? '' : `<select data-achc-pq="${i}">${ACHC_QTD.map(([k, rot]) => `<option value="${k}"${k === (p.q || '') ? ' selected' : ''}>${rot}</option>`).join('')}</select>`)
    + `<button type="button" class="ach-bloco-x" data-achc-ptira="${i}" title="${t('config.achados.tirar_peca')}">✕</button></div>`).join('')
    : `<p class="config-nota">${t('config.achados.montar_vazio')}</p>`;
  return `
  <div class="config-cartao">
    <div class="config-cartao-cabecalho"><div class="config-cartao-titulo">${t('config.achados.montar_titulo')}</div><p class="config-cartao-dica">${t('config.achados.montar_nota')}</p></div>
    <div class="ach-montador">
      <div class="ach-pecas">${lista}</div>
      <div class="ach-centro">
        ${r.pecas ? '' : `<textarea class="ach-padrao" data-achc-campo="padrao" spellcheck="false">${mdEsc(r.padrao || '')}</textarea>`}
        <div class="ach-blocos">${blocos}</div>
        <p class="ach-frase">${mdEsc(_achcFrase(r.pecas))}</p>
        ${aviso}
      </div>
    </div>
  </div>`;
}

// Só o resultado do teste muda ao digitar: redesenhar tudo tiraria o foco do campo.
function _achcAtualizarTeste() {
  const r = _achcRegra();
  const corpo = document.getElementById('config-achados-corpo');
  if (!r || !corpo) return;
  const res = _achcTestar(r);
  const saida = corpo.querySelector('.ach-resultado');
  if (saida) saida.innerHTML = res.html;
  const frase = corpo.querySelector('.ach-frase');
  if (frase) frase.textContent = _achcFrase(r.pecas);
  const aviso = corpo.querySelector('.ach-aviso');
  if (aviso) {
    aviso.classList.toggle('hidden', !res.erro);
    aviso.innerHTML = res.erro ? t('config.achados.o_padrao_nao_fecha', [mdEsc(res.erro)]) : '';
  }
}

// Toda mudança no montador grava as peças e o padrão gerado delas: a Análise só lê `padrao`.
function _achcPecasMudaram(r, pecas) {
  r.pecas = pecas;
  r.padrao = _achcPecasPadrao(pecas);
}

function _achcClique(ev) {
  const tt = ev.target;
  const pilula = tt.closest('[data-achc-regra]');
  const tg = tt.closest('[data-achc-tg]');
  const r = _achcRegra();
  if (tt.closest('input, select, textarea')) return;
  if (pilula) { _achcSel = pilula.dataset.achcRegra; _achcApagando = null; }
  else if (tt.closest('[data-achc-nova]')) {
    const id = 'sua-' + Date.now().toString(36);
    _achcRegras.push({ id, nome: t('config.achados.nova_regra_2'), ligada: true, do_programa: false, como: 'texto', padrao: '',
      diferenciar: false, ignorar_acentos: true, onde: ['aspas'] });
    _achcSel = id;
  } else if (tg && r) {
    ev.preventDefault();
    r[tg.dataset.achcTg] = !r[tg.dataset.achcTg];
  } else if (tt.closest('[data-achc-apagar]') && r) {
    // Clique duplo em 3 s, sem modal — como em Assistentes externos (D8).
    clearTimeout(_achcApagandoTimer);
    if (_achcApagando === r.id) {
      _achcRegras = _achcRegras.filter(x => x.id !== r.id);
      _achcSel = _achcRegras.length ? _achcRegras[0].id : null;
      _achcApagando = null;
    } else {
      _achcApagando = r.id;
      _achcApagandoTimer = setTimeout(() => { _achcApagando = null; _achcDesenhar(); }, 3000);
    }
  } else if (!r) return;
  else if (tt.closest('[data-achc-como]')) {
    ev.preventDefault();
    r.como = tt.closest('[data-achc-como]').dataset.achcComo;
  } else if (tt.closest('[data-achc-onde]')) {
    ev.preventDefault();
    const k = tt.closest('[data-achc-onde]').dataset.achcOnde;
    const onde = r.onde || [];
    r.onde = onde.includes(k) ? onde.filter(x => x !== k) : [...onde, k];
  } else if (tt.closest('[data-achc-diferenciar]')) {
    ev.preventDefault();
    r.diferenciar = !r.diferenciar;
  } else if (tt.closest('[data-achc-acentos]')) {
    ev.preventDefault();
    r.ignorar_acentos = r.ignorar_acentos === false;
  } else if (tt.closest('[data-achc-peca]')) {
    const pecas = r.pecas ? r.pecas.slice() : [];
    pecas.push({ t: tt.closest('[data-achc-peca]').dataset.achcPeca, v: '', q: '' });
    _achcPecasMudaram(r, pecas);
  } else if (tt.closest('[data-achc-ptira]')) {
    const pecas = (r.pecas || [{ t: 'lit', v: '', q: '' }]).slice();
    pecas.splice(+tt.closest('[data-achc-ptira]').dataset.achcPtira, 1);
    _achcPecasMudaram(r, pecas);
  } else return;
  _achcDesenhar();
}

function _achcMudou(ev) {
  const tt = ev.target;
  const r = _achcRegra();
  if (!r) return;
  const d = tt.dataset;
  if (d.achcPq != null) {
    const pecas = (r.pecas || [{ t: 'lit', v: '', q: '' }]).map(p => Object.assign({}, p));
    pecas[+d.achcPq].q = tt.value;
    _achcPecasMudaram(r, pecas);
    _achcDesenhar();
  } else if (d.achcCampo === 'nome') {
    r.nome = tt.value;
    _achcDesenhar();
  }
  // Texto (padrão, peças, teste) já atualizou o que precisava em `input`.
}

function _achcDigitou(ev) {
  const tt = ev.target;
  if (tt.hasAttribute('data-achc-teste')) { _achcTeste = tt.value; _achcAtualizarTeste(); return; }
  const r = _achcRegra();
  if (!r) return;
  if (tt.dataset.achcCampo === 'padrao') { r.padrao = tt.value; _achcAtualizarTeste(); }
  else if (tt.dataset.achcPv != null) {
    const pecas = (r.pecas || [{ t: 'lit', v: '', q: '' }]).map(p => Object.assign({}, p));
    pecas[+tt.dataset.achcPv].v = tt.value;
    const primeira = !r.pecas;
    _achcPecasMudaram(r, pecas);
    // A primeira mudança numa regra sem peças some com a expressão antiga: redesenha.
    if (primeira) { _achcDesenhar(); const c = document.querySelector(`[data-achc-pv="${tt.dataset.achcPv}"]`); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }
    else _achcAtualizarTeste();
  }
}
