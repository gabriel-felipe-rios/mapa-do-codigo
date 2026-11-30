"""Aba Análise › Código: o que há numa pasta, e a árvore com os ícones (só LÊ).

Pergunta desta peça: o que mostrar quando o usuário clica numa pasta (o papel,
os arquivos com a síntese, as subpastas e os números) e de que ícones a árvore
precisa. A síntese e o papel vêm da documentação que o programa já gravou.

Trazido do teste «Workshop/Script teste 2/backend/leitor.py» (Reforma do Teste 2,
rodada 39). Os ícones saem de `Program/Assets/icons/`, como nas outras telas.
"""
import base64
import json
import os
import re

from .constantes import *
from .configuracoes import chave_de_pasta_para_icone, mapa_icones_somado
from .consulta_codigo_dados import carregar, esquecer, extensao_de, pasta_do_projeto
from modulos.idioma import texto as texto_da_tela

ICONES_DIR = os.path.dirname(MAPA_ICONES_FILE)

CAMINHO_DOC_ARQUIVOS = ('Automação', 'Rotinas', 'Documentação Técnica')
CAMINHO_DOC_PASTAS = ('Automação', 'Rotinas', 'Resumo de Pastas')


def _svg(relativo_ao_icone):
    """O desenho de um ícone do pacote. None se não existir."""
    try:
        with open(os.path.join(ICONES_DIR, *relativo_ao_icone.split('/')), 'r', encoding='utf-8') as arquivo:
            return arquivo.read()
    except OSError:
        return None


def _desenho_do_usuario(nome):
    """O desenho de um ícone de `User data/Assets/` (valor `@nome` do mapa)."""
    caminho = os.path.join(ICONES_DO_USUARIO_DIR, nome)
    try:
        if nome.lower().endswith('.svg'):
            with open(caminho, 'r', encoding='utf-8') as arquivo:
                return arquivo.read()
        tipo = 'image/png' if nome.lower().endswith('.png') else 'image/jpeg'
        with open(caminho, 'rb') as arquivo:
            return '<img src="data:%s;base64,%s">' % (tipo, base64.b64encode(arquivo.read()).decode('ascii'))
    except OSError:
        return None


def _desenho(subpasta, alvo):
    if alvo.startswith('@'):
        return _desenho_do_usuario(alvo[1:])
    return _svg('%s/%s.svg' % (subpasta, alvo))


def _icones(arquivos):
    """Os desenhos que a árvore usa, pelas mesmas regras do programa original:
    o mapa somado (fábrica + trocas do usuário), como a árvore do programa (F5)."""
    mapa = mapa_icones_somado()
    opcoes = mapa.get('opcoes', {})
    padrao = mapa.get('padrao', {})
    pasta_padrao = padrao.get('pasta', 'folder')
    arquivo_padrao = padrao.get('arquivo', 'file')
    pastas_mapa = {chave_de_pasta_para_icone(k, opcoes): v for k, v in mapa.get('pastas', {}).items()}
    extensoes_mapa = mapa.get('extensoes', {})
    svg_pasta_padrao = _desenho('pastas', pasta_padrao) or ''
    svg_arquivo_padrao = _desenho('arquivos', arquivo_padrao) or ''

    pastas, extensoes = {}, {}
    for arquivo in arquivos:
        partes = arquivo.split('/')
        for pasta in partes[:-1]:
            # A chave de saída fica em minúsculas: é como a árvore do relatório procura.
            chave = pasta.lower()
            if chave not in pastas:
                alvo = pastas_mapa.get(chave_de_pasta_para_icone(pasta, opcoes), pasta_padrao)
                pastas[chave] = _desenho('pastas', alvo) or svg_pasta_padrao
        extensao = extensao_de(partes[-1])
        if extensao not in extensoes:
            extensoes[extensao] = _desenho('arquivos', extensoes_mapa.get(extensao, arquivo_padrao)) or svg_arquivo_padrao
    return {
        'pastas': pastas,
        'arquivos': extensoes,
        'pasta_padrao': svg_pasta_padrao,
        'arquivo_padrao': svg_arquivo_padrao,
    }


def _sem_raiz(caminho):
    """'Program/Code/x.py' vira 'Code/x.py': a documentação conta os caminhos a partir da pasta Program."""
    partes = caminho.split('/', 1)
    return partes[1] if len(partes) > 1 else ''


