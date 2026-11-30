// ══════════════════════════════════ ABA ARQUIVOS — CRUD da biblioteca ══
// Remover e alternar origem dos itens, na tela global de Projetos.
// A tela por-projeto só ativa; aqui é a gestão da biblioteca.

// O construtor do modal saiu daqui: virou `abrirModalPadrao`, em
// `modal-padrao.js`. Ele já tinha cinco donos, e o prefixo `_arq` dizia que era
// da aba Arquivos quando não era mais.

// ⛔ `arqCreate` e `arqFormat` foram REMOVIDOS daqui, e não devem voltar. Desde
// que uma pasta com qualquer arquivo solto dentro já vale como item, criar pela
// tela virou o caminho longo para o que arrastar a pasta faz num segundo — e
// formatar era só preencher o Descrição.md que o próprio usuário escreve
// melhor. Quem precisa do formato certo pega o prompt pronto na sub-aba "Como
// adicionar" e manda uma IA gerar o item já formatado.

function arqDelete(kind, name, label) {
  abrirModalPadrao({
    title: `${t('arquivos.crud.remover', [label])}`,
    confirmLabel: t('comum.remover'),
    bodyHtml: `<div class="modal-body-text">${t('arquivos.crud.isto_apaga_da_biblioteca_a', [escapeHtml(name)])}</div>`,
    onConfirm: async (ov, showErr) => {
      const r = await window.pywebview.api.delete_arquivo_item(kind, name);
      if (!r.success) { showErr(r.error || t('arquivos.crud.erro_ao_remover')); return false; }
      showToast(`"${name}" removido.`);
      initGlobalArquivosTab();
      return true;
    },
  });
}

async function arqToggleOrigem(kind, name, current) {
  const next = current === 'programa' ? 'geral' : 'programa';
  const r = await window.pywebview.api.set_item_origem(kind, name, next);
  if (!r || !r.success) { showToast((r && r.error) || t('arquivos.crud.erro_ao_alterar_origem'), true); return; }
  initGlobalArquivosTab();
}
