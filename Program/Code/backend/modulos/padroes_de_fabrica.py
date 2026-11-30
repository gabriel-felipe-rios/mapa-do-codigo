"""Os valores que o programa usa quando o usuário ainda não escolheu outro.

"Padrão de fábrica" é o número ou endereço que vale enquanto ninguém mexeu na
configuração. Antes daqui existir, cada um deles estava escrito à mão no ponto
de uso: `'http://localhost:1234'` aparecia em doze arquivos do backend e em
mais três da tela, e o `4` do paralelismo em seis. Mudar um padrão era caçar
todas as cópias e torcer para não esquecer nenhuma.

Mora num módulo irmão de `constantes.py`, e não dentro dele, pelo mesmo motivo
que `caminhos.py`: `constantes.py` guarda ONDE as coisas do programa ficam, e
isto aqui é outro assunto — QUANTO/QUAL valor elas assumem por padrão. O
reexport lá (`from .padroes_de_fabrica import *`) é o que mantém
`from .constantes import *` funcionando em todo o backend sem alteração
nenhuma nos consumidores.

⚠️ Padrão de fábrica NÃO é o valor em uso. Quem lê o valor em uso lê a
configuração (os arquivos de `Internal/config/`) e cai AQUI só quando não há nada
gravado. Trocar um número daqui não muda a escolha de quem já configurou.

⚠️ A tela tem a cópia dela em `frontend/modulos/constantes.js`. Os dois lados
não conversam em tempo de execução — o frontend não importa Python —, então os
valores que aparecem nos dois estão marcados lá com o nome do irmão daqui. Ao
mudar um deles, mude os dois.
"""

# ── LM Studio ────────────────────────────────────────────────────────────────
# O endereço onde o LM Studio escuta na instalação padrão dele. O usuário pode
# trocar em Configurações; isto é só o ponto de partida.
ENDERECO_PADRAO_DO_LM_STUDIO = 'http://localhost:1234'

# O SDK da OpenAI exige uma chave de API, e o LM Studio (que fala o mesmo
# protocolo) aceita qualquer uma e a ignora. Este valor fixo é o que o próprio
# LM Studio sugere na documentação dele — não é segredo e não sai da máquina.
CHAVE_DA_API_DO_LM_STUDIO = 'lm-studio'

# O sufixo que transforma o endereço do LM Studio na URL da API compatível com
# a OpenAI. Quem monta cliente não escreve isto: chama `llm_cliente.py`.
SUFIXO_DA_API_COMPATIVEL = '/v1'


# ── Paralelismo das rotinas com modelo ───────────────────────────────────────
# Quantas chamadas a Documentação Técnica, o Resumo de Pastas, o Glossário e a
# Pipeline fazem ao mesmo tempo. O teto não é estético: cada linha de paralelismo é
# uma chamada simultânea ao LM Studio, e passar do que a máquina aguenta faz as
# respostas degradarem em vez de acelerarem.
PARALELISMO_PADRAO  = 4
PARALELISMO_MAXIMO  = 8
PARALELISMO_MINIMO  = 1


# ── Limites em tokens ────────────────────────────────────────────────────────
# Quanto o modelo pode devolver numa chamada — vira o `max_tokens` da
# requisição. É o padrão de fábrica do campo `teto_saida` dos limites.
TETO_DE_SAIDA_PADRAO = 8000


