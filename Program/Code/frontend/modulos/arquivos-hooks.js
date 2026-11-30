// ══════════════════════════════════════════════ ABA ARQUIVOS — Hooks ══
//
// O que o cartão de um HOOK mostra além do cartão comum: a linha «quando roda»
// embaixo da descrição, e, aberto, o quadro «Quando roda», o quadro «Em cada
// assistente» e os arquivos do item.
//
// Um hook na biblioteca é uma pasta com um `hook.json` neutro e os scripts que
// ele roda. Os dados chegam prontos de `list_arquivos` (`item.hook`,
// `item.quando`, `item.bloqueia`, `item.em_cada_assistente`) — a tradução do
// evento para cada assistente mora no backend (`arquivos_hooks.py`), e esta
// tela só desenha.
//
// ⛔ O Mapa do código não tem hook próprio: esta categoria é só a biblioteca
// do usuário.

// A linha de baixo do cartão: quando, em quais ferramentas, o que roda.
function arqHookLinha(item) {
  const h = item.hook || {};
  const partes = [];
  partes.push('⏱ ' + escapeHtml(item.quando || t('arquivos.hooks.sem_evento_no_hook_json')));
  if (h.ferramentas) partes.push(escapeHtml(h.ferramentas.split('|').join(', ')));
  if (h.comando) partes.push('roda <code>' + escapeHtml(h.comando) + '</code>');
  if (item.bloqueia) partes.push('<b>pode bloquear</b>');
  const linhas = item.em_cada_assistente || [];
  const ok = linhas.filter(l => !l.erro).length;
  return `<div class="import-desc arq-ferramentas">${partes.join(' · ')}</div>`
    + (linhas.length ? `<div class="import-desc">${t('arquivos.hooks.funciona_direto_em_de_assistentes', [ok, linhas.length])}</div>` : '');
}

// A frase de destino do topo da sub-aba, pelo assistente do projeto.
function arqHookFraseDeDestino(preset, destino) {
  if (!destino) {
    return /^opencode/i.test(preset.nome || '')
      ? t('arquivos.hooks.o_opencode_nao_tem_arquivo')
      : `${t('arquivos.hooks.o_preset_nao_tem_arquivo', [escapeHtml(preset.nome)])}`;
  }
  return `${t('arquivos.hooks.ligar_acrescenta_o_hook_a', [escapeHtml(destino)])}`;
}

// O porquê de não poder ligar neste projeto — '' quando pode.
function arqHookImpedimento(item) {
  const nome = _arqPreset && _arqPreset.escolhido;
  const linha = (item.em_cada_assistente || []).find(l => l.assistente === nome);
  return linha ? (linha.erro || '') : '';
}

function _arqHookTabela(cabecalho, linhas) {
  return `<table class="ext-tabela arq-hook-tabela"><thead><tr>${cabecalho.map(c => `<th>${c}</th>`).join('')}</tr></thead>`
    + `<tbody>${linhas.map(l => `<tr>${l.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

async function arqHookCorpo(panel, kind, item) {
  const h = item.hook || {};
  const cod = v => v ? `<code>${escapeHtml(String(v))}</code>` : '—';
  const quando = _arqHookTabela(['', ''], [
    [t('arquivos.hooks.momento'), escapeHtml(item.quando || '—')],
    [t('arquivos.hooks.nome_no_arquivo'), cod(h.evento)],
    [t('arquivos.hooks.em_quais_ferramentas'), cod(h.ferramentas ? h.ferramentas.split('|').join(', ') : '')],
    [t('arquivos.hooks.roda'), cod(h.comando)],
    [t('arquivos.hooks.pode_bloquear'), item.bloqueia ? t('arquivos.hooks.sim_pode_recusar_o_uso') : t('comum.nao_min')],
    [t('arquivos.hooks.tempo_limite'), h.tempo_limite ? escapeHtml(h.tempo_limite + ' s') : '—'],
  ]);
  const cada = _arqHookTabela([t('arquivos.hooks.assistente'), t('arquivos.hooks.vai_para'), t('arquivos.hooks.o_momento_la_se_chama'), t('arquivos.hooks.situacao')],
    (item.em_cada_assistente || []).map(l => [
      `<b>${escapeHtml(l.assistente)}</b>`,
      cod(l.destino),
      cod(l.evento),
      l.erro
        ? `<span class="arq-hook-selo arq-hook-nao" title="${escapeHtml(l.erro)}">${t('arquivos.hooks.nao_tem')}</span>`
        : '<span class="arq-hook-selo arq-hook-ok">' + t('arquivos.hooks.funciona') + '</span>',
    ]));
  panel.innerHTML = `
    <div class="arq-hook-corpo">
      <div><div class="si-section-title">${t('arquivos.hooks.quando_roda')}</div>${quando}</div>
      <div><div class="si-section-title">${t('comum.arquivos')}</div><div class="arq-hook-arquivos"></div></div>
      <div class="arq-hook-cada"><div class="si-section-title">${t('arquivos.hooks.em_cada_assistente')}</div>${cada}</div>
    </div>`;
  await _arqRenderFileList(panel.querySelector('.arq-hook-arquivos'), kind, item);
}
