"""Em que arquivo de `Internal/config/` mora cada chave de configuração.

Até 23/09/2026 quase tudo morava em dois arquivos — `settings.json` (88 chaves
de 18 categorias) e `limites.json` (14 de 3). Agora cada categoria de
Configurações › Programa grava o PRÓPRIO JSON, com o nome da categoria em
minúsculas, hífen e sem acento (`encerrar-e-excluir.json`, `temas.json`…).

Para quem lê, nada mudou: `load_settings()` e `load_limites()` continuam
devolvendo um dicionário só. A divisão existe no disco, e este módulo é o
único lugar que sabe dela.

⚠️ O MAPA CHAVE → ARQUIVO É DERIVADO, NUNCA ESCRITO À MÃO. Ele sai de
`ConfigsMixin._PADROES_POR_CATEGORIA` (a mesma tabela do "Restaurar padrão"):
uma chave nova num `PADROES_DO_*` cai no arquivo certo sozinha. Uma lista de
102 chaves aqui seria a segunda cópia para divergir da primeira.

⚠️ UM ARQUIVO PODE TER DOIS GRAVADORES. `modelo-e-contexto.json` e
`tempos-e-ciclos.json` recebem chaves de `save_settings` E de `save_limites`.
Por isso toda gravação é ler-mudar-gravar sob uma trava, e cada gravador só
toca nas chaves dele — senão salvar o LM Studio apagaria o teto de saída.

⚠️ `settings.json` FICA SÓ COM AS SOBRAS: a chave que não tem arquivo de
categoria. O `limites.json` antigo deixou de ser lido.
"""

import json
import os
import threading

from .constantes import CONFIGS_DIR, INICIOS_RAPIDOS_FILE
from .config_json import gravar_json_de_config


# O arquivo de cada categoria. A chave é o `data-categoria` do trilho — a
# mesma de `_PADROES_POR_CATEGORIA` —, o valor é o rótulo da categoria em
# minúsculas, hífen e sem acento.
#
# Ficam de fora as categorias com arquivo próprio e inteiro, que não passam
# por aqui: `ordem` (`ordem-das-abas.json`), `render`
# (`desempenho-dos-mapas.json`) e `extensoes` (as três vistas de «Arquivos que
# o programa lê»).
ARQUIVOS_DAS_CATEGORIAS = {
    'modelo': 'modelo-e-contexto.json',
    'tempos': 'tempos-e-ciclos.json',
    'rotinas': 'rotinas-da-automacao.json',
    'ferramentas': 'ferramentas-dos-subagentes.json',
    'mcp': 'servidores-mcp-do-programa.json',
    'mcps': 'servidores-mcp.json',
    'icones': 'icones-de-arquivos-e-pastas.json',
    'tema': 'temas.json',
    'preparar': os.path.basename(INICIOS_RAPIDOS_FILE),
    'arquivos': 'assistentes-externos.json',
    'notificacoes': 'notificacoes.json',
    'biblioteca': 'arquivos.json',
    'confirmacoes': 'encerrar-e-excluir.json',
    'acesso-rapido': 'acesso-rapido.json',
    'teclado': 'teclado.json',
    'idioma': 'idioma.json',
    'achados': 'achados-no-codigo.json',
}

# Chaves sem categoria em Configurações. O histórico do Acesso rápido é uso,
# não preferência — e é por isso que o "Restaurar padrão" da categoria não
# pode alcançá-lo. As de Trabalhos são gravadas pela aba Trabalhos.
ARQUIVO_DOS_RECENTES = 'acesso-rapido-recentes.json'
CHAVES_DOS_RECENTES = ('acesso_rapido_recentes',)
ARQUIVO_DOS_TRABALHOS = 'trabalhos.json'
PREFIXOS_DOS_TRABALHOS = ('trabalhos_bloqueio_', 'trabalhos_portao_', 'trabalhos_limite_')
CHAVES_DOS_TRABALHOS = ('fluxos_salvos_oficina', 'combinacoes_lancamento_rapido')

# `janela_contexto` é da categoria Modelo e contexto, mas não está na tabela
# do "Restaurar padrão" — de propósito: é leitura da máquina, não preferência.
_CHAVES_FORA_DA_TABELA_DE_LIMITES = {'janela_contexto': 'modelo'}

# A tela pode gravar limites e settings quase juntos, e os dois caem no mesmo
# arquivo. Reentrante porque `save_settings` segura a trava enquanto chama
# `gravar_chaves_no_arquivo`, que também a pega.
TRAVA_DA_CONFIG = threading.RLock()

_mapa = None
_limites = None