# ── Ferramentas dos subagentes ───────────────────────────────────────────────
# Os tetos de cada ferramenta. Eram dezoito literais espalhados por
# `ferramentas_subagentes.py`, `embedding.py`, `glossario_indice.py`,
# `subagentes.py` e `fila/execucao.py` — invisíveis, sem tela nenhuma.
#
# ⚠️ A REGRA DA UNIDADE, e ela não é decorativa:
#
#   **byte** para o limite que protege a MÁQUINA — o que decide se vale a pena
#   abrir o arquivo. Não dá para converter em token: contar token exige ter
#   aberto o arquivo, que é exatamente o que se quer evitar.
#
#   **token** para o limite que protege a JANELA DE CONTEXTO — o que recorta o
#   que vai ao modelo. Janela se mede em token, e caractere não diz quanto de
#   janela custa: 400 linhas de CSS e 400 de Python denso não custam o mesmo.
#
#   **caractere** só onde o corte é de APRESENTAÇÃO, não de orçamento — a linha
#   do grep, que é uma amostra para o modelo se localizar.
# ── Servidor MCP ─────────────────────────────────────────────────────────────
# Os limites da categoria Configurações → "Servidor MCP". São do PROGRAMA e não
# do projeto — por isso moram em `settings.json` e não no `Workspace.json`; o
# que é por projeto (quais ferramentas estão ligadas) continua na aba
# Arquivos → MCPs.
#
# ⚠️ A REGRA DA UNIDADE vale igual à de baixo: token protege a janela de quem
# recebe, caractere só onde o corte é de apresentação. `mcp_cascata_nivel` não
# é nem um nem outro — é CONTAGEM de itens,
# e a unidade deles é o próprio item.
#
# ⚠️ Todos são lidos por `_mcp_limite`, e por mais ninguém. O ponto único
# existe pelo mesmo motivo do `_sub_limite`: valor ausente ou lixo cai no padrão
# de fábrica, nunca num número escrito à mão no ponto de uso.
PADROES_DO_MCP = {
    # ── Em TOKEN: protegem a janela do assistente externo ──
    #
    # ⚠️ ESTES DOIS SÃO O MOTIVO DE A CATEGORIA EXISTIR. Até 22/08/2026 o
    # servidor MCP pegava carona nos tetos de `PADROES_DAS_FERRAMENTAS`, que
    # foram dimensionados para o LM STUDIO LOCAL — uma janela de 8k a 32k. O
    # assistente externo tem uma janela muito maior, e recebia arquivo cortado
    # em 15 000 tokens sem nenhum motivo. Um teto do chat local não tem por que
    # governar quem nem passa pelo chat.
    #
    # ⚠️ O TETO DO `ler_arquivo` É MEDIDO SOBRE O TEXTO JÁ NUMERADO. O
    # `_ferr_ler_arquivo` monta `f'{n}: {linha}'` ANTES de cortar, e a numeração
    # custa ~+16% de tokens sobre o arquivo cru — `ferramentas_subagentes.py`
    # tem 19.632 crus e 22.827 numerados. Quem comparar este número com o
    # tamanho cru do arquivo erra por essa margem.
    #
    # ⚠️ 15 000 PARECE BAIXO, E É DE PROPÓSITO. O cliente MCP tem um teto
    # próprio, e ele foi cercado por medição: `indice_navegacao()` a 15.832
    # tokens CHEGOU inteira, e `pipeline()` a 19.369 foi RECUSADA. O teto do
    # programa precisa bater ANTES disso — senão o corte deixa de ser nosso,
    # que diz quanto ficou de fora e ensina a paginar com o parâmetro `linhas`,
    # e vira recusa seca do cliente, sem conteúdo nenhum. Seis dos 432 arquivos
    # deste projeto voltam cortados, e os seis dizem como ler o resto.
    'mcp_teto_ler_arquivo_tokens':    15000,
    # ⚠️ É ESTA LINHA QUE CONSERTA O `pipeline()` — e nada dentro do `pipeline`
    # foi tocado. `_sub_servir_partes` só devolve o índice das partes quando o
    # artefato INTEIRO passa do teto; com 20 000, o pipeline inteiro (19.369)
    # cabia, ia inteiro, e quem cortava era o cliente — contrariando a descrição
    # da própria ferramenta, que promete o índice das partes.
    #
    # ⚠️ Governa QUATRO ferramentas, não três: `pipeline`, `grafo_imports`,
    # `resumo_pastas` e `indice_navegacao` — esta última desde que o handler
    # dela deixou de ler o `.md` cru. Quem quiser a árvore inteira do índice de
    # navegação numa chamada só põe 16000 aqui: fica acima dos 15.497 tokens do
    # índice e ainda abaixo dos 19.369 do pipeline, que continua paginado.
    'mcp_teto_parte_tokens':          12000,
    # Quanto de um termo do glossário vai na resposta.
    # ⚠️ Era `mcp_glossario_chars`, em CARACTERE, e estava errado: a regra da
    # unidade diz que caractere só vale onde o corte é de APRESENTAÇÃO — a linha
    # do grep, que é amostra. Aqui o corte é de ORÇAMENTO: o que se recorta é o
    # que vai para dentro da janela de quem pergunta.
    'mcp_glossario_tokens':            2000,
    # O trecho de cada candidato da busca semântica. Era `[:120]` em caractere,
    # e pelo mesmo motivo virou token — é o gêmeo de
    # `busca_semantica_excerpt_tokens`, na categoria dos subagentes.
    #
    # ⚠️ NÃO CONFUNDIR COM OS DOIS 512 DO PROJETO — são três coisas diferentes,
    # e os outros dois lados já trazem esta ressalva; faltava a terceira:
    #   `pedaco_tokens` (Configurações → Rotinas, 512) — de que tamanho o texto
    #       é cortado ANTES de ir ao modelo de embedding;
    #   `embedding_truncar_tokens` (Ferramentas dos subagentes, 512) — quanto o
    #       modelo chega a VER de um texto que já chegou nele;
    #   este (Configurações → Servidor MCP) — quanto do pedaço aparece no
    #       PREVIEW da resposta do MCP.
    # Era 50, e o preview vinha cortado no meio da frase. A amostra existe para
    # o assistente decidir se vale abrir o candidato, e meia frase não decide.
    'mcp_busca_semantica_excerpt_tokens': 150,

    # ── Em CONTAGEM DE ITENS: a unidade é o próprio item ──
    # Quão fundo a cascata do `relacoes_uso` desce. Era `3` cravado dentro do
    # antigo `ferramentas_mcp.py` (hoje `server/mapa_do_codigo/ferramentas.py`),
    # sem tela nenhuma.
    'mcp_cascata_nivel':              3,
    # Quantos candidatos a `busca_semantica` traz. Era `8`, cravado na mesma
    # linha em que a fonte também estava cravada.
    'mcp_busca_semantica_candidatos': 8,
    # Relações de uso (D8): quantos itens por página, e o teto de itens por consulta.
    'mcp_relacoes_itens_por_pagina': 50,
    'mcp_relacoes_teto_total':      200,
    # Busca semântica (D9): nota mínima, em %, para um candidato ser devolvido. Era 0,65 com o modelo V1;
    # o V2 (D17, «Melhorias gerais do programa») dá notas mais baixas: as respostas certas ficam em 0,51–0,65
    # e «Onde moram as skills e notas?», a resposta fora do escopo da D9, em 0,33 (medido em 2026-11-29).
    'mcp_busca_semantica_limiar_pct': 45,
    # Sugestão de erro (D10): semelhança mínima, em %, para sugerir um nome (era 0,6 fixo).
    'mcp_sugestao_semelhanca_pct':  75,
    # Aviso de frescor (D12): 'hoje' | 'nenhum' | 'so_se_sumiu'. Texto, não número.
    'mcp_aviso_frescor':            'so_se_sumiu',
    # Glossário (D23, discussão «Melhorias gerais do programa»): mostrar os tópicos com 0 termos. Liga/desliga.
    'mcp_glossario_topicos_vazios':  True,
    # Quantos símbolos o `onde_esta` lista. Era `[:40]`.
    'mcp_onde_esta_max_simbolos':    40,
    # Quantos arquivos o `arquivos_grandes` lista. Era `[:40]`.
    'mcp_arquivos_grandes_max':      40,
    # O `io` corta em dois eixos, e os dois eram cravados: `files[:20]` e
    # `entries[:30]`. Um arquivo de I/O denso estoura os dois.
    'mcp_io_max_arquivos':           20,
    'mcp_io_max_operacoes':          30,
    #
    # ⚠️ MESMO MOTIVO DOS DOIS TETOS EM TOKEN LÁ DE CIMA. O `grep` e o
    # `listar_pasta` do MCP pegavam carona nos limites da categoria "Ferramentas
    # dos subagentes", dimensionados para a janela do LM STUDIO LOCAL, e o
    # assistente externo recebia amostra apertada sem motivo nenhum. Cada leitor
    # tem o limite dele: `_sub_limite` para o chat local, `_mcp_limite` aqui.
    #
    # Dimensionamento: `grep("TODO")` deu 110 ocorrências em 38 arquivos — com
    # 150/40 aquele resultado cabe inteiro. No pior caso, 150 linhas × 200
    # caracteres ≈ 9.000 tokens, com folga contra o teto medido do cliente.
    'mcp_grep_max_ocorrencias':     150,
    'mcp_grep_max_arquivos':         40,
    # ⚠️ Este corta SÓ a listagem da raiz, que no MCP são as pastas de trabalho
    # do projeto — três itens neste aqui. Ele praticamente nunca bate: entra por
    # simetria com o de baixo, não por necessidade. Não vale calibrar.
    'mcp_listar_pasta_primeiro_nivel': 40,
    'mcp_listar_pasta_max_itens':   200,

    # ── Em CARACTERE: corte de apresentação ──
    # A regra da unidade, a mesma que `PADROES_DAS_FERRAMENTAS` repete: caractere
    # só vale onde o corte é de APRESENTAÇÃO, nunca de orçamento de janela. A
    # linha casada do grep é amostra para o modelo se localizar — não é texto que
    # ele precise ler inteiro. Por isso o glossário e o preview da busca
    # semântica, que são orçamento, ficam em TOKEN lá em cima, e só este mora
    # aqui. Gêmeo de `grep_corte_linha_chars` (120), na categoria dos subagentes.
    'mcp_grep_corte_linha_chars':   200,
}


