// ═══════════════════════════════════════ Configurações → Temas ══
// Troca, cria, renomeia, exclui e edita as cores dos temas da interface.
// Markup em `config-tema-template.js`.
//
// Tudo mora no `temas.json` (global), e não no workspace do projeto: o tema é
// sobre como o usuário quer VER o programa, não sobre um projeto.
//
//   tema            a chave em uso: um tema de fábrica ('ardosia'…) ou o id de
//                   um tema do usuário ('proprio-…');
//   temas_proprios  [{id, nome, base, cores}] — cada tema do usuário PARTE de
//                   um tema de fábrica (`base`) e guarda as 14 cores editáveis;
//   temas_cores     {chave de fábrica: {token: '#rrggbb'}} — só as cores que o
//                   usuário mudou num tema de fábrica.
//
// ⚠️ COMO A COR CHEGA NA TELA. O <link id="tema-css"> carrega o arquivo do tema
// de fábrica (o do próprio tema, ou a `base` do tema do usuário); por cima dele,
// um <style id="tema-cores"> no fim do <head> reescreve só os tokens editados.
// Os 80 tokens que não aparecem no editor (cores dos agentes, do mapa…) ficam
// os do tema de fábrica — por isso todo tema do usuário tem uma base.
//
// ⚠️ Sem nada pendente, ao contrário das outras categorias do trilho: um tema
// não se julga por um botão marcado, só vendo. O clique no cartão aplica e
// grava; a cor muda a tela enquanto o seletor se mexe e grava quando ele fecha.
// Registrado em `Saída das skills/Padrões de interface/Exceções/Configurações.md`.

const TEMA_PADRAO = 'ardosia';
const TEMAS_VALIDOS = ['ardosia', 'carvao', 'papel', 'dracula', 'obsidiana'];

// As 14 cores editáveis, em grupos — a ordem é a do editor.
const TEMA_GRUPOS_DE_CORES = [
  ['fundos',  ['bg', 'surface', 'surface-hover', 'surface-dark']],
  ['texto',   ['text', 'text-muted']],
  ['acao',    ['blue', 'green', 'red', 'purple', 'teal', 'gray']],
  ['acentos', ['amber', 'yellow']],
];
const TEMA_TOKENS = TEMA_GRUPOS_DE_CORES.flatMap(([, tokens]) => tokens);
// Os que o tema define como `rgb(var(--x-rgb))`: a cor se grava no `-rgb`,
// porque é ele que os 33 arquivos usam nas transparências.
const TEMA_TOKENS_RGB = new Set(['blue', 'green', 'red', 'purple', 'teal', 'amber', 'yellow']);
// Os que ganham um `-hover` calculado (um passo mais escuro, como em todo tema).
const TEMA_TOKENS_COM_HOVER = new Set(['blue', 'green', 'purple', 'teal']);
const TEMA_TOKENS_DA_AMOSTRA = ['bg', 'surface', 'blue', 'green'];

// Quem está com o «Excluir?» armado — o segundo clique exclui.
let _temaExcluindo = null;
let _temaGravarDepois = null;

// ── Cor: conversões ─────────────────────────────────────────────────────────

