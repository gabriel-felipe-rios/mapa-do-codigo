// ══════════════════ VISUALIZAR PIPELINE — MODAL "COMO LER" ══
// O botão que faltava. A tela tem cinco leituras do que a rotina Pipeline gravou e
// nenhum lugar dizendo o que cada uma mostra nem por que existem cinco — só um
// `title` no botão, que ninguém para em cima para ler.
//
// São duas partes, e a segunda é a que resolve de verdade: os cartões dizem
// PARA QUE serve cada leitura, e o vocabulário desenhado diz o que são as
// peças que aparecem em todas elas. Sem ele, o círculo numerado, o texto em fonte
// de código e a cor da cadeia são só enfeite para quem chega.
//
// O modal usa o esqueleto do projeto (`.modal-overlay` + `.modal-prompt`), e
// não o `.modal-prompt-content`: aquele é monoespaçado e `pre-wrap`, feito
// para mostrar um prompt, e aqui o conteúdo é uma grade de cartões.

const VP_LEITURAS_AJUDA = [
  { chave: 'trilho', rotulo: t('mapas.pipeline.ajuda.trilho_numerado'),
    linha: t('mapas.pipeline.ajuda.a_cadeia_lida_de_cima'),
    quando: t('mapas.pipeline.ajuda.use_para_conferir_na_ordem') },
  { chave: 'sequencia', rotulo: t('mapas.pipeline.ajuda.sequencia'),
    linha: t('mapas.pipeline.ajuda.uma_linha_por_chamada_o'),
    quando: t('mapas.pipeline.ajuda.use_para_ver_quem_chama') },
  { chave: 'cadeias', rotulo: t('comum.cadeias'),
    linha: t('mapas.pipeline.ajuda.uma_ficha_por_cadeia_o'),
    quando: t('mapas.pipeline.ajuda.use_para_a_visao_de') },
  { chave: 'quadro', rotulo: t('mapas.pipeline.ajuda.quadro_por_fase'),
    linha: t('mapas.pipeline.ajuda.um_quadro_com_uma_coluna'),
    quando: t('mapas.pipeline.ajuda.use_para_ver_o_que') },
  { chave: 'markdown', rotulo: t('mapas.pipeline.ajuda.markdown'),
    linha: t('mapas.pipeline.ajuda.o_pipeline_md_como_esta'),
    quando: t('mapas.pipeline.ajuda.use_para_conferir_ou_copiar') },
];