def _montar_mapa():
    """Preenche `_mapa` (chave → arquivo) e `_limites` (chaves de limites).

    Preguiçoso porque `configuracoes.py` importa este módulo: ler a tabela no
    import criaria o ciclo.
    """
    global _mapa, _limites
    from .configuracoes import ConfigsMixin
    mapa, limites = {}, set()
    for categoria, alvo in ConfigsMixin._PADROES_POR_CATEGORIA.items():
        nome = ARQUIVOS_DAS_CATEGORIAS.get(categoria)
        if not nome:
            continue
        for chave in alvo.get('settings') or ():
            mapa[chave] = nome
        for chave in alvo.get('limites') or ():
            mapa[chave] = nome
            limites.add(chave)
    for chave, categoria in _CHAVES_FORA_DA_TABELA_DE_LIMITES.items():
        mapa[chave] = ARQUIVOS_DAS_CATEGORIAS[categoria]
        limites.add(chave)
    for chave in CHAVES_DOS_RECENTES:
        mapa[chave] = ARQUIVO_DOS_RECENTES
    for chave in CHAVES_DOS_TRABALHOS:
        mapa[chave] = ARQUIVO_DOS_TRABALHOS
    _limites = frozenset(limites)
    _mapa = mapa


def arquivo_da_chave(chave):
    """O nome do arquivo onde `chave` mora, ou `None` (fica em `settings.json`)."""
    if _mapa is None:
        _montar_mapa()
    nome = _mapa.get(chave)
    if nome:
        return nome
    if chave.startswith(PREFIXOS_DOS_TRABALHOS):
        return ARQUIVO_DOS_TRABALHOS
    return None


def chaves_de_limites():
    """As chaves que `load_limites`/`save_limites` cuidam — nunca `save_settings`."""
    if _limites is None:
        _montar_mapa()
    return _limites


def arquivos_de_settings():
    """Todo arquivo que guarda pelo menos uma chave de settings."""
    if _mapa is None:
        _montar_mapa()
    return sorted({n for k, n in _mapa.items() if k not in _limites}
                  | {ARQUIVO_DOS_TRABALHOS})


def arquivos_de_limites():
    """Todo arquivo que guarda pelo menos uma chave de limites."""
    if _mapa is None:
        _montar_mapa()
    return sorted({_mapa[k] for k in _limites})


# nome → (mtime_ns, tamanho, texto). Guarda o TEXTO, e não o dicionário: cada
# leitura faz o próprio `json.loads` e devolve objetos novos — quem muda uma
# lista do resultado não contamina a leitura seguinte.
_cache_de_texto = {}


def ler_arquivo_de_config(nome):
    """O dicionário de `Internal/config/{nome}`, `{}` se faltar ou corromper.

    ⚠️ COM CACHE POR `mtime` E TAMANHO, e o motivo é medido: os servidores MCP
    leem as configurações a cada ferramenta, e ~20 arquivos abertos um a um
    custavam 5,6 ms por leitura no Windows, contra 0,5 ms dos dois arquivos de
    antes. O `stat` continua a cada chamada, então uma edição à mão vale na
    leitura seguinte.
    """
    caminho = os.path.join(CONFIGS_DIR, nome)
    try:
        st = os.stat(caminho)
        marca = (st.st_mtime_ns, st.st_size)
        guardado = _cache_de_texto.get(nome)
        if guardado and guardado[0] == marca:
            texto = guardado[1]
        else:
            with open(caminho, 'r', encoding='utf-8') as f:
                texto = f.read()
            _cache_de_texto[nome] = (marca, texto)
        dado = json.loads(texto)
    except (OSError, ValueError):
        return {}
    return dado if isinstance(dado, dict) else {}


def ler_chaves_dos_arquivos(nomes, so_limites):
    """As chaves gravadas em `nomes`, cada uma lida SÓ do arquivo dela.

    Um JSON editado à mão com uma chave de outra categoria não contamina o
    resto: ela é ignorada ali e continua valendo de onde mora de verdade.
    """
    limites = chaves_de_limites()
    saida = {}
    for nome in nomes:
        for chave, valor in ler_arquivo_de_config(nome).items():
            if arquivo_da_chave(chave) != nome:
                continue
            if (chave in limites) != so_limites:
                continue
            saida[chave] = valor
    return saida


def gravar_chaves_no_arquivo(nome, chaves_dict, remover=()):
    """Ler-mudar-gravar: acrescenta `chaves_dict` e tira `remover`, atômico.

    Nunca substitui o arquivo inteiro — o outro gravador pode ter chaves ali.
    """
    with TRAVA_DA_CONFIG:
        atual = ler_arquivo_de_config(nome)
        atual.update(chaves_dict)
        for chave in remover:
            atual.pop(chave, None)
        gravar_json_de_config(nome, atual)