# ── Categoria "Servidores MCP" (os de terceiro) ──────────────────────────────
# Separada de `PADROES_DO_MCP` de propósito, e as duas NÃO se juntam: aquela são
# os limites dos DOIS servidores DO PROGRAMA (quanto cada ferramenta devolve);
# esta é o que o programa faz ao LIGAR um MCP que veio de fora. Um "Restaurar
# padrão" comum devolveria vinte números calibrados junto com um caminho de
# pasta, e o usuário só queria um dos dois.
#
# ⚠️ A GRAFIA `MCPs` É OBRIGATÓRIA — M, C, P maiúsculos, s minúsculo. É o mesmo
# texto do nome da categoria na biblioteca (`User data/MCPs/`) e do rótulo da
# sub-aba, e uma terceira grafia aqui faria o usuário procurar a pasta errada.
#
# ⚠️ Isto é o destino da PASTA, e não o do arquivo de registro. O do registro
# continua vindo do preset do assistente externo (`_destino_do_mcp`), porque ele
# varia: `.mcp.json` no Claude Code, `.cursor/mcp.json` no Cursor. Onde a pasta
# do servidor fica NÃO varia — o apontador guarda caminho absoluto, e nenhum
# assistente exige nada sobre isso.
PADROES_DOS_MCPS = {
    'mcps_destino_da_pasta': 'MCPs',
}


PADROES_DAS_FERRAMENTAS = {
    # ── Em TOKEN: protegem a janela ──
    # Governa TODA ferramenta que lê arquivo (`ler_arquivo`).
    'teto_ler_arquivo_tokens':    15000,
    # É também o teto de `ler_doc_tecnica` e `ler_resumo_pastas`, que leem por
    # seção e enchem a resposta até aqui. O teto próprio da documentação técnica
    # saiu em 2026-09: a leitura por seção não pagina mais por caractere.
    'teto_parte_tokens':           6000,
    # Era 200 caracteres, pelo mesmo motivo.
    'busca_semantica_excerpt_tokens': 50,
    # A truncagem do indexador de embeddings. Nunca teve tela — e é ela que
    # decide quanto de cada trecho o modelo de embedding chega a ver.
    'embedding_truncar_tokens':     512,

    # ── Em BYTE: protege a máquina ──
    # O grep não abre arquivo maior que isto. Fica em KB porque a decisão é
    # tomada ANTES de abrir — `os.path.getsize`, sem ler nada.
    'grep_max_kb':                  500,

    # ── Em CARACTERE: corte de apresentação ──
    # Quanto de cada linha casada o grep mostra. É amostra para o modelo se
    # localizar, não orçamento de janela.
    'grep_corte_linha_chars':       120,

    # ── Contagens ──
    'grep_max_ocorrencias':          50,
    'grep_max_arquivos':             20,
    'busca_semantica_top_k':          8,
    'relacoes_max_itens':            40,
    'listar_pasta_primeiro_nivel':   20,
    # Itens por listagem de pasta comum. Era a ÚNICA ferramenta de listagem sem
    # teto: `listar_pasta_primeiro_nivel` só cortava a listagem da RAIZ, e uma
    # pasta com milhares de entradas não ignoradas entrava inteira no histórico
    # do agente principal. Maior que os irmãos de propósito — uma listagem
    # truncada cedo demais faz o modelo pedir a mesma pasta de novo.
    'listar_pasta_max_itens':       100,
}


# ── A política de saída das rotinas ──────────────────────────────────────────
# Os dois interruptores de Configurações › "Modelo e contexto". Ligados de
# fábrica: são eles que consertam os arquivos estragados, e desligá-los é
# escolha consciente de quem sabe o que está fazendo.
#
# ⚠️ NÃO existe um terceiro interruptor de "retentar". Nunca vai existir: uma
# retentativa é uma CHAMADA A MAIS ao modelo, e isso está descartado desde a
# primeira rodada da discussão. Uma resposta que não serve vira erro na aba
# Erros da rotina — não uma segunda tentativa.
FORMATO_GARANTIDO_PADRAO = True
RESGATE_DA_RESPOSTA_PADRAO = True

