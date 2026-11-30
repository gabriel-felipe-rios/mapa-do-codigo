// ── Minimapa: o arquivo inteiro, pintado com as mesmas cores do código ─────

const coresDeSintaxe = {};

// A cor real de cada tipo, lida do próprio CSS: o minimapa sai igual ao código.
// A sonda vai dentro do minimapa, não no body: as regras de cor estão escopadas em #analise-codigo.
function corDeSintaxe(tipo) {
  if (!(tipo in coresDeSintaxe)) {
    const sonda = criar('span', tipo ? `tk tk-${tipo}` : 'cod-texto', 'x');
    sonda.style.position = 'absolute';
    sonda.style.visibility = 'hidden';
    $('minimapa').append(sonda);
    coresDeSintaxe[tipo] = getComputedStyle(sonda).color;
    sonda.remove();
  }
  return coresDeSintaxe[tipo];
}

// Cada linha do código ocupa 2 px no minimapa, e cada caractere 1 px de largura.
// Arquivo muito longo é espremido para caber no limite de tamanho do canvas.
const ALTURA_DA_LINHA_NO_MINIMAPA = 2;
const ALTURA_MAXIMA_DO_MINIMAPA = 14000;

function desenharMinimapa() {
  const caixa = $('minimapa');
  const conteudo = $('minimapa-conteudo');
  const tela = $('minimapa-tela');
  const linhas = estado.texto ? estado.texto.split(/\r?\n/) : [];
  const largura = caixa.clientWidth;
  const altura = linhas.length
    ? Math.min(linhas.length * ALTURA_DA_LINHA_NO_MINIMAPA, ALTURA_MAXIMA_DO_MINIMAPA)
    : caixa.clientHeight;
  // Tela com a resolução da janela: o texto do minimapa fica nítido em tela de alta densidade
  const densidade = window.devicePixelRatio || 1;
  conteudo.style.height = `${altura}px`;
  tela.style.height = `${altura}px`;
  tela.width = Math.round(largura * densidade);
  tela.height = Math.round(altura * densidade);
  const ctx = tela.getContext('2d');
  ctx.setTransform(densidade, 0, 0, densidade, 0, 0);
  ctx.clearRect(0, 0, largura, altura);
  if (linhas.length) {
    const separadores = estado.texto.match(/\r?\n/g) || [];
    const passo = altura / linhas.length;
    const espessura = Math.max(passo - 0.6, 0.8);  // um pequeno vão entre as linhas
    let inicio = 0;
    linhas.forEach((texto, indice) => {
      const y = indice * passo;
      let x = 0;
      let j = 0;
      while (j < texto.length && x < largura) {
        const tipo = estado.tipos[inicio + j];
        let k = j + 1;
        while (k < texto.length && estado.tipos[inicio + k] === tipo) k++;
        const pedaco = texto.slice(j, k);
        const comprimento = Math.min(pedaco.length, largura - x);
        if (pedaco.trim()) {
          ctx.fillStyle = corDeSintaxe(tipo);
          ctx.fillRect(x, y, comprimento, espessura);
        }
        x += comprimento;
        j = k;
      }
      inicio += texto.length + (separadores[indice] || '').length;
    });
  }
  atualizarJanelaDoMapa();
}

// Clicar ou arrastar no minimapa leva a rolagem para aquele ponto do arquivo.
function ligarMinimapa() {
  const caixa = $('minimapa');
  const conteudo = $('minimapa-conteudo');
  const irParaPonto = (evento) => {
    const corpo = $('codigo');
    const retangulo = caixa.getBoundingClientRect();
    const y = evento.clientY - retangulo.top + caixa.scrollTop;
    const proporcao = Math.min(Math.max(y / (conteudo.offsetHeight || 1), 0), 1);
    corpo.scrollTop = proporcao * corpo.scrollHeight - corpo.clientHeight / 2;
    atualizarJanelaDoMapa();
  };
  let arrastando = false;
  caixa.onpointerdown = (evento) => {
    arrastando = true;
    caixa.setPointerCapture(evento.pointerId);
    irParaPonto(evento);
  };
  caixa.onpointermove = (evento) => {
    if (arrastando) irParaPonto(evento);
  };
  const soltar = () => { arrastando = false; };
  caixa.onpointerup = soltar;
  caixa.onpointercancel = soltar;
  // O minimapa muda de tamanho quando a divisória se move: redesenha junto.
  let quadro = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(desenharMinimapa);
  }).observe(caixa);
}

// A dica que segue o mouse: qualquer elemento com data-dica mostra o texto dela.
function ligarDicas() {
  const dica = $('dica');
  document.addEventListener('mouseover', (evento) => {
    const alvo = evento.target.closest ? evento.target.closest('[data-dica]') : null;
    if (!alvo) {
      dica.hidden = true;
      return;
    }
    dica.textContent = alvo.dataset.dica;
    dica.hidden = false;
  });
  document.addEventListener('mousemove', (evento) => {
    if (dica.hidden) return;
    const x = Math.min(evento.clientX + 14, window.innerWidth - dica.offsetWidth - 8);
    const y = Math.min(evento.clientY + 16, window.innerHeight - dica.offsetHeight - 8);
    dica.style.left = `${Math.max(8, x)}px`;
    dica.style.top = `${Math.max(8, y)}px`;
  });
}

