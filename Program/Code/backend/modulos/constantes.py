import os
import re
import json
import shutil
import threading
import uuid
import time
import ctypes
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime

import webview

# `PROJECTS_DIR` e os ajudantes de caminho de dados do usuário moram em
# `caminhos.py`, não aqui: este arquivo guarda valores fixos do PROGRAMA (onde
# ficam os .json de configuração, o regex de nome inválido), e o layout dos
# dados do usuário é outra responsabilidade. O reexport é o que mantém
# `from .constantes import *` funcionando em todo o backend sem nenhuma
# alteração — e é a razão de `caminhos.py` ser o dono de `PROJECTS_DIR`, e não
# o contrário: na outra ordem os dois módulos se importariam em círculo.
from .caminhos import *

# Pelo mesmo motivo, e com a mesma mecânica: os PADRÕES DE FÁBRICA (o endereço
# do LM Studio, o paralelismo, o teto da saída) são "qual valor", não "onde
# fica", e moram no irmão especializado. Reexportados aqui para que ninguém
# precise saber que a divisão existe.
from .padroes_de_fabrica import *

# E, pela terceira vez, a mesma mecânica: o CATÁLOGO DAS FERRAMENTAS DO MCP é
# "quais são elas", nem onde ficam nem que valor assumem. Mora no irmão
# especializado e é reexportado aqui — `arquivos.py` monta o `--enabled` do
# `.mcp.json` a partir dele, e o servidor MCP o importa direto, sem passar por
# esta porta (ver o aviso no cabeçalho de `catalogo_mcp.py`).
from .catalogo_mcp import *

ARQUIVOS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'User data')
)
# Ícones que o usuário trouxe na categoria Ícones de arquivo (D16, D23).
ICONES_DO_USUARIO_DIR = os.path.join(ARQUIVOS_DIR, 'Assets')
# Os itens DO PROGRAMA da biblioteca (MCPs e Instruções base «Mapa do código» e
# «Outros projetos»). Moram com o programa, não em `User data/`, que é só do que
# o usuário põe (2026-11-30). A listagem soma as duas pastas.
PROGRAMA_ARQUIVOS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..', 'Assets', 'Biblioteca do programa')
)
# `PROJECTS_DIR` e os ajudantes `obter_*` moram em `caminhos.py`: quem decide
# ONDE as coisas ficam é aquele módulo. O `from .caminhos import *` lá em cima
# os traz para cá, e quem faz `from .constantes import *` não nota diferença.
# Toda configuração escolhida pelo usuário mora aqui, num lugar só. Antes os
# .json ficavam em `Code/constants/`, mas `Code/` é código do programa: uma
# atualização que substituísse a pasta apagaria a configuração de quem usa.
CONFIGS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..', 'Internal', 'config')
)
# ⚠️ DESDE 23/09/2026 CADA CATEGORIA DE CONFIGURAÇÕES TEM O PRÓPRIO JSON, e o
# mapa chave → arquivo mora em `configuracoes_arquivos.py`. `settings.json`
# guarda só as sobras: a chave que não tem arquivo de categoria.
SETTINGS_FILE = os.path.join(CONFIGS_DIR, 'settings.json')
# Os inícios rápidos de Configurações › Preparar projeto (`inicios_rapidos` e
# `inicio_rapido_padrao`) moram num arquivo À PARTE: é o pedaço que o usuário
# edita à mão e leva de um lugar para outro.
INICIOS_RAPIDOS_FILE = os.path.join(CONFIGS_DIR, 'preparar-projeto.json')
CODE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..')
)
TAB_ORDER_FILE = os.path.join(CONFIGS_DIR, 'ordem-das-abas.json')
DOC_TECNICA_LIMITE_FILE = os.path.join(CONFIGS_DIR, 'doc-tecnica-limite.json')
RENDER_MAPAS_FILE = os.path.join(CONFIGS_DIR, 'desempenho-dos-mapas.json')
# Grupos/subgrupos/tags de projeto (cor + hierarquia) e a atribuição de cada
# projeto a eles — chave por ID, não por nome, pra sobreviver a renomear
# grupo/tag. A descrição livre de cada projeto mora num arquivo À PARTE
# (`PROJETOS_DESCRICOES_FILE`) porque muda com frequência bem diferente: um
# texto edita a toda hora, a taxonomia quase nunca — gravar os dois juntos
# faria toda descrição reescrever a lista inteira de grupos/tags.
PROJETOS_GRUPOS_FILE = os.path.join(CONFIGS_DIR, 'projetos-grupos.json')
PROJETOS_DESCRICOES_FILE = os.path.join(CONFIGS_DIR, 'projetos-descricoes.json')
# Configurações › "Arquivos que o programa lê" — GLOBAL, vale para todos os
# projetos. Um arquivo por vista que grava (D12), para dar para editar à mão:
#   · Nunca ler        → o que o programa nem enxerga (pasta, arquivo, extensão)
#   · O que é código   → linguagens com as extensões delas, formatos, soltas
#   · Exceções         → o que cada parte que lê de outro jeito acrescenta e
#                        retira da lista de onde ela parte
# A quarta vista, Quem lê o quê, é só leitura e não tem arquivo.
# Quem lê e grava os três é `configuracoes_extensoes.py`.
NUNCA_LER_FILE = os.path.join(CONFIGS_DIR, 'arquivos-que-o-programa-le-nunca-ler.json')
O_QUE_E_CODIGO_FILE = os.path.join(CONFIGS_DIR, 'arquivos-que-o-programa-le-o-que-e-codigo.json')
EXCECOES_FILE = os.path.join(CONFIGS_DIR, 'arquivos-que-o-programa-le-excecoes.json')
# O mapa dos ícones de arquivo: `Program/Assets/icons/mapa.json`.
MAPA_ICONES_FILE = os.path.join(CODE_DIR, '..', 'Assets', 'icons', 'mapa.json')
# Os ícones da interface do programa (rotinas, selos): um `.svg` por id.
ICONES_INTERFACE_DIR = os.path.join(CODE_DIR, '..', 'Assets', 'ui-icons')
# Onde os prompts e os textos por língua moram (`Program/Idiomas/`) é de
# `caminhos.py` (`obter_prompt_de_rotina`, `obter_texto_longo`…): o
# `from .caminhos import *` lá em cima os traz para cá.
INVALID_CHARS = re.compile(r'[\\/:*?"<>|]')

# Sentinel de `mudados_pre` em
# `executar_agente_documentacao_tecnica`: "ninguém calculou antes, calcule
# você mesmo comparando com a linha de base salva" (o comportamento de
# sempre). Um chamador que JÁ sabe o que mudou — `_ac_run_cycle`, que teria
# que perguntar DEPOIS do Hashes regravar a própria linha de base, quando a
# resposta já seria sempre "nada mudou" — passa o conjunto (ou `None` na
# primeira leva, sem baseline) explicitamente e pula esse cálculo.
MUDADOS_AUTO = '__calcular_automaticamente__'


def _validate_name(name):
    if not name:
        return 'Nome não pode ser vazio.'
    if INVALID_CHARS.search(name):
        return 'Nome contém caracteres inválidos.'
    return None