# O cartão "Modelo e geração" de Configurações › Modelo e contexto. Com
# `usar_config_do_programa` desligado — o de fábrica — nada daqui vai na
# chamada e vale o que estiver no LM Studio. `None` nos `geracao_*` = "vale o
# do LM Studio".
PADROES_DO_MODELO_E_GERACAO = {
    'usar_config_do_programa': False,
    'modelo_escolhido': '',
    'pensamento_rotinas': False,
    'geracao_temperatura': None,
    'geracao_top_p': None,
    'geracao_top_k': None,
    'geracao_min_p': None,
    'geracao_repeat_penalty': None,
}


# ── Encerrar e excluir: as confirmações ─────────────────────────────────────────────
# A categoria "Encerrar e excluir" de Configurações (chave `confirmacoes`).
# Os gêmeos estão em `frontend/modulos/constantes.js`, com os mesmos nomes —
# os dois lados NÃO conversam em runtime, então mudar aqui exige mudar lá.
#
# ⚠️ Moram em `settings.json`, e NUNCA entre os limites: `save_limites` faz
# `max(1, int(valor))`, que transformaria `False` em `1` e a string `'nunca'`
# em erro. É a mesma armadilha dos dois interruptores acima.
#
# QUANDO perguntar: TRÊS valores, não dois — por isso é string e não booleano.
# O padrão é o do meio: perguntar só quando há trabalho de IA em curso, que é
# quando abandonar custa alguma coisa. Perguntar sempre irrita quem fecha o
# programa vinte vezes por dia; nunca perguntar joga fora a pesquisa que estava
# rodando há vinte minutos.
#
# ⚠️ Os NOMES são neutros (`QUANDO_PERGUNTAR_*`) porque a lista é UMA e serve
# a TRÊS configurações: fechar o programa, sair do projeto e fechar a aba de um
# projeto. Chamá-los de `CONFIRMAR_AO_FECHAR_*`, como nasceram, obrigaria cada
# nova a inventar a própria cópia dos mesmos três valores — e a primeira
# divergência entre as listas não daria erro nenhum, só um `settings.json` que
# a tela lê torto.
QUANDO_PERGUNTAR_NUNCA   = 'nunca'
QUANDO_PERGUNTAR_RODANDO = 'rodando'
QUANDO_PERGUNTAR_SEMPRE  = 'sempre'
QUANDO_PERGUNTAR_VALIDOS = (QUANDO_PERGUNTAR_NUNCA,
                            QUANDO_PERGUNTAR_RODANDO,
                            QUANDO_PERGUNTAR_SEMPRE)

# Os três padrões são independentes de propósito: são gestos diferentes, e um
# dia um deles pode querer outro padrão sem arrastar os outros junto.
CONFIRMAR_AO_FECHAR_PADRAO = QUANDO_PERGUNTAR_RODANDO

# Sair do projeto (o "← Projetos") com uma tarefa da Fila no meio. ⚠️ É só
# AVISO: o "Sim" sai e o "Não" fica, e nada é interrompido nos dois casos — a
# pesquisa continua rodando em segundo plano de qualquer jeito. Confundir isto
# com o fechamento do programa é o erro fácil: lá, sair mata o trabalho.
CONFIRMAR_AO_SAIR_DO_PROJETO_PADRAO = QUANDO_PERGUNTAR_RODANDO

# Fechar a ABA de um projeto (o × da tira do topbar). ⚠️ É o gesto FORTE dos
# três: diferente de "← Projetos", que só esconde a tela, fechar a aba para a
# vigilância do Detector daquele projeto e corta o que ele estiver usando da IA.
#
# ⚠️ O valor `rodando` daqui pergunta por ESTE projeto especificamente — nunca
# por causa de outra aba ocupada. Ver `fechar_projeto` em `configuracoes.py`:
# ele não passa por `_decidir_pergunta`, que olha a TRAVA_IA inteira. Fechar uma
# aba ociosa não pode perguntar só porque a aba do lado está trabalhando.
CONFIRMAR_AO_FECHAR_O_PROJETO_PADRAO = QUANDO_PERGUNTAR_RODANDO

# Uma pergunta só, e ela nasce LIGADA: o que estes botões apagam — uma conversa
# inteira, o histórico de uma pesquisa — não tem desfazer.
#
# ⚠️ A chave diz `deletar` e a TELA diz "remover". Não é descuido: a convenção
# do projeto é `deletar` no código (é o verbo de `deletar_chat` e
# `deletar_tarefa_fila`, que é o que esta configuração guarda) e "Remover" no
# texto visível. Ver `Terminologia e nomenclatura/Convenções.md`.
CONFIRMAR_AO_DELETAR_PADRAO = True


# ── Tema ─────────────────────────────────────────────────────────────────────
# O tema que o programa nasce usando. O gêmeo está em
# `frontend/modulos/config-tema.js` (`TEMA_PADRAO`), junto de `TEMAS_VALIDOS` —
# quem valida a escolha é a tela, quem restaura o padrão é o backend.
TEMA_PADRAO = 'ardosia'