// Miniaturas: a forma de cada leitura, não um ícone genérico. A ideia é a
// pessoa reconhecer o desenho antes de ler o nome.
const VP_MINIATURAS = {
  trilho: `<svg width="56" height="42" aria-hidden="true"><line x1="9" y1="4" x2="9" y2="38" stroke="var(--teal)" stroke-width="2" opacity=".5"/><circle cx="9" cy="9" r="4.5" fill="var(--teal)"/><circle cx="9" cy="21" r="4.5" fill="var(--teal)"/><circle cx="9" cy="33" r="4.5" fill="var(--teal)"/><rect x="19" y="6" width="30" height="6" rx="2" fill="var(--sky-light)"/><rect x="19" y="18" width="24" height="6" rx="2" fill="var(--sky-light)"/><rect x="19" y="30" width="32" height="6" rx="2" fill="var(--sky-light)"/></svg>`,
  sequencia: `<svg width="56" height="42" aria-hidden="true"><line x1="9" y1="2" x2="9" y2="40" stroke="rgba(var(--white-rgb),.25)" stroke-dasharray="3 3"/><line x1="28" y1="2" x2="28" y2="40" stroke="rgba(var(--white-rgb),.25)" stroke-dasharray="3 3"/><line x1="47" y1="2" x2="47" y2="40" stroke="rgba(var(--white-rgb),.25)" stroke-dasharray="3 3"/><path d="M9 12 H25" stroke="var(--blue)" stroke-width="2"/><path d="M25 9 l5 3 -5 3z" fill="var(--blue)"/><path d="M28 24 H44" stroke="var(--amber)" stroke-width="2" stroke-dasharray="4 2"/><path d="M44 21 l5 3 -5 3z" fill="var(--amber)"/><path d="M47 35 H11" stroke="var(--blue)" stroke-width="2"/><path d="M11 32 l-5 3 5 3z" fill="var(--blue)"/></svg>`,
  cadeias: `<svg width="56" height="42" aria-hidden="true"><g><circle cx="7" cy="10" r="5" fill="none" stroke="var(--teal)" stroke-width="1.8" stroke-dasharray="3 2"/><line x1="13" y1="10" x2="21" y2="10" stroke="var(--teal)" stroke-width="1.8"/><circle cx="27" cy="10" r="5" fill="var(--teal)"/><line x1="33" y1="10" x2="41" y2="10" stroke="var(--teal)" stroke-width="1.8"/><circle cx="47" cy="10" r="5" fill="var(--teal)"/></g><g opacity=".75"><circle cx="7" cy="24" r="5" fill="none" stroke="var(--blue)" stroke-width="1.8" stroke-dasharray="3 2"/><line x1="13" y1="24" x2="21" y2="24" stroke="var(--blue)" stroke-width="1.8"/><circle cx="27" cy="24" r="5" fill="var(--blue)"/></g><g opacity=".55"><circle cx="7" cy="37" r="5" fill="none" stroke="var(--purple)" stroke-width="1.8" stroke-dasharray="3 2"/><line x1="13" y1="37" x2="21" y2="37" stroke="var(--purple)" stroke-width="1.8"/><circle cx="27" cy="37" r="5" fill="var(--purple)"/><line x1="33" y1="37" x2="41" y2="37" stroke="var(--purple)" stroke-width="1.8"/><circle cx="47" cy="37" r="5" fill="var(--purple)"/></g></svg>`,
  quadro: `<svg width="56" height="42" aria-hidden="true"><rect x="1" y="2" width="16" height="38" rx="3" fill="rgba(var(--black-rgb),.28)"/><rect x="20" y="2" width="16" height="38" rx="3" fill="rgba(var(--black-rgb),.28)"/><rect x="39" y="2" width="16" height="38" rx="3" fill="rgba(var(--black-rgb),.28)"/><rect x="3" y="6" width="12" height="9" rx="2" fill="var(--teal)"/><rect x="3" y="18" width="12" height="9" rx="2" fill="var(--blue)"/><rect x="3" y="30" width="12" height="9" rx="2" fill="var(--rosa)"/><rect x="22" y="6" width="12" height="9" rx="2" fill="var(--purple)"/><rect x="22" y="18" width="12" height="9" rx="2" fill="var(--teal)"/><rect x="41" y="6" width="12" height="9" rx="2" fill="var(--amber)"/></svg>`,
  markdown: `<svg width="56" height="42" aria-hidden="true"><rect x="2" y="3" width="52" height="36" rx="4" fill="none" stroke="rgba(var(--white-rgb),.2)"/><rect x="8" y="9" width="18" height="4" rx="2" fill="var(--blue)"/><rect x="8" y="18" width="38" height="3" rx="1.5" fill="rgba(var(--white-rgb),.3)"/><rect x="8" y="25" width="30" height="3" rx="1.5" fill="rgba(var(--white-rgb),.3)"/><rect x="8" y="32" width="34" height="3" rx="1.5" fill="rgba(var(--white-rgb),.3)"/></svg>`,
};

