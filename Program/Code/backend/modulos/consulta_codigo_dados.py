"""Aba Análise › Código: a leitura dos dados do projeto (só LÊ).

Pergunta desta peça: o que o programa já gravou sobre o projeto, lido e
arrumado em memória — o Pipeline (`_niveis.json`), o grafo de imports, o
Índice de símbolos (com o bloco `extra`), os identificadores, o glossário e a
árvore de arquivos. Nada aqui escreve. As peças irmãs (`consulta_codigo_pasta`,
`consulta_codigo_arquivo`) só respondem a partir do que esta monta.

Trazido do teste «Workshop/Script teste 2/backend/leitor.py» (Reforma do Teste 2,
rodada 39). A memória deste módulo é `_cache`: some quando o programa fecha ou
quando se pede recarregar.
"""
import json
import os

from .constantes import *
from modulos.idioma import texto as texto_da_tela

CAMINHO_NIVEIS = ('Automação', 'Rotinas', 'Pipeline', '_niveis.json')
CAMINHO_GRAFO = ('Automação', 'Rotinas', 'Grafo de Imports', 'grafo.json')
CAMINHO_SIMBOLOS = ('Análise', 'Índice de Símbolos.json')
CAMINHO_TERMOS = ('Automação', 'Rotinas', 'Glossário', '_termos.json')
CAMINHO_IDENTIFICADORES = ('Automação', 'Rotinas', 'Índice de Identificadores', 'identificadores.json')
CAMINHO_WORKSPACE = ('Projeto', 'Workspace.json')

# Uso por nome: um arquivo chama um nome definido em outro. Nome definido em muitos arquivos é genérico demais.
MAX_DEFINICOES_POR_NOME = 5
EXTENSOES_DE_CHAMADA = ('.py', '.js')

TAMANHO_MAXIMO = 2 * 1024 * 1024  # arquivo maior que isso não é aberto nesta tela
LIMITE_USOS_NA_LINHA = 2000
LIMITE_USOS_DA_DEFINICAO = 200

_cache = {}  # projeto → dados já lidos


def _ler_json(*partes):
    with open(os.path.join(*partes), 'r', encoding='utf-8') as arquivo:
        return json.load(arquivo)


def _ler_opcional(padrao, *partes):
    try:
        return _ler_json(*partes)
    except (OSError, ValueError):
        return padrao


def ler_texto(caminho):
    with open(caminho, 'r', encoding='utf-8', errors='replace', newline='') as arquivo:
        return arquivo.read()


def _contar_linhas(caminho):
    try:
        if os.path.getsize(caminho) > TAMANHO_MAXIMO:
            return 0
        return len(ler_texto(caminho).splitlines())
    except OSError:
        return 0


def relativo(caminho_absoluto, raiz):
    """O caminho dentro da raiz do projeto, com '/'. None se não estiver lá dentro."""
    if not caminho_absoluto or not raiz or not os.path.isabs(caminho_absoluto):
        return None
    try:
        caminho_relativo = os.path.relpath(caminho_absoluto, raiz)
    except ValueError:  # outra unidade de disco
        return None
    if caminho_relativo.startswith('..'):
        return None
    return caminho_relativo.replace('\\', '/')


def extensao_de(nome):
    """Igual ao programa original: o que vem depois do último ponto (ponto na primeira posição não conta)."""
    ponto = nome.rfind('.')
    return nome[ponto + 1:].lower() if ponto > 0 else ''


def contar(valores):
    """Quantas vezes cada valor aparece, do mais frequente para o menos."""
    contagem = {}
    for valor in valores:
        contagem[valor] = contagem.get(valor, 0) + 1
    return dict(sorted(contagem.items(), key=lambda par: (-par[1], par[0])))


def pasta_do_projeto(id_projeto):
    if not id_projeto or os.path.basename(id_projeto) != id_projeto:
        raise ValueError(texto_da_tela('backend.consulta.projeto_invalido'))
    pasta = os.path.join(PROJECTS_DIR, id_projeto)
    if not os.path.isfile(os.path.join(pasta, *CAMINHO_NIVEIS)):
        raise ValueError(texto_da_tela('backend.consulta.sem_pipeline'))
    return pasta


def indice_de_sufixos(arquivos):
    """'Code/backend/x.py' acha 'Program/Code/backend/x.py' quando só um arquivo termina assim."""
    indice = {}
    for arquivo in arquivos:
        partes = arquivo.split('/')
        for inicio in range(len(partes)):
            sufixo = '/'.join(partes[inicio:])
            if sufixo not in indice:
                indice[sufixo] = arquivo
            elif indice[sufixo] != arquivo:
                indice[sufixo] = None  # mais de um arquivo com esse final: não chuta
    return indice