# ── Assistentes externos: a lista única de fábrica ───────────────────────────
#
# Um ASSISTENTE EXTERNO é o programa que roda o código por fora deste aqui —
# Claude Code, Cursor, Codex/Antigravity, OpenCode, Gemini CLI. Ele responde
# duas perguntas (o «como é lançado» saiu em 2026-11-30, junto com a Oficina):
#
#   PARA ONDE VAI    o `destino` de cada categoria;
#   COMO CHEGA       `arquivo_de_entrada` e `formato` de cada categoria.
#
# ⚠️ ISTO ERA TRÊS LISTAS, e virou uma em 2026-09-02.
#
# Havia `PRESETS_PREPARAR` (para onde vai + o texto do CLAUDE.md),
# `PRESETS_ARQUIVOS` (para onde vai + como chega) e, em `trabalhos_presets.py`,
# `presets_de_produto_de_fabrica()` (como é lançado). As três casavam pelo campo
# `nome`, por string, sem verificação nenhuma — e existia aqui um comentário
# dizendo que NÃO deviam ser fundidas.
#
# Ele foi apagado junto com a separação, e o motivo é concreto: as três listas
# se dessincronizaram sozinhas. `salvar_assistentes_externos` espelhava os nomes
# de `presets_arquivos` por cima da lista de produtos, e com isso o OpenCode —
# que existia na fábrica de `trabalhos_presets.py` — SUMIU do disco do usuário,
# sobrando três cadastros de lançamento com `comando` vazio. Ninguém apagou o
# OpenCode: ele foi perdido pelo casamento por string. Recuperá-lo aqui fecha
# esse buraco, e a lista única impede que ele se abra de novo.
#
# ⛔ NENHUM `if assistente == 'X'` deve nascer daqui. Campo vazio é PULADO, não
# é erro: é isso que faz o Codex não ter MCP e o Gemini CLI não ter comandos,
# sem uma linha de código sobre nenhum dos dois.
#
# ⚠️ O TEXTO do CLAUDE.md NÃO MORA MAIS AQUI. Ele era `CONTEUDO_REGRAS_*`, três
# constantes montadas por concatenação neste módulo, e virou item da biblioteca,
# em `User data/Instruções base/`. O assistente guarda só o NOME do arquivo, em
# `categorias['instrucoes-base']['arquivo_de_entrada']` — que é o que
# `arquivo_regras` era. Texto é conteúdo do usuário; código não é lugar de
# conteúdo editável.

# As categorias que um assistente externo governa. Escrita à mão, e não
# derivada de `_ARQUIVOS_FOLDER`, porque as exclusões acima são deliberadas —
# derivar faria uma categoria nova entrar aqui sozinha, sem ninguém decidir.
# Os dois campos depois do rótulo:
#   `so_destino`        — a categoria só tem "para onde", sem "com que nome" nem
#                         "como chega". Hoje só MCPs, cujo destino é um arquivo
#                         JSON de configuração, não uma pasta de itens.
#   `raiz_quando_vazio` — destino vazio quer dizer A RAIZ do projeto, e não "não
#                         copia". Hoje só Instruções base: todo assistente lê um
#                         arquivo de instruções na raiz, só muda o nome, e a
#                         alternativa era o usuário escrever `./` no campo.
CATEGORIAS_DO_ASSISTENTE = (
    #  chave              rótulo              só destino   vazio = raiz
    ('skills',          'Skills',            False,        False),
    ('comandos',        'Comandos',          False,        False),
    ('mcps',            'Servidor MCP',      True,         False),
    ('instrucoes-base', 'Instruções base',   False,        True),
    ('agentes',         'Agentes',           False,        False),
    # Hooks: o destino é UM ARQUIVO de configuração (como MCPs), e a extensão
    # dele diz o formato da escrita — `.json` mescla JSON, `.toml` acrescenta um
    # bloco TOML. Destino vazio = "este assistente não tem hook por arquivo".
    ('hooks',           'Hooks',             True,         False),
)


# Os campos do antigo cartão «Lançamento» (comando e flags do terminal da
# Oficina). Saem de todo preset lido, para o próximo Salvar gravá-lo limpo.
CAMPOS_DE_LANCAMENTO_ANTIGOS = ('comando', 'argumentos', 'flag_nome', 'flag_prompt',
                                'flag_prompt_arquivo', 'flag_agente', 'comando_cota')


def _assistente(nome, skills, comandos, mcps, instrucoes_base, agentes, hooks=None):
    """Monta um assistente externo, para as cinco entradas abaixo ficarem
    legíveis lado a lado em vez de 60 linhas de dicionário repetido.

    ⚠️ Não confundir com `ArquivosMixin._preset_arquivos` (`arquivos.py`), que é
    outra coisa: aquele ESCOLHE um assistente pelo nome; este CONSTRÓI um. Eram
    homônimos até 2026-09-02, e um find/replace global corrompia os dois.
    """
    return {
        'nome': nome,
        # Para onde vai, e como chega.
        'categorias': {
            'skills':          skills,
            'comandos':        comandos,
            'mcps':            mcps,
            'instrucoes-base': instrucoes_base,
            'agentes':         agentes,
            'hooks':           hooks or _cat(''),
        },
    }


def _cat(destino, arquivo_de_entrada='', formato='pasta'):
    return {'destino': destino, 'arquivo_de_entrada': arquivo_de_entrada, 'formato': formato}


