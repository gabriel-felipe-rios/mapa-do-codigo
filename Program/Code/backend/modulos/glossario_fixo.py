"""Os verbetes que o projeto fixa à mão.

O glossário é gerado por um modelo a partir do código, e erra: uma sigla saiu
com a definição errada. O que o usuário decidiu precisa valer mesmo quando a
rotina roda de novo, por isso o verbete mora aqui, e não no prompt. Os dois
pontos de uso (a geração e a leitura) passam por este módulo.

Só depende de `unicodedata`: não puxa nada do resto do programa.
"""

import unicodedata

# Os oito tópicos do Glossário, nesta ordem e fixos (a geração e a leitura usam esta lista).
TOPICOS = ('Tela', 'Processo', 'Peça do código', 'Dado', 'Estado', 'Configuração', 'Integração', 'Conceito')

# {termo: (tópico, definição)}. A definição é a decidida pelo usuário (D31) — salvo as marcadas «a confirmar»
# abaixo (rotina, acionamento), que foram escritas a partir do código e esperam o OK do usuário.
TERMOS_FIXOS = {
    'amf': ('Conceito',
            'Arquitetura Modular por Features: o modelo de pastas do projeto. Diz em que '
            'pasta cada arquivo mora, como se nomeia pasta e arquivo, e que nenhum arquivo '
            'passa de 500 linhas. É também o nome da skill que guarda essas regras.'),
    'pipeline': ('Processo',
                 'A ordem em que as coisas rodam, em níveis (visão geral → área → bloco → cadeia). '
                 'É também o nome da ferramenta `pipeline` do Mapa do código, que devolve esse mapa um nível por vez.'),
    # A confirmar com o usuário: escritas a partir do código (`configuracoes.py`, `resumo_de_rotina.py`,
    # `acionamentos_config.py`), porque o gerador não as cobre.
    'rotina': ('Processo',
               'Uma etapa automática do programa que lê o projeto e grava um resultado numa pasta própria '
               '(Detector, Hashes, Índice do código, Documentação Técnica, Glossário, Resumo de Pastas…). '
               'Cada rotina tem um id, uma pasta e um desfecho: concluída, dispensada, pulada ou erro. '
               'O ciclo as roda em ordem, e a aba Automação mostra cada uma.'),
    'acionamento': ('Processo',
                    'O que faz uma rotina rodar. Rotina sem pré-requisito dispara quando um arquivo muda (`file_change`); '
                    'rotina que depende de outra roda depois que ela termina (`chain`). O ciclo de Acionamentos cuida '
                    'da ordem, da espera de silêncio e da vez do modelo local.'),
    'histórico': ('Tela',
                  'Registro, em ordem, do que já aconteceu. Há mais de um: o da Automação '
                  '(sub-aba Automação › Histórico, gravado em `Histórico.jsonl`, que mostra o '
                  'que cada ciclo rodou, pulou ou errou) e o de pedidos do MCP (aba MCP › Pedidos).'),
}


def chave(texto):
    """Minúsculas e sem acento: a forma em que dois termos são comparados."""
    decomposto = unicodedata.normalize('NFD', str(texto or ''))
    return ''.join(c for c in decomposto if not unicodedata.combining(c)).lower()


def _celula(linha):
    """A primeira célula de uma linha de tabela, sem crases."""
    return linha.strip('|').split('|', 1)[0].strip().strip('`').strip()


def aplicar_em_topicos(por_topico):
    """A geração: `por_topico` é o `{tópico: [(termo, definição)]}` que `_gl_montar_md`
    monta. Tira de todos os tópicos qualquer termo com nome de fixo e põe o fixo
    no tópico dele."""
    fixos = {chave(t): t for t in TERMOS_FIXOS}
    for topico, pares in por_topico.items():
        por_topico[topico] = [(t, d) for t, d in pares if chave(t) not in fixos]
    for termo, (topico, definicao) in TERMOS_FIXOS.items():
        por_topico.setdefault(topico, []).append((termo, definicao))


def aplicar_em_secoes(secoes, chave_do_termo):
    """A leitura: `secoes` é a lista de `{'titulo', 'cabecalho', 'linhas'}` que
    `_ferr_ler_glossario` monta. Tira as linhas de termos fixos, e põe a linha
    fixa na seção do tópico dele (cria a seção se não existir)."""
    for s in secoes:
        s['linhas'] = [l for l in s['linhas']
                       if chave_do_termo(_celula(l)) not in {chave_do_termo(t) for t in TERMOS_FIXOS}]
    for termo, (topico, definicao) in TERMOS_FIXOS.items():
        secao = next((s for s in secoes
                      if chave_do_termo(s['titulo']) == chave_do_termo(topico)), None)
        if secao is None:
            secao = {'titulo': topico,
                     'cabecalho': ['| Termo | Definição |', '| :--- | :--- |'],
                     'linhas': []}
            secoes.append(secao)
        secao['linhas'].append(f'| `{termo}` | {definicao} |')
