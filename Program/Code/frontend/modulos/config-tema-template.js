// ═══════════════════════════════════ TEMPLATE: Configurações → Temas ══
// Markup da categoria que escolhe e edita o conjunto de cores da interface.
//
// Injetado por JS, e não escrito no `index.html`, porque o shell já passou das
// 500 linhas da AMF — mesmo motivo dos outros `*-template.js`.
//
// ⛔ Registrar aqui NÃO exige tocar em `config-categorias.js`: ele foi feito
// exatamente para isso. Quem acrescenta categoria chama `registrarCategoriaConfig`
// e pronto; a posição no trilho é a ordem de carga do <script> no index.html.
//
// ⚠️ "Tema" aqui é o conjunto de cores do PRÓPRIO VibeCoding. Não confundir com
// o "Estilo" e a "Paleta" do Designer, que são assets do projeto do usuário —
// aquilo descreve a interface que ele está construindo, isto descreve a
// interface em que ele constrói. Ver a base de terminologia do projeto.
//
// A lista de temas e o editor de cores são DESENHADOS PELO JS
// (`config-tema.js`): os temas do usuário moram no `temas.json`, e a lista
// muda quando ele cria, renomeia ou exclui um.

// Os temas de fábrica — os presets. A ordem aqui é a ordem dos cartões na tela:
// do padrão para os alternativos.
//
// As amostras são os únicos hexadecimais escritos à mão no frontend fora das
// três exceções conhecidas, e são legítimas: cada cartão mostra as cores de um
// tema que NÃO está aplicado, então não dá para lê-las do `:root` — o `:root`
// só conhece o tema atual. São um retrato do arquivo, não uma cor de interface.
// A ordem da amostra é a de `TEMA_TOKENS_DA_AMOSTRA` (config-tema.js): fundo,
// superfície, azul, verde.
const TEMAS_DE_FABRICA = [
  { chave: 'ardosia', rotulo: t('config.tema.ardosia'),
    dica: t('config.tema.azul_ardosia_o_tema_com'),
    amostra: ['#2C3E50', '#34495E', '#3498DB', '#2ECC71'] },
  { chave: 'carvao',  rotulo: t('config.tema.carvao'),
    dica: t('config.tema.mais_escuro_e_neutro_sem'),
    amostra: ['#17191C', '#212429', '#4DABEB', '#3ED680'] },
  { chave: 'papel',   rotulo: t('config.tema.papel'),
    dica: t('config.tema.claro_com_fundo_de_papel'),
    amostra: ['#F2EFE9', '#FBFAF7', '#156EA7', '#16854A'] },
  { chave: 'dracula', rotulo: t('config.tema.dracula'),
    dica: t('config.tema.o_mais_escuro_dos_cinco'),
    amostra: ['#282A36', '#343746', '#BD93F9', '#50FA7B'] },
  { chave: 'obsidiana', rotulo: t('config.tema.obsidiana'),
    dica: t('config.tema.quase_o_carvao_mesmas_cores'),
    amostra: ['#14121B', '#1E1A26', '#4DABEB', '#3ED680'] },
];

(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  registrarCategoriaConfig({
    chave: 'tema',
    rotulo: t('config.tema.temas'),
    icone: '◐',
    resumo: t('config.tema.as_cores_da_interface_do'),
    conteudo: `
      <div class="config-cartao" data-config-busca="tema cor cores aparencia claro escuro novo renomear">
        <div class="config-cartao-cabecalho">
          <div class="config-cartao-titulo">${t('config.tema.tema_da_interface')}</div>
          <p class="config-cartao-dica">
            ${t('config.tema.vale_para_o_programa_inteiro')}
          </p>
        </div>

        <div class="config-tema-lista" id="cfg-tema-lista"></div>

        <div class="config-tema-novo">
          <button type="button" class="btn btn-muted btn-sm" id="cfg-tema-novo">${t('config.tema.novo_tema')}</button>
          <span class="config-nota">${t('config.tema.novo_tema_nota')}</span>
        </div>

        <p class="config-nota">
          ${t('config.tema.o_terminal_embutido_continua_escuro')}
        </p>
      </div>

      <div class="config-cartao" id="cfg-tema-editor" data-config-busca="cor cores seletor fundo texto azul"></div>`,
    acoes: ('<button class="btn btn-positive" id="btn-save-tema">' + t('config.tema.salvar_tema') + '</button>'),
  });
})();
