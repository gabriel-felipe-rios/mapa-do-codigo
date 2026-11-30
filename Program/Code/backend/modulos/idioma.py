"""Os textos da tela, por língua: `Program/Idiomas/Textos/<língua>.json`.

Um `.json` por língua, uma chave por texto (`botao.salvar`, `mapas.estado.titulo`…).
A língua escolhida mora em `Internal/config/idioma.json` (`caminhos.lingua_escolhida`).
O que falta numa língua vem do `pt-BR.json` — a tela nunca fica sem texto.

Como o texto chega à tela: o frontend abre por `file://` e os `*-template.js`
montam o HTML no carregamento, antes de qualquer resposta da ponte. Por isso o
dicionário já mesclado vai para um `.js` gerado (`Internal/cache/idioma/
textos-da-tela.js`), que o `index.html` carrega antes de tudo — `t('chave')`
responde na hora, sem esperar a ponte. Ele é refeito ao abrir o programa e ao
trocar a língua (`set_idioma`); um `.json` editado vale na próxima abertura.

⚠️ Um `.json` que não abre (erro de sintaxe) não derruba o programa: aquela
língua vale como vazia — tudo cai no português — e o erro vai para o log.
"""

import json
import os
import re
import time

from .caminhos import IDIOMAS_DIR, LINGUA_PADRAO, lingua_escolhida
from .config_json import gravar_json_de_config

PASTA_DOS_TEXTOS = os.path.join(IDIOMAS_DIR, 'Textos')
_PROGRAM = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
ARQUIVO_JS_DOS_TEXTOS = os.path.join(_PROGRAM, 'Internal', 'cache', 'idioma', 'textos-da-tela.js')
_LOG_DO_IDIOMA = os.path.join(_PROGRAM, 'Internal', 'logs', 'idioma', 'erros.log')
_CODIGO_VALIDO = re.compile(r'^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$')

# Cache pela data do arquivo: `texto()` é chamado a cada mensagem que o backend manda.
_cache = {}


def _registrar_erro(mensagem):
    try:
        os.makedirs(os.path.dirname(_LOG_DO_IDIOMA), exist_ok=True)
        with open(_LOG_DO_IDIOMA, 'a', encoding='utf-8') as f:
            f.write('%s  %s\n' % (time.strftime('%Y-%m-%d %H:%M:%S'), mensagem))
    except OSError:
        pass


def _ler_lingua(lingua):
    """O dicionário cru de `<língua>.json` — `{}` se faltar ou não abrir."""
    caminho = os.path.join(PASTA_DOS_TEXTOS, lingua + '.json')
    try:
        data = os.path.getmtime(caminho)
    except OSError:
        return {}
    guardado = _cache.get(caminho)
    if guardado and guardado[0] == data:
        return guardado[1]
    try:
        with open(caminho, 'r', encoding='utf-8') as f:
            dado = json.load(f)
        if not isinstance(dado, dict):
            raise ValueError('o topo não é um objeto')
        dado = {str(k): v for k, v in dado.items() if isinstance(v, str)}
    except (OSError, ValueError) as e:
        _registrar_erro('%s.json não abriu — vale o português: %s' % (lingua, e))
        dado = {}
    _cache[caminho] = (data, dado)
    return dado


def codigo_valido(lingua):
    return isinstance(lingua, str) and bool(_CODIGO_VALIDO.match(lingua))


def textos_da_tela(lingua=None):
    """`{chave: texto}` da língua por cima do português (o que falta vem do `pt-BR.json`)."""
    lingua = lingua if codigo_valido(lingua) else lingua_escolhida()
    textos = dict(_ler_lingua(LINGUA_PADRAO))
    if lingua != LINGUA_PADRAO:
        textos.update(_ler_lingua(lingua))
    return textos


def chaves_faltando(lingua=None):
    """As chaves do `pt-BR.json` que a língua ainda não traduziu."""
    lingua = lingua if codigo_valido(lingua) else lingua_escolhida()
    if lingua == LINGUA_PADRAO:
        return []
    propria = _ler_lingua(lingua)
    return [k for k in _ler_lingua(LINGUA_PADRAO) if k not in propria]


def texto(chave, **valores):
    """O texto da chave na língua escolhida, com `{nome}` trocado pelos valores.

    Para o Python que manda mensagem para a tela. Chave que não existe nem no
    português volta como `[chave]` — o erro aparece, não some.
    """
    modelo = textos_da_tela().get(chave)
    if modelo is None:
        return '[%s]' % chave
    for nome, valor in valores.items():
        modelo = modelo.replace('{%s}' % nome, str(valor))
    return modelo


def gravar_textos_para_a_tela():
    """Refaz `Internal/cache/idioma/textos-da-tela.js` com a língua escolhida.

    Nunca levanta: sem o arquivo a tela mostra `[chave]`, e isso é melhor que
    não abrir.
    """
    try:
        lingua = lingua_escolhida()
        corpo = ('window.LINGUA_DA_TELA = %s;\nwindow.TEXTOS_DA_TELA = %s;\n'
                 % (json.dumps(lingua), json.dumps(textos_da_tela(lingua), ensure_ascii=False, indent=0)))
        os.makedirs(os.path.dirname(ARQUIVO_JS_DOS_TEXTOS), exist_ok=True)
        temporario = ARQUIVO_JS_DOS_TEXTOS + '.tmp'
        with open(temporario, 'w', encoding='utf-8') as f:
            f.write('// Gerado por backend/modulos/idioma.py — não edite: edite Program/Idiomas/Textos/<língua>.json.\n')
            f.write(corpo)
        os.replace(temporario, ARQUIVO_JS_DOS_TEXTOS)
    except Exception as e:  # noqa: BLE001 — a tela tem de abrir de qualquer jeito
        _registrar_erro('textos-da-tela.js não foi gravado: %s' % e)


class IdiomaMixin:
    """A ponte de Configurações › Idioma."""

    def get_textos_da_tela(self, lingua=None):
        lingua = lingua if codigo_valido(lingua) else lingua_escolhida()
        return {'success': True, 'lingua': lingua,
                'textos': textos_da_tela(lingua), 'faltando': chaves_faltando(lingua)}

    def get_idiomas(self):
        try:
            nomes = sorted(n[:-5] for n in os.listdir(PASTA_DOS_TEXTOS)
                           if n.endswith('.json') and codigo_valido(n[:-5]))
        except OSError:
            nomes = []
        total = len(_ler_lingua(LINGUA_PADRAO))
        base = set(_ler_lingua(LINGUA_PADRAO))
        idiomas = []
        for cod in nomes:
            propria = _ler_lingua(cod)
            traduzidas = total if cod == LINGUA_PADRAO else len(base & set(propria))
            idiomas.append({'cod': cod, 'nome': propria.get('idioma.nome') or cod,
                            'traduzidas': traduzidas, 'total': total})
        # O português primeiro: é o original.
        idiomas.sort(key=lambda i: (i['cod'] != LINGUA_PADRAO,))
        return {'success': True, 'idiomas': idiomas, 'atual': lingua_escolhida()}

    def set_idioma(self, cod):
        if not codigo_valido(cod):
            return {'success': False, 'error': texto('config.idioma.erro_codigo', cod=cod)}
        gravar_json_de_config('idioma.json', {'idioma': cod})
        gravar_textos_para_a_tela()
        return {'success': True, 'idioma': cod}
