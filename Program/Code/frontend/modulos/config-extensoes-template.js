// ═════════════════════ TEMPLATE: Configurações → Arquivos que o programa lê
// Markup da categoria que decide o que o programa nem enxerga, o que ele conta
// como código e o que cada parte dele lê. Quatro vistas; um arquivo JSON por
// vista que grava (D12) — dá para editar cada um à mão:
//
//   Nunca ler       → Internal/config/arquivos-que-o-programa-le-nunca-ler.json
//   O que é código  → …-o-que-e-codigo.json
//   Exceções        → …-excecoes.json (Acrescentar e Retirar por parte, D39)
//   Quem lê o quê   → só leitura, sem arquivo (D38)
//
// Injetado por JS, e não escrito no `index.html`, porque o shell já passou das
// 500 linhas da AMF — mesmo motivo dos outros `*-template.js`.
//
// Por que isto é configuração e não uma decisão fechada no código:
// **"isto é código?" não é decidível pelo programa.** Um `.md` que é prompt de
// agente é código do projeto; um `README.md` não é.
//
// ⚠️ A CHAVE CONTINUA `extensoes`, e só o RÓTULO mudou (era "Extensões e pastas
// ignoradas" até 23/09/2026). A chave casa com `tab-order.json`,
// `_CONFIG_RESTAURADORES`, `btn-reset-extensoes` e `config-secao-extensoes` —
// renomeá-la some com a categoria sem erro nenhum.
//
// ⚠️ "Aparência: onde procurar" deixou de ser categoria: as duas listas dela
// são as linhas "Busca visual" de Quem lê o quê. A tabela de exceções de
// quatro colunas também saiu — cada coluna virou uma linha.
//
// O comportamento mora em `config-extensoes.js` (a casca, com o estado) e em
// `config-arquivos-lidos-nunca.js`, `-codigo.js`, `-excecoes.js` e `-quem.js`
// (uma vista cada).
(function () {
  if (typeof registrarCategoriaConfig !== 'function') return;

  // A linha de pílulas do cabeçalho: onde aquela lista vale.
  const abas = (ligadas) => `
    <div class="ext-abas">
      <span class="rot">${t('config.extensoes.vale_em')}</span>
      ${ligadas.map(a => `<span class="ext-aba">${a}</span>`).join('')}
    </div>`;

  const TODAS_AS_ABAS = [t('config.extensoes.projeto_resumo'), t('config.extensoes.mapas'), t('comum.automacao'), t('comum.arquivos'),
                         t('config.extensoes.analise'), t('comum.aparencia')];

  const BUSCA = t('config.extensoes.extensao_extensoes_arquivo_pasta_ign');

  const nota = arquivo => `
    <p class="config-nota">${t('config.extensoes.gravado_em_internal_config_da', [arquivo])}</p>`;

  const variacoes = lista => `
    <div class="ext-variacoes hidden" data-variacoes="${lista}"></div>`;

  registrarCategoriaConfig({
    chave: 'extensoes',
    rotulo: t('config.extensoes.arquivos_que_o_programa_le'),
    icone: '▦',
    resumo: t('config.extensoes.vale_para_todos_os_projetos'),
    conteudo: `
      <div class="mapa-toggle" id="ext-vistas">
        <button class="mapa-toggle-btn active" data-ext-vista="nunca">${t('config.extensoes.nunca_ler')}</button>
        <button class="mapa-toggle-btn" data-ext-vista="codigo">${t('config.extensoes.o_que_e_codigo')}</button>
        <button class="mapa-toggle-btn" data-ext-vista="excecoes">${t('config.extensoes.excecoes')}</button>
        <button class="mapa-toggle-btn" data-ext-vista="quem">${t('config.extensoes.quem_le_o_que')}</button>
      </div>

      <!-- ─────────── Nunca ler ─────────── -->
      <div class="ext-vista" id="ext-vista-nunca">
        ${nota('arquivos-que-o-programa-le-nunca-ler.json')}

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">${t('config.extensoes.pastas_por_nome')}</div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.em_qualquer_profundidade_com_tudo')}
            </p>
            ${abas(TODAS_AS_ABAS)}
          </div>
          <div class="ext-linha-add">
            <input class="ext-input" id="ext-add-pastas_ignoradas"
                   placeholder="${t('config.extensoes.nome_da_pasta_ex_node')}">
            <button class="btn btn-primary btn-sm" data-ext-add="pastas_ignoradas">${t('config.extensoes.acrescentar')}</button>
            <button class="btn-variacao-tudo" type="button" data-ext-ver-variacoes="pastas_ignoradas">${t('config.extensoes.variacoes')}</button>
          </div>
          ${variacoes('pastas_ignoradas')}
          <div class="ext-chips" id="ext-chips-pastas_ignoradas"></div>
          <p class="config-nota">
            ${t('config.extensoes.as_variacoes_marcadas_entram_junto')}
          </p>
        </div>

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">${t('config.extensoes.arquivos_por_nome')}</div>
            <p class="config-cartao-dica">${t('config.extensoes.o_arquivo_em_si_com')}</p>
            ${abas(TODAS_AS_ABAS)}
          </div>
          <div class="ext-linha-add">
            <input class="ext-input" id="ext-add-arquivos_ignorados"
                   placeholder="${t('config.extensoes.nome_do_arquivo_ex_readme')}">
            <button class="btn btn-primary btn-sm" data-ext-add="arquivos_ignorados">${t('config.extensoes.acrescentar')}</button>
            <button class="btn-variacao-tudo" type="button" data-ext-ver-variacoes="arquivos_ignorados">${t('config.extensoes.variacoes')}</button>
          </div>
          ${variacoes('arquivos_ignorados')}
          <div class="ext-chips" id="ext-chips-arquivos_ignorados"></div>
          <p class="config-nota">
            ${t('config.extensoes.marcando_as_tres_primeiras_variacoes')}
          </p>
        </div>

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">${t('config.extensoes.extensoes')}</div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.o_arquivo_some_de_todas')}
            </p>
            ${abas(TODAS_AS_ABAS)}
          </div>
          <div class="ext-linha-add">
            <input class="ext-input" id="ext-add-extensoes_ignoradas" placeholder="${t('config.extensoes.extensao_ex_png')}">
            <button class="btn btn-primary btn-sm" data-ext-add="extensoes_ignoradas">${t('config.extensoes.acrescentar')}</button>
          </div>
          <div class="ext-chips" id="ext-chips-extensoes_ignoradas"></div>
          <p class="config-nota">
            ${t('config.extensoes.tracejado_veio_de_fabrica_a')}
          </p>
        </div>
      </div>

      <!-- ─────────── O que é código ─────────── -->
      <div class="ext-vista hidden" id="ext-vista-codigo">
        <p class="config-nota">
          ${t('config.extensoes.gravado_em_internal_config_arquivos')}
        </p>

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">${t('comum.linguagens')}</div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.a_lista_de_codigo_abra')}
            </p>
          </div>
          <div class="ext-linha-add ext-linha-add--larga">
            <input class="ext-input" id="ext-add-linguagem-nome" placeholder="${t('config.extensoes.nome_ex_astro')}">
            <input class="ext-input ext-input--curta" id="ext-add-linguagem-ext" placeholder="${t('config.extensoes.1_extensao_astro')}">
            <button class="btn btn-primary btn-sm" id="btn-ext-add-linguagem">${t('config.extensoes.adicionar_linguagem')}</button>
          </div>
          <div class="rc-config-groups config-ext-grupos" id="ext-grupos-linguagens"></div>
        </div>

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">${t('config.extensoes.formatos_especiais')}</div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.nao_sao_linguagem_mas_podem')}
            </p>
          </div>
          <div class="ext-linha-add ext-linha-add--larga">
            <input class="ext-input" id="ext-add-formato" placeholder="${t('config.extensoes.formato_ex_csv')}">
            <button class="btn btn-primary btn-sm" id="btn-ext-add-formato">${t('config.extensoes.adicionar_formato')}</button>
          </div>
          <div class="ext-chips" id="ext-formatos"></div>
        </div>

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">${t('config.extensoes.extensoes_soltas')}</div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.extensao_que_conta_como_codigo')}
            </p>
          </div>
          <div class="ext-linha-add ext-linha-add--larga">
            <input class="ext-input" id="ext-add-solta" placeholder="${t('config.extensoes.extensao_ex_tpl')}">
            <button class="btn btn-primary btn-sm" id="btn-ext-add-solta">${t('config.extensoes.adicionar_extensao')}</button>
          </div>
          <div class="ext-chips" id="ext-chips-soltas"></div>
        </div>

        <div class="config-cartao" data-config-busca="${BUSCA}">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">
              ${t('config.extensoes.o_que_cada_numero_conta')} <span class="ext-selo-cab">${t('config.extensoes.so_leitura')}</span>
            </div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.os_quatro_numeros_de_projeto')}
            </p>
          </div>
          <table class="ext-tabela">
            <thead><tr>
              <th style="width:30%">${t('config.extensoes.numero')}</th><th style="width:17%">${t('config.extensoes.filtro')}</th><th>${t('config.extensoes.o_que_entra')}</th>
            </tr></thead>
            <tbody>
              <tr><td><b>${t('comum.pastas')}</b></td>
                  <td><span class="ext-selo tudo">${t('config.extensoes.sem_filtro')}</span></td>
                  <td>${t('config.extensoes.todas_inclusive_as_vazias')}</td></tr>
              <tr><td><b>${t('comum.arquivos')}</b></td>
                  <td><span class="ext-selo tudo">${t('config.extensoes.sem_filtro')}</span></td>
                  <td>${t('config.extensoes.todo_arquivo_que_nao_esta')}</td></tr>
              <tr><td><b>${t('config.extensoes.linhas_de_codigo')}</b></td>
                  <td><span class="ext-selo filtra">${t('config.extensoes.sua_lista')}</span></td>
                  <td>${t('config.extensoes.o_que_estiver_marcado_em')}</td></tr>
              <tr><td><b>${t('comum.linguagens')}</b></td>
                  <td><span class="ext-selo filtra">${t('config.extensoes.so_linguagem')}</span></td>
                  <td>${t('config.extensoes.exclui_os_formatos_especiais_md')}</td></tr>
              <tr><td>${t('config.extensoes.mapas_treemap_sunburst')}</td>
                  <td><span class="ext-selo filtra">${t('config.extensoes.sua_lista')}</span></td>
                  <td>${t('config.extensoes.a_mesma_lista_e_o')}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ─────────── Exceções ─────────── -->
      <!-- Os cartões (um por parte) são gerados por config-arquivos-lidos-excecoes.js
           a partir de EXT_PARTES: acrescentar uma parte é acrescentar um item lá. -->
      <div class="ext-vista hidden" id="ext-vista-excecoes">
        ${nota('arquivos-que-o-programa-le-excecoes.json')}
        <p class="config-cartao-dica exc-intro">
          ${t('config.extensoes.cada_parte_comeca_numa_lista')}
        </p>
        <div class="exc-cartoes" id="ext-excecoes"></div>
      </div>

      <!-- ─────────── Quem lê o quê ─────────── -->
      <div class="ext-vista hidden" id="ext-vista-quem">
        <div class="config-cartao" data-config-busca="${BUSCA} busca visual aparencia documentacao usos subagentes mcp remover contexto">
          <div class="config-cartao-cabecalho">
            <div class="config-cartao-titulo">
              ${t('config.extensoes.cada_parte_do_programa_e')} <span class="ext-selo-cab">${t('config.extensoes.so_leitura')}</span>
            </div>
            <p class="config-cartao-dica">
              ${t('config.extensoes.contexto_sem_leitura_nao_tem')}
            </p>
          </div>
          <table class="ext-tabela ext-tabela--leitores">
            <thead><tr>
              <th style="width:20%">${t('config.extensoes.quem_le')}</th><th style="width:12%">${t('config.extensoes.pasta')}</th>
              <th style="width:11%">${t('config.extensoes.nunca_ler')}</th><th style="width:11%">${t('comum.remover')}</th>
              <th style="width:20%">${t('comum.contexto_sem_leitura')}</th><th>${t('config.extensoes.o_que_le')}</th>
            </tr></thead>
            <tbody id="ext-leitores"></tbody>
          </table>
        </div>
      </div>`,
    acoes: ('<button class="btn btn-positive" id="btn-save-extensoes">' + t('config.extensoes.salvar_arquivos_lidos') + '</button>'),
  });
})();