ASSISTENTES_EXTERNOS = [
    _assistente(
        'Claude Code',
        skills=_cat('.claude/skills/', 'SKILL.md', 'pasta'),
        # Solto, e não pasta: `.claude/commands/` não descobre NADA dentro de
        # subpasta — não vira namespace, simplesmente não aparece.
        comandos=_cat('.claude/commands/', '', 'solto'),
        mcps=_cat('.mcp.json'),
        # Destino vazio = A RAIZ do projeto (`raiz_quando_vazio` na tabela
        # acima). O que muda de assistente para assistente é o NOME do arquivo,
        # e é ele que mora em `arquivo_de_entrada`.
        instrucoes_base=_cat('', 'CLAUDE.md', 'solto'),
        agentes=_cat('.claude/agents/', '', 'solto'),
        hooks=_cat('.claude/settings.json'),
    ),
    _assistente(
        'Cursor',
        # Skills e subagentes chegaram no Cursor 2.4 (conferido na
        # documentação em 2026-09-21: `.cursor/skills/<nome>/SKILL.md` e
        # `.cursor/agents/<nome>.md`). Até então os dois campos ficavam vazios.
        skills=_cat('.cursor/skills/', 'SKILL.md', 'pasta'),
        comandos=_cat('.cursor/commands/', '', 'solto'),
        mcps=_cat('.cursor/mcp.json'),
        instrucoes_base=_cat('', 'AGENTS.md', 'solto'),
        agentes=_cat('.cursor/agents/', '', 'solto'),
        hooks=_cat('.cursor/hooks.json'),
    ),
    _assistente(
        'Codex / Antigravity',
        skills=_cat('.agents/skills/', 'SKILL.md', 'pasta'),
        comandos=_cat('.agents/workflows/', '', 'solto'),
        # Vazio, e não `.codex/config.toml`: o registro que este programa faz é
        # em JSON, e o Codex guarda MCP em TOML. Escrever um JSON com esse nome
        # daria um arquivo que o Codex não lê — pior que não escrever nada.
        mcps=_cat(''),
        instrucoes_base=_cat('', 'AGENTS.md', 'solto'),
        agentes=_cat('', '', 'solto'),
        # Hooks do projeto só valem com o projeto marcado como confiável no Codex.
        hooks=_cat('.codex/config.toml'),
    ),
    _assistente(
        'OpenCode',
        skills=_cat('.opencode/skills/', 'SKILL.md', 'pasta'),
        # ⚠️ O ÚNICO com comandos em `pasta`, e não é engano: o OpenCode
        # transforma subpasta em namespace (`/team/review`). "Corrigir" para
        # solto achataria a organização que ele espera.
        comandos=_cat('.opencode/commands/', '', 'pasta'),
        mcps=_cat(''),
        instrucoes_base=_cat('', 'AGENTS.md', 'solto'),
        agentes=_cat('', '', 'solto'),
    ),
    _assistente(
        'Gemini CLI',
        skills=_cat('.gemini/skills/', 'SKILL.md', 'pasta'),
        comandos=_cat('', '', 'solto'),
        mcps=_cat(''),
        instrucoes_base=_cat('', 'AGENTS.md', 'solto'),
        agentes=_cat('', '', 'solto'),
        hooks=_cat('.gemini/settings.json'),
    ),
]

ASSISTENTE_EXTERNO_PADRAO = 'Claude Code'


# ── Inícios rápidos de fábrica ───────────────────────────────────────────────
#
# Um INÍCIO RÁPIDO é o molde que um projeto novo recebe de uma vez: QUAIS itens
# da biblioteca vão, e QUE PASTAS nascem junto, já marcadas. Ele aponta para um
# assistente externo, e é de lá que sai o "para onde vai" — o início rápido não
# repete destino nenhum.
#
# ⚠️ Isto era `PRESETS_PREPARAR`, e a palavra "preset" saiu da tela inteira: o
# objeto se chama Início rápido, aqui e no `Vocabulário.md`.
#
# ⚠️ NENHUM deles traz `itens`, e isso é de propósito. `itens` é a lista do que
# o início rápido copia da biblioteca, item por item — e a biblioteca é do
# usuário: escrever nomes de pasta aqui apodreceria na primeira vez que ele
# renomeasse uma skill. Início rápido sem `itens` é preenchido uma vez por
# `_preparar_normalizar` (arquivos.py) com tudo que estiver marcado
# **Do programa**, que é como estes sempre se comportaram. A partir daí a lista
# é do usuário, e a marca não manda mais nela.
#
# Início rápido NOVO, criado pelo botão da tela, é outra história: nasce com as
# seis listas vazias — nada marcado — porque ali o usuário monta o molde dele.
# As categorias que um INICIO RAPIDO copia. SEIS, e nao as cinco do assistente:
# aqui entra tambem "Regras e instrucoes", que o assistente externo nao governa
# (o destino dela e fixo em `regras.py`) mas que o inicio rapido escolhe item a
# item, como as outras.
#
# ⚠️ ISTO NAO E `_ARQUIVOS_COM_ORIGEM`, que continua com QUATRO. Aquela diz quem
# tem a marca Do programa / Gerais; esta diz o que o inicio rapido copia. Sao
# duas perguntas diferentes, e `instrucoes-base` e `agentes` entraram na segunda
# sem entrar na primeira (D11).
#
# O terceiro campo:
#   `escolha_unica` — a categoria aceita UM item, nao varios. Hoje so Instrucoes
#                     base: o destino dela e a raiz do projeto, e dois itens
#                     marcados copiariam para o mesmo caminho, o segundo por
#                     cima do primeiro, sem aviso. E o campo que faz a tela
#                     desenhar radio em vez de checkbox, sem nenhum `if` por
#                     nome de categoria.
CATEGORIAS_DO_INICIO_RAPIDO = (
    #  chave                rotulo                   escolha unica
    ('skills',            'Skills',                  False),
    ('comandos',          'Comandos',                False),
    ('mcps',              'Servidores MCP',          False),
    ('instrucoes-base',   'Instrucoes base',         True),
    ('agentes',           'Agentes',                 False),
    # Hooks: o Preparar não copia pasta, LIGA o hook (`_ligar_hook`), que mescla
    # a entrada no arquivo de configuração do assistente do início rápido.
    ('hooks',             'Hooks',                   False),
)


INICIOS_RAPIDOS = [
    {'nome': 'Claude Code',         'assistente': 'Claude Code',
     'pastas_raiz': []},
    {'nome': 'Cursor',              'assistente': 'Cursor',
     'pastas_raiz': []},
    {'nome': 'Codex / Antigravity', 'assistente': 'Codex / Antigravity',
     'pastas_raiz': []},
    {'nome': 'OpenCode',            'assistente': 'OpenCode',
     'pastas_raiz': []},
    {'nome': 'Gemini CLI',          'assistente': 'Gemini CLI',
     'pastas_raiz': []},
]

INICIO_RAPIDO_PADRAO = 'Claude Code'


# O teto de contexto que o Antigravity dá ao arquivo de regras. Passar disto só
# gera AVISO na pré-visualização — nunca corte. Cortar mutilaria as regras do
# usuário em silêncio, que é pior do que um arquivo grande demais (D37).
TETO_AVISO_ARQUIVO_REGRAS = 12000