function _temaHex(valor) {
  const v = String(valor || '').trim();
  let m = v.match(/^#?([0-9a-f]{6})$/i);
  if (m) return '#' + m[1].toUpperCase();
  m = v.match(/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (m) return ('#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toUpperCase();
  m = v.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (m) return '#' + [m[1], m[2], m[3]].map(n => Math.min(255, +n).toString(16).padStart(2, '0')).join('').toUpperCase();
  return null;
}

function _temaRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Mistura com preto (fator < 0) ou branco (fator > 0).
function _temaMisturar(hex, fator) {
  const alvo = fator < 0 ? 0 : 255;
  const f = Math.abs(fator);
  return _temaHex(_temaRgb(hex).map(c => Math.round(c + (alvo - c) * f)).join(','));
}

function _temaEhClaro(hex) {
  const [r, g, b] = _temaRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;
}

// ── Os temas ────────────────────────────────────────────────────────────────

function _temasProprios() {
  return Array.isArray(appSettings.temas_proprios) ? appSettings.temas_proprios : [];
}

function _temasCores() {
  const c = appSettings.temas_cores;
  return c && typeof c === 'object' && !Array.isArray(c) ? c : {};
}

// Temas de fábrica que o usuário apagou. O padrão (Ardósia) nunca some.
function _temasOcultos() {
  const o = appSettings.temas_ocultos;
  return Array.isArray(o) ? o.filter(c => c !== TEMA_PADRAO) : [];
}

function _temaDeFabricaVisivel(chave) {
  return TEMAS_VALIDOS.includes(chave) && !_temasOcultos().includes(chave);
}

function _temaProprio(chave) {
  return _temasProprios().find(x => x && x.id === chave) || null;
}

// O tema de fábrica cujo arquivo se carrega para esta chave.
function _temaBase(chave) {
  const proprio = _temaProprio(chave);
  const base = proprio ? proprio.base : chave;
  return TEMAS_VALIDOS.includes(base) ? base : TEMA_PADRAO;
}

// A chave que vale: um tema que não existe mais vira o padrão.
function _temaEfetivo(chave) {
  return (_temaProprio(chave) || _temaDeFabricaVisivel(chave)) ? chave : TEMA_PADRAO;
}

// As cores editadas por cima do arquivo do tema.
function _temaCoresEditadas(chave) {
  const proprio = _temaProprio(chave);
  if (proprio) return proprio.cores || {};
  return _temasCores()[chave] || {};
}

function _temaNome(chave) {
  const proprio = _temaProprio(chave);
  if (proprio) return proprio.nome;
  const f = TEMAS_DE_FABRICA.find(x => x.chave === chave);
  return f ? f.rotulo : chave;
}

// O CSS que reescreve os tokens editados.
function _temaCss(cores) {
  const linhas = [];
  for (const token of TEMA_TOKENS) {
    const hex = _temaHex(cores[token]);
    if (!hex) continue;
    if (TEMA_TOKENS_RGB.has(token)) {
      linhas.push(`--${token}-rgb: ${_temaRgb(hex).join(',')};`);
      if (TEMA_TOKENS_COM_HOVER.has(token)) linhas.push(`--${token}-hover: ${_temaMisturar(hex, -0.15)};`);
      if (token === 'red') linhas.push(`--red-hover-rgb: ${_temaRgb(_temaMisturar(hex, -0.15)).join(',')};`);
      continue;
    }
    linhas.push(`--${token}: ${hex};`);
    if (token === 'gray') {
      const claro = _temaEhClaro(_temaHex(cores.bg) || '#000000');
      linhas.push(`--gray-hover: ${_temaMisturar(hex, claro ? -0.12 : 0.12)};`);
    }
    if (token === 'surface-dark') linhas.push(`--designer-thumb-bg: ${hex};`);
    // O VÉU: a camada translúcida de borda e hover. Fundo claro ⇒ véu escuro,
    // como no Papel (ver o cabeçalho de tema-papel.css).
    if (token === 'bg') linhas.push(`--white-rgb: ${_temaEhClaro(hex) ? '0,0,0' : '255,255,255'};`);
  }
  return linhas.length ? `:root {\n  ${linhas.join('\n  ')}\n}` : '';
}

function _temaEstilo() {
  let estilo = document.getElementById('tema-cores');
  if (!estilo) {
    estilo = document.createElement('style');
    estilo.id = 'tema-cores';
  }
  // Sempre o último do <head>: é o que garante que ele vence o arquivo do tema.
  document.head.appendChild(estilo);
  return estilo;
}

// Troca o arquivo do tema e espera ele carregar — o editor lê as cores dele.
function _temaTrocarArquivo(base) {
  const link = document.getElementById('tema-css');
  const href = `estilos/tema/tema-${base}.css`;
  if (!link || link.getAttribute('href') === href) return Promise.resolve();
  return new Promise(res => {
    const pronto = () => res();
    link.addEventListener('load', pronto, { once: true });
    link.addEventListener('error', pronto, { once: true });
    setTimeout(pronto, 1500);
    link.href = href;
  });
}

// Aplica o tema e devolve a chave EFETIVA. Nunca levanta: é chamado no boot.
async function aplicarTema(chave) {
  const efetivo = _temaEfetivo(chave);
  try {
    await _temaTrocarArquivo(_temaBase(efetivo));
    _temaEstilo().textContent = _temaCss(_temaCoresEditadas(efetivo));
  } catch (e) { console.error(e); }
  return efetivo;
}

// As cores do arquivo do tema carregado, sem as edições por cima.
function _temaCoresDeFabrica() {
  const estilo = _temaEstilo();
  const media = estilo.media;
  estilo.media = 'not all';
  const cs = getComputedStyle(document.documentElement);
  const cores = {};
  for (const token of TEMA_TOKENS) {
    const bruto = cs.getPropertyValue(TEMA_TOKENS_RGB.has(token) ? `--${token}-rgb` : `--${token}`);
    cores[token] = _temaHex(bruto) || '#000000';
  }
  estilo.media = media;
  return cores;
}

// Chamado na abertura do programa, antes de a aba Configurações existir.
// Separado do `init` de propósito: o tema tem que valer na primeira pintura,
// e a aba Configurações só monta quando o usuário entra nela.
function aplicarTemaGravado() {
  aplicarTema(appSettings.tema || TEMA_PADRAO);
}

// ── Gravar ──────────────────────────────────────────────────────────────────

// ⚠️ PATCH PARCIAL, E NUNCA `save_settings` COM O `appSettings` INTEIRO.
// `appSettings` é carregado UMA vez, no boot, e `save_settings` grava o
// dicionário inteiro: mandar a foto do boot com uma chave trocada APAGA tudo
// que outra tela gravou depois dele (o defeito contado no docstring de
// `save_settings_parcial`, em `configuracoes.py`).
async function _temaGravar(patch) {
  appSettings = { ...appSettings, ...patch };
  let r = null;
  try { r = await window.pywebview.api.save_settings_parcial(patch); } catch (e) { r = null; }
  if (!r || !r.success) {
    showToast(t('config.tema.tema_aplicado_mas_nao_foi'), true);
    return false;
  }
  return true;
}

// Grava as cores um instante depois da última mudança: o seletor dispara
// `change` a cada vez que fecha, e o campo hexadecimal a cada Enter.
function _temaGravarCoresDepois() {
  clearTimeout(_temaGravarDepois);
  _temaGravarDepois = setTimeout(() => {
    _temaGravar({ temas_proprios: _temasProprios(), temas_cores: _temasCores() });
  }, 300);
}

async function salvarConfigTema(chave) {
  const tema = await aplicarTema(chave);   // aplica primeiro: o feedback é instantâneo
  return _temaGravar({ tema });
}

// ⚠️ O clique no cartão JÁ gravou — este botão nunca tem nada pendente. Ele
// existe para a barra de ações desta categoria ficar igual à das outras, e o que
// faz é regravar tudo e confirmar em voz alta.
async function salvarConfigTemaPeloBotao() {
  clearTimeout(_temaGravarDepois);
  const ok = await _temaGravar({
    tema: _temaEfetivo(appSettings.tema || TEMA_PADRAO),
    temas_proprios: _temasProprios(), temas_cores: _temasCores(), temas_ocultos: _temasOcultos(),
  });
  if (ok) showToast(t('config.tema.tema_salvo'));
}

// ── Desenhar ────────────────────────────────────────────────────────────────

function _temaAmostra(base, cores) {
  return base.map((c, i) => _temaHex(cores[TEMA_TOKENS_DA_AMOSTRA[i]]) || c);
}

function _temaCartao(chave, nome, dica, amostra, selo, atual) {
  const id = `cfg-tema-${escapeHtml(chave)}`;
  return `
    <label class="config-tema-cartao" for="${id}">
      <input type="radio" name="cfg-tema" id="${id}" value="${escapeHtml(chave)}"${chave === atual ? ' checked' : ''}>
      <span class="config-tema-info">
        <span class="config-tema-nome">${escapeHtml(nome)}${selo ? ` <span class="config-tema-selo">${escapeHtml(selo)}</span>` : ''}</span>
        <span class="config-tema-dica">${escapeHtml(dica)}</span>
      </span>
      <span class="config-tema-amostra" aria-hidden="true">
        ${amostra.map(c => `<span style="background:${c}"></span>`).join('')}
      </span>
    </label>`;
}

function _temaDesenharLista() {
  const lista = document.getElementById('cfg-tema-lista');
  if (!lista) return;
  const atual = _temaEfetivo(appSettings.tema || TEMA_PADRAO);
  const editados = _temasCores();
  const fabrica = TEMAS_DE_FABRICA.filter(f => _temaDeFabricaVisivel(f.chave)).map(f => {
    const cores = editados[f.chave] || {};
    const mudou = Object.keys(cores).length > 0;
    return _temaCartao(f.chave, f.rotulo, f.dica, _temaAmostra(f.amostra, cores),
      mudou ? t('config.tema.cores_mudadas') : '', atual);
  });
  const proprios = _temasProprios().map(p => {
    const base = TEMAS_DE_FABRICA.find(f => f.chave === p.base) || TEMAS_DE_FABRICA[0];
    return _temaCartao(p.id, p.nome, t('config.tema.a_partir_de', [base.rotulo]),
      _temaAmostra(base.amostra, p.cores || {}), t('config.tema.seu'), atual);
  });
  lista.innerHTML = fabrica.concat(proprios).join('');
}

function _temaDesenharEditor() {
  const editor = document.getElementById('cfg-tema-editor');
  if (!editor) return;
  const chave = _temaEfetivo(appSettings.tema || TEMA_PADRAO);
  const proprio = _temaProprio(chave);
  const cores = { ..._temaCoresDeFabrica(), ..._temaCoresEditadas(chave) };
  const temEdicao = !proprio && Object.keys(_temasCores()[chave] || {}).length > 0;
  const tok = k => k.replace('-', '_');

  const topo = proprio
    ? `<div class="config-tema-nome-linha">
         <div class="config-field-row"><label for="cfg-tema-nome">${t('config.tema.nome_do_tema')}</label>
           <input type="text" id="cfg-tema-nome" value="${escapeHtml(proprio.nome)}" maxlength="40"></div>
         <button type="button" class="btn btn-sm ${_temaExcluindo === chave ? 'btn-negative' : 'btn-muted'}" id="cfg-tema-excluir">${
           _temaExcluindo === chave ? t('config.tema.excluir_pergunta') : t('config.tema.excluir_tema')}</button>
       </div>`
    : `<div class="config-tema-nome-linha">
         <p class="config-nota">${t('config.tema.de_fabrica_nota')}</p>
         <button type="button" class="btn btn-muted btn-sm" id="cfg-tema-restaurar"${temEdicao ? '' : ' disabled'}>${t('config.tema.voltar_fabrica')}</button>${
         chave === TEMA_PADRAO ? '' : `
         <button type="button" class="btn btn-sm ${_temaExcluindo === chave ? 'btn-negative' : 'btn-muted'}" id="cfg-tema-excluir">${
           _temaExcluindo === chave ? t('config.tema.excluir_pergunta') : t('config.tema.excluir_tema')}</button>`}
       </div>`;

  const grupos = TEMA_GRUPOS_DE_CORES.map(([grupo, tokens]) => `
    <div class="config-tema-grupo">
      <div class="config-tema-grupo-titulo">${t('config.tema.grupo.' + grupo)}</div>
      ${tokens.map(token => `
        <label class="config-tema-cor">
          <input type="color" data-tema-cor="${token}" value="${cores[token].toLowerCase()}">
          <span class="config-tema-cor-nome">${t('config.tema.cor.' + tok(token))}</span>
          <input type="text" class="config-tema-hex" data-tema-hex="${token}" value="${cores[token]}" maxlength="7" spellcheck="false">
        </label>`).join('')}
    </div>`).join('');

  editor.innerHTML = `
    <div class="config-cartao-cabecalho">
      <div class="config-cartao-titulo">${escapeHtml(t('config.tema.cores_de', [_temaNome(chave)]))}</div>
      <p class="config-cartao-dica">${t('config.tema.cores_dica')}</p>
    </div>
    ${topo}
    <div class="config-tema-grupos">${grupos}</div>`;
}

function _temaDesenhar() {
  _temaDesenharLista();
  _temaDesenharEditor();
}

// ── Ações ───────────────────────────────────────────────────────────────────

// Muda uma cor do tema em uso, na memória e na tela. Quem grava é o chamador.
function _temaMudarCor(token, hex) {
  const chave = _temaEfetivo(appSettings.tema || TEMA_PADRAO);
  const proprio = _temaProprio(chave);
  if (proprio) {
    proprio.cores = { ...(proprio.cores || {}), [token]: hex };
    appSettings = { ...appSettings, temas_proprios: [..._temasProprios()] };
  } else {
    const todas = { ..._temasCores() };
    todas[chave] = { ...(todas[chave] || {}), [token]: hex };
    appSettings = { ...appSettings, temas_cores: todas };
    // Agora há o que desfazer.
    const restaurar = document.getElementById('cfg-tema-restaurar');
    if (restaurar) restaurar.disabled = false;
  }
  _temaEstilo().textContent = _temaCss(_temaCoresEditadas(chave));
  const cor = document.querySelector(`[data-tema-cor="${token}"]`);
  const campo = document.querySelector(`[data-tema-hex="${token}"]`);
  if (cor && cor.value.toLowerCase() !== hex.toLowerCase()) cor.value = hex.toLowerCase();
  if (campo && document.activeElement !== campo) campo.value = hex;
}

async function _temaNovo() {
  const chave = _temaEfetivo(appSettings.tema || TEMA_PADRAO);
  // Começa com as cores do tema em uso — é o «duplicar» que se espera.
  const cores = { ..._temaCoresDeFabrica(), ..._temaCoresEditadas(chave) };
  const nomes = new Set(_temasProprios().map(p => p.nome));
  let n = _temasProprios().length + 1;
  while (nomes.has(t('config.tema.novo_nome', [n]))) n++;
  const novo = { id: 'proprio-' + Date.now().toString(36), nome: t('config.tema.novo_nome', [n]),
                 base: _temaBase(chave), cores };
  const temas_proprios = [..._temasProprios(), novo];
  appSettings = { ...appSettings, temas_proprios, tema: novo.id };
  await aplicarTema(novo.id);
  _temaDesenhar();
  await _temaGravar({ temas_proprios, tema: novo.id });
  const campo = document.getElementById('cfg-tema-nome');
  if (campo) { campo.focus(); campo.select(); }
}

async function _temaRenomear(nome) {
  const chave = appSettings.tema;
  const proprio = _temaProprio(chave);
  if (!proprio) return;
  nome = String(nome || '').trim();
  if (!nome) {
    showToast(t('config.tema.nome_vazio'), true);
    _temaDesenharEditor();
    return;
  }
  if (nome === proprio.nome) return;
  proprio.nome = nome;
  const temas_proprios = [..._temasProprios()];
  _temaDesenhar();
  await _temaGravar({ temas_proprios });
}

async function _temaExcluir() {
  const chave = appSettings.tema;
  const proprio = _temaProprio(chave);
  if (!proprio && (chave === TEMA_PADRAO || !TEMAS_VALIDOS.includes(chave))) return;
  if (_temaExcluindo !== chave) {
    // O «Excluir?» dura 3 s (Padrões de interface › Exceções › Configurações).
    _temaExcluindo = chave;
    _temaDesenharEditor();
    setTimeout(() => {
      if (_temaExcluindo === chave) { _temaExcluindo = null; _temaDesenharEditor(); }
    }, 3000);
    return;
  }
  _temaExcluindo = null;
  if (!proprio) {
    // Tema de fábrica: some da lista e as cores editadas dele vão junto.
    const temas_ocultos = [...new Set([..._temasOcultos(), chave])];
    const temas_cores = { ..._temasCores() };
    delete temas_cores[chave];
    const tema = TEMA_PADRAO;
    appSettings = { ...appSettings, temas_ocultos, temas_cores, tema };
    await aplicarTema(tema);
    _temaDesenhar();
    await _temaGravar({ temas_ocultos, temas_cores, tema });
    return;
  }
  const temas_proprios = _temasProprios().filter(p => p.id !== chave);
  const tema = _temaDeFabricaVisivel(proprio.base) ? proprio.base : TEMA_PADRAO;
  appSettings = { ...appSettings, temas_proprios, tema };
  await aplicarTema(tema);
  _temaDesenhar();
  await _temaGravar({ temas_proprios, tema });
}

async function _temaRestaurarFabrica() {
  const chave = appSettings.tema;
  const todas = { ..._temasCores() };
  delete todas[chave];
  appSettings = { ...appSettings, temas_cores: todas };
  await aplicarTema(chave);
  _temaDesenhar();
  await _temaGravar({ temas_cores: todas });
}

async function initConfigTema() {
  _temaExcluindo = null;
  const atual = await aplicarTema(appSettings.tema || TEMA_PADRAO);
  if (atual !== appSettings.tema) appSettings = { ...appSettings, tema: atual };
  _temaDesenhar();

  // Ouvintes delegados, uma vez só: a lista e o editor são redesenhados a cada
  // mudança, e um ouvinte por elemento se perderia.
  const lista = document.getElementById('cfg-tema-lista');
  if (lista && !lista._wired) {
    lista._wired = true;
    lista.addEventListener('change', async (ev) => {
      const radio = ev.target.closest('input[name="cfg-tema"]');
      if (!radio) return;
      _temaExcluindo = null;
      await salvarConfigTema(radio.value);
      _temaDesenhar();
    });
  }

  const novo = document.getElementById('cfg-tema-novo');
  if (novo && !novo._wired) {
    novo._wired = true;
    novo.addEventListener('click', _temaNovo);
  }

  const editor = document.getElementById('cfg-tema-editor');
  if (editor && !editor._wired) {
    editor._wired = true;
    // Enquanto o seletor se mexe: só a tela muda.
    editor.addEventListener('input', (ev) => {
      const cor = ev.target.closest('[data-tema-cor]');
      if (cor) _temaMudarCor(cor.dataset.temaCor, _temaHex(cor.value));
    });
    editor.addEventListener('change', (ev) => {
      const cor = ev.target.closest('[data-tema-cor]');
      if (cor) { _temaMudarCor(cor.dataset.temaCor, _temaHex(cor.value)); _temaGravarCoresDepois(); _temaDesenharLista(); return; }
      const campo = ev.target.closest('[data-tema-hex]');
      if (campo) {
        const hex = _temaHex(campo.value);
        if (!hex) { showToast(t('config.tema.cor_invalida'), true); _temaDesenharEditor(); return; }
        campo.value = hex;
        _temaMudarCor(campo.dataset.temaHex, hex);
        _temaGravarCoresDepois();
        _temaDesenharLista();
        return;
      }
      if (ev.target.id === 'cfg-tema-nome') _temaRenomear(ev.target.value);
    });
    editor.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && ev.target.matches('#cfg-tema-nome, [data-tema-hex]')) ev.target.blur();
    });
    editor.addEventListener('click', (ev) => {
      if (ev.target.closest('#cfg-tema-excluir')) _temaExcluir();
      else if (ev.target.closest('#cfg-tema-restaurar')) _temaRestaurarFabrica();
      else if (_temaExcluindo) { _temaExcluindo = null; _temaDesenharEditor(); }
    });
  }

  const btnSalvar = document.getElementById('btn-save-tema');
  if (btnSalvar && !btnSalvar._wired) {
    btnSalvar._wired = true;
    btnSalvar.addEventListener('click', salvarConfigTemaPeloBotao);
  }
}