// O vocabulário. Cada linha mostra a peça DESENHADA do lado do que ela quer
// dizer — explicar "tarja roxa é HTML/CSS" com texto puro obrigaria a pessoa a
// achar a tarja na tela para conferir.
const VP_VOCABULARIO = [
  [`<svg width="56" height="22"><circle cx="11" cy="11" r="9" fill="var(--teal)"/><text x="11" y="15" font-size="10" font-weight="700" text-anchor="middle" fill="var(--amber-text)" font-family="Segoe UI">3</text><rect x="26" y="5" width="28" height="12" rx="3" fill="rgba(var(--white-rgb),.12)"/></svg>`,
   t('mapas.pipeline.ajuda.circulo_numerado_a_ordem_do')],
  [`<svg width="56" height="22"><rect x="3" y="4" width="50" height="15" rx="4" fill="rgba(var(--amber-rgb),.12)"/><text x="28" y="15" font-size="9" text-anchor="middle" fill="var(--yellow-soft)" font-family="Consolas">run_script</text></svg>`,
   t('mapas.pipeline.ajuda.texto_em_fonte_de_codigo')],
  [`<svg width="56" height="22"><path d="M2 11 H44" stroke="rgba(var(--white-rgb),.5)" stroke-width="2"/><path d="M44 6 l8 5 -8 5z" fill="rgba(var(--white-rgb),.5)"/></svg>`,
   t('mapas.pipeline.ajuda.seta_a_chamada_vai_de')],
  [`<svg width="56" height="22"><rect x="0" y="4" width="16" height="15" rx="3" fill="rgba(var(--white-rgb),.09)"/><text x="8" y="15" font-size="8" text-anchor="middle" fill="var(--text)" font-family="Segoe UI">F1</text><rect x="19" y="4" width="16" height="15" rx="3" fill="rgba(var(--white-rgb),.09)"/><text x="27" y="15" font-size="8" text-anchor="middle" fill="var(--text)" font-family="Segoe UI">F2</text><rect x="38" y="4" width="16" height="15" rx="3" fill="rgba(var(--white-rgb),.09)"/><text x="46" y="15" font-size="8" text-anchor="middle" fill="var(--text)" font-family="Segoe UI">F3</text></svg>`,
   t('mapas.pipeline.ajuda.fase_a_profundidade_do_fluxo')],
  [`<svg width="56" height="22"><rect x="2" y="4" width="52" height="15" rx="4" fill="rgba(var(--white-rgb),.06)"/><rect x="2" y="4" width="4" height="15" rx="2" fill="var(--teal)"/></svg>`,
   t('mapas.pipeline.ajuda.cor_da_cadeia_cada_cadeia')],
];

// Montado uma vez só, na abertura: o conteúdo é fixo e remontar a cada clique
// seria trabalho à toa.
let _vpAjudaMontada = false;

function vpMontarAjuda() {
  if (_vpAjudaMontada) return;
  _vpAjudaMontada = true;
  const corpo = document.getElementById('vp-ajuda-corpo');
  if (!corpo) return;
  corpo.innerHTML = `
    <div class="vp-ajuda-grade">${VP_LEITURAS_AJUDA.map(leitura => `
      <div class="vp-ajuda-cartao">
        <div class="vp-ajuda-mini">${VP_MINIATURAS[leitura.chave]}</div>
        <div class="vp-ajuda-texto">
          <h4>${leitura.rotulo}</h4>
          <div class="vp-ajuda-linha">${leitura.linha}</div>
          <div class="vp-ajuda-quando">${leitura.quando}</div>
        </div>
      </div>`).join('')}
    </div>
    <div class="vp-voc">
      <h4>${t('mapas.pipeline.ajuda.o_vocabulario_que_vale_nas')}</h4>
      <div class="vp-voc-grade">${VP_VOCABULARIO.map(([amostra, texto]) => `
        <div class="vp-voc-linha"><span class="vp-voc-amostra">${amostra}</span><span>${texto}</span></div>`).join('')}
      </div>
    </div>`;
}

function vpAbrirAjuda() {
  vpMontarAjuda();
  document.getElementById('modal-vp-ajuda').classList.remove('hidden');
}

function vpFecharAjuda() {
  document.getElementById('modal-vp-ajuda').classList.add('hidden');
}