def carregar(id_projeto):
    if id_projeto in _cache:
        return _cache[id_projeto]
    pasta = pasta_do_projeto(id_projeto)
    niveis = _ler_json(pasta, *CAMINHO_NIVEIS)
    grafo = _ler_opcional({}, pasta, *CAMINHO_GRAFO)
    raiz = _ler_opcional({}, pasta, *CAMINHO_WORKSPACE).get('root_folder', '')

    # Arquivos: os do grafo e os que estão nos blocos, só os que existem de fato na pasta do código
    linhas = {no['id']: int(no.get('lines') or 0) for no in grafo.get('nodes', []) if no.get('id')}
    candidatos = set(linhas)
    for bloco in niveis.get('blocos', []):
        candidatos.update(bloco.get('arquivos', []))
    arquivos = sorted(a for a in candidatos if raiz and os.path.isfile(os.path.join(raiz, *a.split('/'))))
    arquivos_set = set(arquivos)
    for arquivo in arquivos:
        if arquivo not in linhas:
            linhas[arquivo] = _contar_linhas(os.path.join(raiz, *arquivo.split('/')))
    indice = indice_de_sufixos(arquivos)

    def resolver(entrada):
        if entrada in arquivos_set:
            return entrada
        return indice.get(entrada)

    # Definições: o Índice de Símbolos, arquivo por arquivo. O mesmo arquivo traz, num bloco 'extra',
    # as variáveis e constantes e as operações de disco que o programa original já escreveu.
    bruto_indice = _ler_opcional({}, pasta, *CAMINHO_SIMBOLOS)
    simbolos = {}
    brutos_simbolos = bruto_indice.get('symbols', [])
    for item in (brutos_simbolos if isinstance(brutos_simbolos, list) else []):
        arquivo = relativo(item.get('file'), raiz)
        if arquivo in arquivos_set:
            simbolos.setdefault(arquivo, []).append({
                'nome': item.get('name', ''),
                'tipo': item.get('type', ''),
                'linha': int(item.get('line') or 0),
            })
    for lista in simbolos.values():
        lista.sort(key=lambda s: s['linha'])

    extra = {}
    brutos_extra = (bruto_indice.get('extra') or {}).get('arquivos', {})
    for caminho_absoluto, bloco in (brutos_extra.items() if isinstance(brutos_extra, dict) else []):
        arquivo = relativo(caminho_absoluto, raiz)
        if arquivo not in arquivos_set:
            continue
        extra[arquivo] = {
            'definicoes': [
                {
                    'nome': d.get('nome', ''),
                    'tipo': d.get('tipo', ''),
                    'linha': int(d.get('linha') or 0),
                    'em_funcao': d.get('em_funcao') or '',
                }
                for d in bloco.get('definicoes', [])
            ],
            'operacoes_disco': [
                {
                    'linha': int(o.get('linha') or 0),
                    'tipo': o.get('tipo', ''),
                    'chamada': o.get('chamada', ''),
                    'alvo': o.get('alvo', ''),
                    'trecho': o.get('trecho', ''),
                    'via': [v.get('chamada', '') for v in o.get('via', [])],
                }
                for o in bloco.get('operacoes_disco', [])
            ],
        }

    # Termos: o Glossário, termo por termo, com os arquivos onde ele aparece
    termos = {}
    brutos_termos = _ler_opcional({}, pasta, *CAMINHO_TERMOS).get('termos', {})
    for nome, info in (brutos_termos.items() if isinstance(brutos_termos, dict) else []):
        for entrada in info.get('arquivos', []):
            arquivo = resolver(entrada)
            if arquivo:
                termos.setdefault(arquivo, []).append({
                    'termo': nome,
                    'topico': info.get('topico', ''),
                    'definicao': info.get('definicao', ''),
                })
    for lista in termos.values():
        lista.sort(key=lambda t: t['termo'].lower())

    # Imports: quem importa quem, pelo grafo
    importa, importado_por = {}, {}
    for aresta in grafo.get('edges', []):
        origem, destino = aresta.get('source'), aresta.get('target')
        if origem in arquivos_set and destino in arquivos_set and origem != destino:
            importa.setdefault(origem, set()).add(destino)
            importado_por.setdefault(destino, set()).add(origem)

    # Uso por nome: o índice de identificadores diz, linha por linha, quem usa um nome definido em outro.
    # O grafo só enxerga import; isto cobre o resto dos .py e .js.
    chama_linhas, chama, chamado_por, nomes_da_ligacao = {}, {}, {}, {}
    usos_da_definicao = {}  # arquivo que define → nome → os lugares onde outro arquivo usa esse nome
    brutos_nomes = _ler_opcional({}, pasta, *CAMINHO_IDENTIFICADORES).get('nomes', {})
    for nome, lista in (brutos_nomes.items() if isinstance(brutos_nomes, dict) else []):
        if not isinstance(lista, list):
            continue
        definicoes = []
        for registro in lista:
            if registro.get('tipo') == 'definicao':
                arquivo = relativo(registro.get('abs'), raiz)
                if arquivo in arquivos_set and arquivo.endswith(EXTENSOES_DE_CHAMADA):
                    definicoes.append({'arquivo': arquivo, 'linha': int(registro.get('linha') or 0)})
        if not definicoes or len({d['arquivo'] for d in definicoes}) > MAX_DEFINICOES_POR_NOME:
            continue
        for registro in lista:
            if registro.get('tipo') == 'definicao':
                continue
            origem = relativo(registro.get('abs'), raiz)
            if origem not in arquivos_set or not origem.endswith(EXTENSOES_DE_CHAMADA):
                continue
            outros = [d for d in definicoes if d['arquivo'] != origem]
            if not outros:
                continue
            for definido in {d['arquivo'] for d in outros}:
                lista_de_usos = usos_da_definicao.setdefault(definido, {}).setdefault(nome, [])
                if len(lista_de_usos) < LIMITE_USOS_DA_DEFINICAO:
                    lista_de_usos.append({'arquivo': origem, 'linha': int(registro.get('linha') or 0)})
            usos = chama_linhas.setdefault(origem, [])
            if len(usos) < LIMITE_USOS_NA_LINHA:
                usos.append({
                    'nome': nome,
                    'linha': int(registro.get('linha') or 0),
                    'definido_em': outros,
                })
            for arquivo in {d['arquivo'] for d in outros}:
                chama.setdefault(origem, set()).add(arquivo)
                chamado_por.setdefault(arquivo, set()).add(origem)
                nomes_da_ligacao.setdefault((origem, arquivo), set()).add(nome)

    # Pipeline: blocos, cadeias e os hubs
    areas = {a['id']: a.get('nome', a['id']) for a in niveis.get('areas', []) if a.get('id')}
    blocos = {}
    for bloco in niveis.get('blocos', []):
        if bloco.get('id'):
            blocos[bloco['id']] = {
                'id': bloco['id'],
                'nome': bloco.get('nome', bloco['id']),
                'area': areas.get(bloco.get('area'), ''),
            }
    blocos_do_arquivo = {}
    for bloco in niveis.get('blocos', []):
        for arquivo in bloco.get('arquivos', []):
            if arquivo in arquivos_set:
                blocos_do_arquivo.setdefault(arquivo, []).append(bloco.get('id'))
    cadeias_do_arquivo = {}
    for cadeia in niveis.get('cadeias', []):
        passos = cadeia.get('passos', [])
        bloco = blocos.get(cadeia.get('bloco'), {})
        base = {
            'cadeia': cadeia.get('id', ''),
            'nome': cadeia.get('nome', ''),
            'emoji': cadeia.get('emoji', ''),
            'bloco': bloco.get('nome', ''),
            'area': bloco.get('area', ''),
            'passos': len(passos),
            'cabeca': cadeia.get('cabeca', ''),
            # A cadeia inteira, para a aba Pipeline desenhar o caminho até o arquivo
            'passos_completos': [
                {
                    'ordem': passo.get('ordem'),
                    'origem': passo.get('origem', ''),
                    'destino': passo.get('destino', ''),
                    'via': passo.get('via', ''),
                    'frase': passo.get('frase', ''),
                }
                for passo in sorted(passos, key=lambda p: p.get('ordem') or 0)
            ],
        }
        ja_listado = set()
        cabeca = cadeia.get('cabeca')
        if cabeca in arquivos_set:
            ja_listado.add(cabeca)
            cadeias_do_arquivo.setdefault(cabeca, []).append({**base, 'passo': None, 'frase': ''})
        for passo in passos:
            for arquivo in (passo.get('origem'), passo.get('destino')):
                if arquivo in arquivos_set and arquivo not in ja_listado:
                    ja_listado.add(arquivo)
                    cadeias_do_arquivo.setdefault(arquivo, []).append({
                        **base,
                        'passo': passo.get('ordem'),
                        'frase': passo.get('frase', ''),
                    })

    dados = {
        'raiz': raiz,
        'gerado_em': niveis.get('gerado_em', ''),
        'contagem': {
            'areas': len(niveis.get('areas', [])),
            'blocos': len(niveis.get('blocos', [])),
            'cadeias': len(niveis.get('cadeias', [])),
        },
        'arquivos': arquivos,
        'arquivos_set': arquivos_set,
        'linhas': {a: linhas[a] for a in arquivos},
        'simbolos': simbolos,
        'extra': extra,
        'usos_da_definicao': usos_da_definicao,
        'termos': termos,
        'importa': importa,
        'importado_por': importado_por,
        'chama': chama,
        'chamado_por': chamado_por,
        'nomes_da_ligacao': nomes_da_ligacao,
        'chama_linhas': chama_linhas,
        'blocos': blocos,
        'blocos_do_arquivo': blocos_do_arquivo,
        'cadeias_do_arquivo': cadeias_do_arquivo,
        'hubs': set(niveis.get('hubs', [])),
        'pasta': pasta,
    }
    _cache[id_projeto] = dados
    return dados


def esquecer(id_projeto):
    _cache.pop(id_projeto, None)
