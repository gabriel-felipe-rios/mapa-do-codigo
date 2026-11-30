"""Aba Análise › Código: o que o programa sabe sobre um arquivo (só LÊ).

Pergunta desta peça: o raio-x de um arquivo (Resumo, Pipeline, definições,
operações de disco, termos, usos e ligações), o texto do arquivo e a busca por
conteúdo. Só responde a partir do que `consulta_codigo_dados` monta.

Trazido do teste «Workshop/Script teste 2/backend/leitor.py» (Reforma do Teste 2,
rodada 39).
"""
import os

from .constantes import *
from .consulta_codigo_dados import (
    TAMANHO_MAXIMO, carregar, contar, ler_texto, pasta_do_projeto,
)
from .consulta_codigo_pasta import sintese_do_arquivo
from modulos.idioma import texto as texto_da_tela

LIMITE_RESULTADOS = 300


def _conferir(dados, caminho):
    if caminho not in dados['arquivos_set']:
        raise ValueError(texto_da_tela('backend.consulta.arquivo_fora_do_projeto'))


def _ligacoes(dados, caminho):
    """Os arquivos ligados a este, com a direção, os nomes que os ligam e o peso (para o gráfico e a lista)."""
    importa = dados['importa'].get(caminho, set())
    importado_por = dados['importado_por'].get(caminho, set())
    mapa = {}

    def entrada(outro):
        return mapa.setdefault(outro, {'usa': False, 'usado_por': False, 'import': False, 'nomes': set()})

    for outro in importa | dados['chama'].get(caminho, set()):
        item = entrada(outro)
        item['usa'] = True
        item['import'] = item['import'] or outro in importa
        item['nomes'] |= dados['nomes_da_ligacao'].get((caminho, outro), set())
    for outro in importado_por | dados['chamado_por'].get(caminho, set()):
        item = entrada(outro)
        item['usado_por'] = True
        item['import'] = item['import'] or outro in importado_por
        item['nomes'] |= dados['nomes_da_ligacao'].get((outro, caminho), set())

    ligacoes = []
    for outro, item in mapa.items():
        if item['usa'] and item['usado_por']:
            direcao = 'ambos'
        else:
            direcao = 'usa' if item['usa'] else 'usado_por'
        nomes = sorted(item['nomes'])
        peso = len(nomes) + (2 if item['import'] else 0)
        ligacoes.append({
            'arquivo': outro,
            'direcao': direcao,
            'usa': item['usa'],
            'usado_por': item['usado_por'],
            'import': item['import'],
            'nomes': nomes[:12],
            'total_nomes': len(nomes),
            'peso': max(peso, 1),
        })
    ligacoes.sort(key=lambda l: (-l['peso'], l['arquivo']))
    return ligacoes


def raio_x(id_projeto, caminho):
    """Tudo o que o programa já sabe sobre um arquivo: Pipeline, definições, termos, ligações e usos por linha."""
    dados = carregar(id_projeto)
    _conferir(dados, caminho)
    ligacoes = _ligacoes(dados, caminho)
    bloco_extra = dados['extra'].get(caminho, {'definicoes': [], 'operacoes_disco': []})
    # Índice do código: símbolos (função, método, classe…) e variáveis e constantes, na ordem do arquivo
    simbolos = sorted(
        [{**s, 'em_funcao': ''} for s in dados['simbolos'].get(caminho, [])] + bloco_extra['definicoes'],
        key=lambda d: d['linha'],
    )
    termos = dados['termos'].get(caminho, [])
    blocos = [dados['blocos'][b] for b in dados['blocos_do_arquivo'].get(caminho, []) if b in dados['blocos']]
    cadeias = dados['cadeias_do_arquivo'].get(caminho, [])
    usa = [l['arquivo'] for l in ligacoes if l['usa']]
    usado_por = [l['arquivo'] for l in ligacoes if l['usado_por']]
    return {
        'arquivo': caminho,
        'sintese': sintese_do_arquivo(dados['pasta'], caminho, inteira=True),
        'resumo': {
            'linhas': dados['linhas'][caminho],
            'definicoes': len(simbolos),
            'termos': len(termos),
            'blocos': len(blocos),
            'cadeias': len(cadeias),
            'usa': len(usa),
            'usado_por': len(usado_por),
            'usos_por_nome': len(dados['chama_linhas'].get(caminho, [])),
            'tipos': contar([s['tipo'] for s in simbolos]),
            'topicos': contar([t['topico'] for t in termos]),
        },
        'pipeline': {
            'hub': caminho in dados['hubs'],
            'blocos': blocos,
            'cadeias': cadeias,
        },
        'definicoes': simbolos,
        'operacoes_disco': bloco_extra['operacoes_disco'],
        'usos_definicoes': dados['usos_da_definicao'].get(caminho, {}),
        'termos': termos,
        'usos': {'usa': usa, 'usado_por': usado_por},
        'ligacoes': ligacoes,
        'usos_linha': dados['chama_linhas'].get(caminho, []),
    }


def ler_arquivo(id_projeto, caminho):
    """O texto do arquivo, lido do disco. Nunca escreve."""
    dados = carregar(id_projeto)
    _conferir(dados, caminho)
    completo = os.path.join(dados['raiz'], *caminho.split('/'))
    if os.path.getsize(completo) > TAMANHO_MAXIMO:
        raise ValueError(texto_da_tela('backend.consulta.arquivo_grande_demais'))
    return {'caminho': caminho, 'texto': ler_texto(completo)}


def buscar_conteudo(id_projeto, termo):
    """Linhas dos arquivos do projeto que contêm o termo (sem diferenciar maiúscula)."""
    procurado = (termo or '').strip().lower()
    if not procurado:
        return []
    dados = carregar(id_projeto)
    achados = []
    for caminho in dados['arquivos']:
        completo = os.path.join(dados['raiz'], *caminho.split('/'))
        try:
            if os.path.getsize(completo) > TAMANHO_MAXIMO:
                continue
            linhas = ler_texto(completo).splitlines()
        except OSError:
            continue
        for numero, linha in enumerate(linhas, 1):
            if procurado in linha.lower():
                achados.append({'caminho': caminho, 'linha': numero, 'trecho': linha.strip()[:200]})
                if len(achados) >= LIMITE_RESULTADOS:
                    return achados
    return achados
