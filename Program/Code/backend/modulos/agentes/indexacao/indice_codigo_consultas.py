"""As perguntas que as telas fazem à lista à parte do Índice do código.

As telas de Mapas e de Análise não abrem o `Índice de Símbolos.json` na mão:
perguntam por aqui. O JSON é grande, então a leitura é guardada por caminho +
data de modificação — o mesmo arquivo lido duas vezes seguidas custa uma vez só.
Os métodos de cada tela entram aqui.
"""

from ...constantes import *


class IndiceCodigoConsultasMixin:

    # (caminho do índice, mtime) → (a lista `symbols`, o dicionário `extra.arquivos`)
    _ic_cache = {}

    def _ic_ler(self, project_name):
        """`(symbols, extra.arquivos)` do índice gravado, ou `([], {})` se o índice
        não existe ou foi feito antes da lista à parte."""
        caminho = obter_arquivo_de_indice_de_simbolos(project_name)
        try:
            mtime = os.path.getmtime(caminho)
        except OSError:
            return [], {}
        chave = (caminho, mtime)
        if chave in self._ic_cache:
            return self._ic_cache[chave]
        try:
            with open(caminho, 'r', encoding='utf-8') as f:
                dados = json.load(f)
            lido = (dados.get('symbols') or [],
                    (dados.get('extra') or {}).get('arquivos') or {})
        except Exception:
            lido = ([], {})
        # Uma entrada por projeto basta: a leitura velha do mesmo caminho sai.
        for velha in [k for k in self._ic_cache if k[0] == caminho]:
            del self._ic_cache[velha]
        self._ic_cache[chave] = lido
        return lido

    def _ic_extra(self, project_name):
        """`extra.arquivos` do índice gravado — `{caminho absoluto: bloco}` —, ou
        `{}` se o índice não existe ou foi feito antes da lista à parte."""
        return self._ic_ler(project_name)[1]