def _ler_documento(caminho):
    try:
        with open(caminho, 'r', encoding='utf-8') as arquivo:
            return arquivo.read()
    except OSError:
        return ''


def _secao(texto, titulo, inteira=False):
    """O primeiro parágrafo de uma seção '## titulo' da documentação, ou '' se não houver.
    Com `inteira=True`, todos os parágrafos da seção, separados por linha em branco."""
    achado = re.search(rf'^## {re.escape(titulo)}\s*\n(.*?)(?=^## |\Z)', texto, re.M | re.S)
    if not achado:
        return ''
    paragrafos = [' '.join(p.split()) for p in achado.group(1).strip().split('\n\n') if p.strip()]
    if not paragrafos:
        return ''
    return '\n\n'.join(paragrafos) if inteira else paragrafos[0]


def sintese_do_arquivo(pasta, caminho, inteira=False):
    """A síntese do arquivo, como a documentação técnica do programa a escreveu."""
    if not caminho:
        return ''
    doc = os.path.join(pasta, *CAMINHO_DOC_ARQUIVOS, *_sem_raiz(caminho).split('/')) + '.md'
    return _secao(_ler_documento(doc), 'Síntese', inteira)


def _papel_da_pasta(pasta, caminho):
    """O papel da pasta, como o resumo de pastas do programa o escreveu."""
    relativo_ao_projeto = _sem_raiz(caminho)
    if not relativo_ao_projeto:
        return ''
    doc = os.path.join(pasta, *CAMINHO_DOC_PASTAS, *relativo_ao_projeto.split('/')) + '.md'
    return _secao(_ler_documento(doc), 'Papel da pasta')


def pasta(id_projeto, caminho):
    """O que há dentro de uma pasta: o papel, os arquivos com a síntese e as subpastas. Só lê o que já existe."""
    dados = carregar(id_projeto)
    raiz_do_projeto = pasta_do_projeto(id_projeto)
    prefixo = caminho + '/' if caminho else ''
    arquivos, subpastas = [], {}
    todas_as_subpastas = set()  # diretas e as de dentro de subpasta, até o fim da árvore
    total_arquivos = total_linhas = 0
    for arquivo in dados['arquivos']:
        if not arquivo.startswith(prefixo):
            continue
        resto = arquivo[len(prefixo):]
        linhas = dados['linhas'][arquivo]
        total_arquivos += 1
        total_linhas += linhas
        if '/' in resto:
            nome_sub = resto.split('/', 1)[0]
            sub = subpastas.setdefault(prefixo + nome_sub, {'caminho': prefixo + nome_sub, 'nome': nome_sub, 'arquivos': 0, 'linhas': 0})
            sub['arquivos'] += 1
            sub['linhas'] += linhas
            partes = resto.split('/')[:-1]
            for nivel in range(1, len(partes) + 1):
                todas_as_subpastas.add(prefixo + '/'.join(partes[:nivel]))
        else:
            arquivos.append({'caminho': arquivo, 'nome': resto, 'linhas': linhas, 'sintese': sintese_do_arquivo(raiz_do_projeto, arquivo)})
    if caminho and not total_arquivos:
        raise ValueError(texto_da_tela('backend.consulta.pasta_fora_do_projeto'))
    return {
        'caminho': caminho,
        'nome': caminho.split('/')[-1] if caminho else '',
        'papel': _papel_da_pasta(raiz_do_projeto, caminho),
        'total_arquivos': total_arquivos,
        'total_linhas': total_linhas,
        'arquivos': sorted(arquivos, key=lambda a: a['nome'].lower()),
        'subpastas': sorted(subpastas.values(), key=lambda s: s['nome'].lower()),
        'subpastas_totais': len(todas_as_subpastas),
    }


def montar_projeto(id_projeto, recarregar=False):
    """A árvore de arquivos do projeto e os ícones que ela usa."""
    if recarregar:
        esquecer(id_projeto)
    dados = carregar(id_projeto)
    return {
        'id': id_projeto,
        'gerado_em': dados['gerado_em'],
        'contagem': {**dados['contagem'], 'arquivos': len(dados['arquivos'])},
        'arvore': [{'caminho': a, 'linhas': dados['linhas'][a]} for a in dados['arquivos']],
        'icones': _icones(dados['arquivos']),
    }
