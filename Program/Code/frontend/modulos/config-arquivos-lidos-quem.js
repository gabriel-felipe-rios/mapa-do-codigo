// ═══════════ Configurações → Arquivos que o programa lê → QUEM LÊ O QUÊ ══
// SÓ LEITURA (D38): uma linha por parte do programa que lê arquivo, e o que
// ela obedece. Não grava nada e não tem arquivo — o que se edita mora em
// Exceções (`config-arquivos-lidos-excecoes.js`). «Quem lê o quê, legal, ele
// ficou só informativo agora, tá certo».
//
// ⚠️ A TABELA DIZ O QUE O CÓDIGO FAZ HOJE. Mudou a regra de leitura num destes
// lugares, mude a linha aqui junto — é a única tela que junta todas:
//   · Contagem e mapas → `indexacao.scan_workspace`, `analise_grafo`, `complexidade`
//   · Documentação Técnica → `rotinas_leitura` + `rotinas_config.lista_das_rotinas`
//   · Busca visual → `aparencia.py` (pasta e arquivo de Nunca ler valem; extensão não)
//   · Busca de usos → `indexacao.find_symbol_usages`
//   · Operações de disco → `analise.scan_file_io` (só Remover; o conjunto `CODE_EXTS`)
//   · Subagentes e MCP → `ferramentas_subagentes_*` (`_sub_escopo`, `_sub_ignore_checker`)
//
// «Contexto sem leitura» não tem liga/desliga geral: o controle é o «Mesmo
// assim, pode ler» de cada item, em Projeto (D45).

const EXT_OBEDECE   = '<span class="ext-selo filtra">obedece</span>';
const EXT_IGNORA    = '<span class="ext-selo tudo">ignora</span>';
const EXT_DESCRICAO = ('<span class="ext-selo filtra">' + t('config.arquivos.lidos.quem.le_a_descricao') + '</span>');

const _extN = lista => t('rotinas.comum.n_extensoes', [lista.length]);

const EXT_LEITORES = [
  { chave: 'contagem', nome: t('config.arquivos.lidos.quem.contagem_e_mapas'),
    onde: t('config.arquivos.lidos.quem.projeto_resumo_mapas_analise_complex'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: EXT_OBEDECE, remover: EXT_OBEDECE,
    contexto: ('<span class="ext-selo filtra">' + t('config.arquivos.lidos.quem.indexado_pula') + '</span>' + ' ' + '<span class="ext-selo tudo">' + t('config.arquivos.lidos.quem.completo_conta') + '</span>'),
    le: () => `<span class="ext-selo filtra">${t('config.arquivos.lidos.quem.lista_de_codigo')}</span> ${_extN(_extListaDeCodigo())}` },
  { chave: 'documentacao_tecnica', nome: t('comum.documentacao_tecnica'),
    onde: t('comum.automacao'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: EXT_OBEDECE, remover: EXT_OBEDECE, contexto: EXT_DESCRICAO,
    le: () => `${t('config.arquivos.lidos.quem.lista_de_codigo_excecoes', [_extN(_extListaDaParte('documentacao_tecnica'))])}` },
  { chave: 'busca_visual_codigo', nome: t('config.arquivos.lidos.quem.busca_visual_texto_e_cor'),
    onde: t('comum.aparencia'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: ('<span class="ext-selo tudo">' + t('config.arquivos.lidos.quem.ignora_as_extensoes') + '</span>'),
    remover: EXT_OBEDECE, contexto: EXT_IGNORA,
    le: () => `${t('config.arquivos.lidos.quem.lista_da_busca_visual_excecoes', [_extN(_extListaDaParte('busca_visual_codigo'))])}` },
  { chave: 'busca_visual_imagens', nome: t('config.arquivos.lidos.quem.busca_visual_imagem'),
    onde: t('comum.aparencia'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: ('<span class="ext-selo tudo">' + t('config.arquivos.lidos.quem.ignora_as_extensoes') + '</span>'),
    remover: EXT_OBEDECE, contexto: EXT_IGNORA,
    le: () => `${t('config.arquivos.lidos.quem.lista_de_imagens_excecoes', [_extN(_extListaDaParte('busca_visual_imagens'))])}` },
  { chave: 'busca_de_usos', nome: t('config.arquivos.lidos.quem.busca_de_usos'),
    onde: t('config.arquivos.lidos.quem.analise_simbolos_me_usam'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: EXT_OBEDECE, remover: EXT_OBEDECE, contexto: EXT_IGNORA,
    le: () => `${t('config.arquivos.lidos.quem.lista_da_busca_de_usos', [_extN(_extListaDaParte('busca_de_usos'))])}` },
  { chave: 'mapa_de_io', nome: t('comum.operacoes_de_disco'),
    onde: t('config.arquivos.lidos.quem.mapas_operacoes_de_disco'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: EXT_IGNORA, remover: EXT_OBEDECE, contexto: EXT_IGNORA,
    le: t('config.arquivos.lidos.quem.o_conjunto_dele_20_extensoes') },
  { chave: 'subagentes_e_mcp', nome: t('config.arquivos.lidos.quem.subagentes_e_mcp'),
    onde: t('config.arquivos.lidos.quem.chat_fila_grep_ler_arquivo'),
    pasta: t('config.arquivos.lidos.quem.de_trabalho'), nunca: EXT_IGNORA, remover: EXT_OBEDECE, contexto: EXT_DESCRICAO,
    le: t('config.arquivos.lidos.quem.tudo_menos_binario_no_grep') },
];

function _extQuemDesenhar() {
  const corpo = document.getElementById('ext-leitores');
  if (!corpo || !_extExcecoes || !_extCodigo) return;
  corpo.innerHTML = EXT_LEITORES.map(l => `
    <tr>
      <td><div class="leitor-nome">${escapeHtml(l.nome)}</div>
          <div class="leitor-onde">${l.onde}</div></td>
      <td>${l.pasta}</td>
      <td>${l.nunca}</td>
      <td>${l.remover}</td>
      <td>${l.contexto}</td>
      <td>${typeof l.le === 'function' ? l.le() : l.le}</td>
    </tr>`).join('');
}
