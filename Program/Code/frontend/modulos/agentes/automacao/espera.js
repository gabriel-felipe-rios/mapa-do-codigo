// ══════════════════════════════════════════════════════ ROTINA: ESPERA ══
// O freio, e só o freio. Não roda sob demanda — não é "processada", é um
// estado que já existe (o laço em
// backend/modulos/agentes/automacao/acionamentos_espera.py).
//
// Este card só torna esse estado visível: ligada/desligada e quantos segundos
// de silêncio ela exige. Liga/desliga fica na sub-aba Acionamentos, no toggle
// data-agent="espera".
//
// ⚠️ "A janela do LM Studio está ocupada" NÃO é assunto deste card, e desde
// 28/08/2026 não aparece mais aqui: quem responde por isso é o Revezamento
// (`revezamento.js`), que fica na base e não tem chave. Enquanto as duas coisas
// dividiam este card, DESLIGAR o freio — o gesto de quem quer que o ciclo comece
// logo — escondia junto a única frase que explicava "a outra aba de projeto está
// com o modelo". Ficava tudo parado e sem nada na tela dizendo por quê.

async function initEsperaCard() {
  _initSimpleAgentCard('espera');
  await _refreshEsperaStatus();

  const irBtn = document.getElementById('btn-espera-ir-acionamentos');
  if (irBtn && !irBtn._wired) {
    irBtn._wired = true;
    irBtn.addEventListener('click', () => {
      const alvo = document.querySelector('.agentes-subtab-btn[data-asubtab="asubtab-acionamentos"]');
      if (alvo) alvo.click();
    });
  }
}

async function _refreshEsperaStatus(status) {
  const r = status || await window.pywebview.api.get_espera_status(currentProject);
  if (!r.success) return;

  _setSimpleAgentBadge('espera', r.ativo ? 'done' : 'idle');
  const badge = document.getElementById('espera-badge');
  if (badge) badge.textContent = r.ativo ? t('espera.ativada') : t('espera.desativada');

  const d = r.debounces || {};
  const trio = `${d.t1 ?? r.debounce_segundos}s / ${d.t2 ?? '—'}s / ${d.t3 ?? '—'}s`;
  const sum = document.getElementById('espera-summary');
  if (sum) sum.textContent = `${t('espera.de_silencio', [trio])}`;

  const area = document.getElementById('espera-result-summary');
  if (area) {
    // Três causas diferentes para o mesmo "parada", e elas não se misturam.
    // A quarta — a janela do LM Studio ocupada — saiu daqui: ela é do card do
    // Revezamento, e repeti-la nos dois faria a mesma frase aparecer duas
    // vezes na mesma tela, com um dos dois cards podendo estar desligado.
    if (r.ativo) {
      area.textContent = (t('espera.o_detector_avisa_e_ela') + ' ')
        + `${t('espera.depois_do_silencio_libera_em', [d.t1])} `
        + `${t('espera.s_os_indices_para_agente', [d.t2, d.t3])}`;
    } else if (!r.espera_ligada) {
      area.textContent = (t('espera.espera_desligada_o_ciclo_e') + ' ')
        + t('espera.sem_segurar_nada_a_deteccao');
    } else if (!r.algum_agente_ligado) {
      area.textContent = t('espera.nenhuma_rotina_ligada_em_acionamento');
    } else {
      area.textContent = (t('espera.o_detector_nao_esta_de') + ' ')
        + t('espera.para_o_programa_passar_a');
    }
  }
}

// Chamado pelos eventos que já existem de Acionamentos, para refletir sem
// precisar reabrir a aba. Aceita o status já consultado, para não pedir a
// mesma coisa duas vezes ao backend.
function esperaAtualizarEstado(status) {
  if (document.getElementById('agente-espera')) _refreshEsperaStatus(status);
}
