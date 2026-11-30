function importsDoArquivo(caminho) {
  const extensao = caminho.split('.').pop().toLowerCase();
  const padrao = extensao === 'py' ? /^(from\s+[\w.]+\s+import\s|import\s+[\w.])/
    : extensao === 'js' ? /^import[\s{'"*]/
      : null;
  if (!padrao) return [];
  return estado.texto.split(/\r?\n/)
    .map((texto, i) => ({ linha: i + 1, texto: texto.trim() }))
    .filter((l) => padrao.test(l.texto))
    .map((l) => ({ linha: l.linha, texto: l.texto.length > 90 ? `${l.texto.slice(0, 87)}...` : l.texto }));
}

function desenharIndice(dados, corpo) {
  const importacoes = importsDoArquivo(dados.arquivo).map((imp) => ({
    numero: imp.linha, inicio: 0, nome: imp.texto, grupo: 'import',
    rotulo: rotuloDoTipo('import'), cor: corDoTipo('import'), info: '',
  }));
  const itens = [...dados.definicoes.filter((definicao) => ORDEM_DOS_TIPOS.includes(definicao.tipo)).map((definicao) => ({
    numero: definicao.linha, inicio: 0, nome: definicao.nome, grupo: definicao.tipo,
    rotulo: rotuloDoTipo(definicao.tipo), cor: corDoTipo(definicao.tipo),
    info: definicao.em_funcao ? `${t('analise.codigo.indice.dentro_de', [definicao.em_funcao])}` : '',
  })), ...importacoes].sort((a, b) => a.numero - b.numero);
  const tipos = [...new Set(itens.map((item) => item.grupo))];
  abaDeLista(corpo, {
    chave: 'indice',
    titulo: `${t('analise.codigo.indice.indice_do_codigo_neste_arquivo', [numero(itens.length)])}`,
    antes: () => {},
    legendaTexto: COM_BORDA
      ? t('analise.codigo.indice.o_que_o_arquivo_define')
      : t('analise.codigo.indice.o_que_o_arquivo_define_2'),
    pontos: itens.map((item) => ({
      linha: item.numero, cor: item.cor, dica: `${t('analise.codigo.indice.linha', [item.rotulo, item.nome, item.numero])}`,
    })),
    total: Math.max(dados.resumo.linhas, 1),
    grupos: ORDEM_DOS_TIPOS.filter((tipo) => tipos.includes(tipo)).map((tipo) => ({
      rotulo: rotuloDoTipo(tipo), cor: corDoTipo(tipo), quantos: itens.filter((item) => item.grupo === tipo).length,
    })),
    legenda: ORDEM_DOS_TIPOS.map((tipo) => ({
      rotulo: rotuloDoTipo(tipo), cor: corDoTipo(tipo), quantos: itens.filter((item) => item.grupo === tipo).length,
    })),
    itens,
    vazio: t('analise.codigo.indice.nada_definido_neste_arquivo'),
    grupoDe: (item) => item.grupo,
    tituloDoGrupo: tituloDeTipo,
    ordemDosGrupos: (mapa) => ORDEM_DOS_TIPOS.filter((tipo) => mapa.has(tipo)),
    desenharItem: (item) => itemDaLista(item),
  });
}

// A aba Referências: termos do glossário e usos por nome. As definições ficam no Índice do código (D43).
function desenharReferencias(dados, corpo) {
  const linhas = estado.texto.split(/\r?\n/);
  const listas = listasDeMarcas();
  // Uma linha vira um cartão por grupo (termo ou uso), com todas as marcas dela: a mesma linha não repete.
  const todas = [];
  for (const chave of ['termo', 'uso']) {
    const porLinha = new Map();
    for (const marca of listas[chave]) {
      if (!porLinha.has(marca.numero)) porLinha.set(marca.numero, { ...marca, grupo: chave, destaques: [] });
      porLinha.get(marca.numero).destaques.push(marca);
    }
    todas.push(...porLinha.values());
  }
  todas.sort((a, b) => a.numero - b.numero || a.inicio - b.inicio);
  abaDeLista(corpo, {
    chave: 'referencias',
    titulo: `${t('analise.codigo.indice.referencias_neste_arquivo', [numero(listas.termo.length + listas.uso.length)])}`,
    antes: () => {},
    legendaTexto: t('analise.codigo.indice.os_termos_do_glossario_e'),
    pontos: todas.map((marca) => ({
      linha: marca.numero, cor: marca.cor, dica: `${t('analise.codigo.indice.linha', [ROTULO_DA_MARCA[marca.grupo], marca.nome, marca.numero])}`,
    })),
    total: Math.max(dados.resumo.linhas, 1),
    grupos: ['termo', 'uso'].filter((g) => listas[g].length).map((g) => ({
      rotulo: TITULOS_DAS_MARCAS[g].toLowerCase(),
      cor: corVar(COR_DA_MARCA[g]),
      quantos: listas[g].length,
      classe: 'borda-referencia',
    })),
    legenda: ['termo', 'uso'].map((g) => ({
      rotulo: ROTULO_DA_MARCA[g], cor: corVar(COR_DA_MARCA[g]), quantos: listas[g].length, classe: 'borda-referencia',
    })),
    itens: todas,
    vazio: t('analise.codigo.indice.nenhuma_referencia_neste_arquivo'),
    grupoDe: (marca) => marca.grupo,
    tituloDoGrupo: (g) => TITULOS_DAS_MARCAS[g],
    ordemDosGrupos: (mapa) => ['termo', 'uso'].filter((g) => mapa.has(g)),
    desenharItem: (marca, modo) => itemDeMarca(marca, linhas, modo === 'codigo'),
  });
}

function desenharOperacoesDeDisco(dados, corpo) {
  // Só as 9 operações da pauta: o que não estiver no mapa (o «Deleta» genérico) não entra.
  const operacoes = (dados.operacoes_disco || []).filter((operacao) => OPERACOES_DE_DISCO[operacao.tipo]);
  const info = (operacao) => OPERACOES_DE_DISCO[operacao.tipo] || { rotulo: operacao.tipo, cor: 'cinza' };
  const porTipo = new Map();
  for (const operacao of operacoes) porTipo.set(operacao.tipo, (porTipo.get(operacao.tipo) || 0) + 1);
  abaDeLista(corpo, {
    chave: 'disco',
    titulo: `${t('analise.codigo.indice.operacoes_de_disco_neste_arquivo', [numero(operacoes.length)])}`,
    antes: () => {},
    legendaTexto: t('analise.codigo.indice.o_que_este_arquivo_mexe'),
    pontos: operacoes.map((operacao) => ({
      linha: operacao.linha, cor: corVar(info(operacao).cor), dica: `${t('comum.linha', [info(operacao).rotulo, operacao.linha])}`,
    })),
    total: Math.max(dados.resumo.linhas, 1),
    // Os grupos seguem a ordem da faixa (vermelho até o azul), e não a ordem em que aparecem no arquivo.
    grupos: Object.keys(OPERACOES_DE_DISCO).filter((tipo) => porTipo.has(tipo)).map((tipo) => ({
      rotulo: OPERACOES_DE_DISCO[tipo].rotulo,
      cor: corVar(OPERACOES_DE_DISCO[tipo].cor),
      quantos: porTipo.get(tipo),
    })),
    legenda: Object.entries(OPERACOES_DE_DISCO).map(([tipo, op]) => ({
      rotulo: op.rotulo, cor: corVar(op.cor), quantos: porTipo.get(tipo) || 0,
    })),
    itens: operacoes,
    vazio: t('analise.codigo.indice.este_arquivo_nao_mexe_no'),
    grupoDe: (operacao) => operacao.tipo,
    tituloDoGrupo: (tipo) => {
      const rotulo = OPERACOES_DE_DISCO[tipo] ? OPERACOES_DE_DISCO[tipo].rotulo : tipo;
      return rotulo.charAt(0).toUpperCase() + rotulo.slice(1);
    },
    ordemDosGrupos: (mapa) => Object.keys(OPERACOES_DE_DISCO).filter((tipo) => mapa.has(tipo)),
    desenharItem: (operacao) => itemDeOperacao(operacao),
  });
}