# ── Notificações ──────────────────────────────────────────────────────────────
#
# As três preferências da categoria "Notificações" da aba Configurações. Entram
# no `_SETTINGS_DEFAULTS` por `**PADROES_DAS_NOTIFICACOES`, pelo mesmo caminho
# de `PADROES_DO_MCP` — é isso que faz o "Restaurar padrão" da categoria
# funcionar sem uma linha de código própria.
#
# A posição segue o sistema `<vertical>-<horizontal>` nos NOVE casos, inclusive
# o centro da tela (`meio-centro`). O rótulo na tela é "Centro da tela", mas a
# chave não abre exceção: um nome irregular no meio de nove obrigaria um `if`
# especial em toda leitura, e a classe CSS sai da chave por concatenação
# (`.app-toast-ancora--` + posição).
#
# Tudo ligado de fábrica. É o comportamento que o programa sempre teve, e uma
# instalação nova não pode calar um aviso que o usuário nunca pediu para calar.
PADROES_DAS_NOTIFICACOES = {
    'notificacoes_posicao': 'inferior-direita',
    'notificacoes_tamanho': 'media',
    # origem → 'tudo' | 'erros' | 'nada'. Dicionário, e não lista de objetos,
    # porque a leitura em tempo de execução é uma consulta por notificação
    # (`origens[origem]`) — ver `frontend/modulos/notificacoes.js`.
    'notificacoes_origens': {
        'projetos': 'tudo',
        'arquivos': 'tudo',
        'configuracoes': 'tudo',
        'pipeline': 'tudo',
        'automacao': 'tudo',
        'documentacao': 'tudo',
        'mapas': 'tudo',
    },
}


# ── Configurações › Arquivos (chave `biblioteca`) ─────────────────────────────
#
# Como o programa reconhece o PRINCIPAL de uma skill — o `.md` que vira
# `SKILL.md` na cópia. Era regra fixa em `_arquivo_principal_do_item` (pelo
# `description:` do cabeçalho), e virou escolha do usuário em 2026-09-21
# ("depende da pessoa que for mexer"). Só de Skills: as outras categorias têm
# forma fixa (comando é arquivo solto, regra tem o nome da pasta, agente e
# instrução base são o próprio arquivo).
#
# Mesmo caminho de `PADROES_DAS_NOTIFICACOES`: `**` em `_SETTINGS_DEFAULTS` e
# `tuple(...)` em `_PADROES_POR_CATEGORIA` fazem o "Restaurar padrão" funcionar
# sem código próprio.
#
# ⚠️ A chave da categoria é `biblioteca`, e NÃO `arquivos`: `arquivos` é a
# chave de "Assistentes externos" em três lugares sem verificação.
PRINCIPAL_SKILL_NOME_DA_PASTA = 'nome-da-pasta'   # o .md cujo slug é o da pasta
PRINCIPAL_SKILL_NOME_FIXO = 'nome-fixo'           # o .md chamado `biblioteca_nome_fixo`
PRINCIPAL_SKILL_DESCRIPTION = 'description'       # o único com `description:`
EMPATE_SKILL_RECUSAR = 'recusar'                  # não copia e avisa
EMPATE_SKILL_PRIMEIRO = 'primeiro'                # o primeiro em ordem alfabética

PADROES_DA_BIBLIOTECA = {
    'biblioteca_principal_skill': PRINCIPAL_SKILL_NOME_DA_PASTA,
    'biblioteca_nome_fixo': 'SKILL.md',
    'biblioteca_empate': EMPATE_SKILL_RECUSAR,
}




# ── Acesso rápido ────────────────────────────────────────────────────────────
#
# As preferências da categoria "Acesso rápido" de Configurações — a barra
# que abre por tecla em qualquer aba. Entram no `_SETTINGS_DEFAULTS` por
# `**PADROES_DO_ACESSO_RAPIDO`, pelo mesmo caminho de `PADROES_DAS_NOTIFICACOES`
# — é isso que faz o "Restaurar padrão" da categoria funcionar sem uma linha de
# código própria.
#
# ⚠️ São DOIS dicionários, e não um, porque são DUAS categorias na tela. Um só
# faria o "Restaurar padrão" do Acesso rápido apagar, de quebra, as teclas que o
# usuário escolheu na categoria Teclado.
PADROES_DO_ACESSO_RAPIDO = {
    # Os cinco modos de busca da barra, na ordem em que aparecem. Lista de
    # OBJETOS, e não uma lista só dos modos ligados, porque a ordem é do
    # usuário: um modo desligado continua na lista, no lugar em que estava. Com
    # a lista curta, desligar um modo o apagaria da ordem e religá-lo o jogaria
    # para o fim — o usuário perderia uma arrumação que fez à mão sem ter pedido
    # nada disso.
    #
    # Todos ligados de fábrica, pelo mesmo critério das notificações: uma
    # instalação nova não esconde um modo que ninguém pediu para esconder.
    'acesso_rapido_modos': [
        {'chave': 'comando',   'ligado': True},
        {'chave': 'aba',       'ligado': True},
    ],

    # Onde a barra aparece e que tamanho tem. Mesmo vocabulário das
    # notificações — `<vertical>-<horizontal>` nos nove casos, e os mesmos três
    # tamanhos —, porque é a mesma pergunta feita duas vezes no programa; a tela
    # REUSA as listas de `frontend/modulos/notificacoes.js` em vez de copiá-las.
    'acesso_rapido_posicao': 'superior-centro',
    'acesso_rapido_tamanho': 'media',

    # Quantos resultados a barra mostra por modo.
    'acesso_rapido_resultados': 20,

    # Esconder a fila de botões de modo enquanto nada foi digitado.
    'acesso_rapido_esconder_modos': True,

    # Como o VS Code escreve "Python: Run file": o dono na frente do item —
    # uma sub-aba sai "Trabalhos: Oficina", com a aba de cima na frente.
    # Pedido pelo usuário em 06/09/2026, ligado de fábrica.
    'acesso_rapido_prefixo_aba': True,
}

# Os últimos itens escolhidos, que a barra de Acesso rápido mostra antes da
# primeira letra. Nasce vazia porque é histórico de uso, não preferência: não
# há "valor de fábrica" para o que o usuário ainda não fez.
#
# ⚠️ Dicionário À PARTE, e não dentro de `PADROES_DO_ACESSO_RAPIDO`: o
# "Restaurar padrão" da categoria restaura TODA chave daquele dicionário, e
# até 23/09/2026 apagava o histórico junto com a posição da barra. Mora em
# `acesso-rapido-recentes.json`.
PADROES_DO_HISTORICO = {
    'acesso_rapido_recentes': [],
}


# ── Teclado ──────────────────────────────────────────────────────────────────
# A categoria "Teclado" de Configurações, onde se troca a tecla de um comando.
# Dicionário próprio, e não uma chave dentro do de cima, pelo motivo explicado
# lá: são duas categorias, e cada "Restaurar padrão" tem que parar na sua.
PADROES_DO_TECLADO = {
    # SÓ o que o usuário trocou — nunca a tabela inteira. Gravar aqui as teclas
    # de fábrica congelaria o padrão: mudá-lo numa versão futura não chegaria a
    # quem já abriu a tela uma vez, porque o `settings.json` dele sobrescreveria
    # o novo valor. Quem sabe a tecla de fábrica de cada comando é o registro
    # central do frontend (`modulos/teclas.js`); isto aqui é a camada de cima, e
    # vazio quer dizer "nada foi trocado".
    'teclas': {},
}


# ── Idioma ───────────────────────────────────────────────────────────────────
# Configurações › Idioma: a língua da tela. Mora em `idioma.json`, a mesma
# chave que `caminhos.lingua_escolhida()` lê (D26, D32).
PADROES_DO_IDIOMA = {
    'idioma': 'pt-BR',
}


# ── Achados no código ────────────────────────────────────────────────────────
# A categoria "Achados no código" de Configurações: o que a Análise procura
# escrito no código. Cada regra vira um filtro em Análise › Achados no código
# (D8, D10 — discussão «Melhorias gerais do programa»); «Todos» não é regra.
# Portas ligada e TODO/FIXME desligada de fábrica (D52a).
#
# Campos de cada regra: `como` ∈ texto · palavras · chamada · padrao; `onde` ⊂
# aspas · parenteses · chaves · colchetes · comentario · codigo; opcionais
# `ignorar_acentos` (falta = ligado) e `pecas` (as peças do montador); `campos` = [[rótulo, nº da parte do casamento]];
# `alerta_quando` = {"tipo": sempre | igual | contem | vazio, "campo": nº, "valor"}.
# O padrão é expressão regular do Python (`re`); `diferenciar` falso = IGNORECASE.
# O nome do achado na lista: o casamento inteiro; nas regras `chamada`, o valor do
# PRIMEIRO campo (a variável, o comando) — o casamento inteiro ali é o código em volta.
def _regra_de_achado(id_, nome, como, padrao, onde, campos, ligada=True,
                     diferenciar=False, mascara=False, alerta=False,
                     alerta_texto='', alerta_quando=None):
    return {'id': id_, 'nome': nome, 'ligada': ligada, 'do_programa': True,
            'como': como, 'padrao': padrao, 'diferenciar': diferenciar,
            'onde': list(onde), 'campos': [list(c) for c in campos],
            'mascara': mascara, 'alerta': alerta, 'alerta_texto': alerta_texto,
            'alerta_quando': alerta_quando or {'tipo': 'sempre', 'campo': 1, 'valor': ''}}


PADROES_DOS_ACHADOS = {
    'achados_regras': [
        _regra_de_achado(
            'endereco', 'Endereços de rede', 'padrao',
            r'''(https?|wss?)://([^/\s"'`<>)]+)[^\s"'`<>)]*''', ('aspas',),
            (('Protocolo', 1), ('Domínio', 2)), alerta=True, alerta_texto='sem https',
            alerta_quando={'tipo': 'igual', 'campo': 1, 'valor': 'http'}),
        _regra_de_achado(
            'segredo', 'Segredos no código', 'padrao',
            r'(sk_live_[0-9A-Za-z]{6,}|ghp_[0-9A-Za-z]{10,}|AIza[0-9A-Za-z_-]{10,})',
            ('aspas', 'comentario'), (('Valor', 1),), mascara=True, alerta=True,
            alerta_texto='risco', alerta_quando={'tipo': 'sempre', 'campo': 1, 'valor': ''}),
        _regra_de_achado(
            'ambiente', 'Variáveis de ambiente', 'chamada',
            r'''(?:os\.environ(?:\.get)?[\[(]|os\.getenv\(|process\.env\.)["']?([A-Z_][A-Z0-9_]*)["']?(?:\s*,\s*([^)]+))?''',
            ('codigo',), (('Variável', 1), ('Padrão', 2)), alerta=True, diferenciar=True,
            alerta_texto='obrigatória', alerta_quando={'tipo': 'vazio', 'campo': 2, 'valor': ''}),
        _regra_de_achado(
            'comando', 'Comandos externos', 'chamada',
            r'(subprocess\.(?:run|Popen|call)|os\.system|execSync)\s*\((.*)',
            ('codigo',), (('Comando', 2), ('Como roda', 1)), alerta=True,
            alerta_texto='apaga arquivos', alerta_quando={'tipo': 'contem', 'campo': 2, 'valor': 'rm '}),
        _regra_de_achado(
            'porta', 'Portas e hosts locais', 'padrao', r'(localhost|127\.0\.0\.1):(\d{2,5})',
            ('aspas',), (('Host', 1), ('Porta', 2))),
        _regra_de_achado(
            'marcador', 'Marcadores TODO/FIXME', 'padrao', r'\b(TODO|FIXME)\b:?\s*(.*)',
            ('comentario',), (('Marcador', 1), ('Texto', 2)), ligada=False, diferenciar=True),
    ],
}
