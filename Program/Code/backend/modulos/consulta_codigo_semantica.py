"""Aba Análise › Código: a busca Semântica (só LÊ o índice que já existe).

Pergunta desta peça: qual arquivo e qual pasta do projeto parecem com o termo.
Usa o mesmo índice de embeddings da Documentação técnica (um vetor por arquivo)
e do Resumo de pastas (um vetor por pasta), com o mesmo modelo e o mesmo critério
de pontuação de `DocumentacaoMixin.search_embeddings`. Não gera dado novo.

O índice guarda os caminhos da Documentação (relativos à pasta Program, com o
`.md` no fim). Aqui cada um vira o caminho da árvore de Código, pelo mesmo
casamento por sufixo que o Pipeline usa.
"""
import numpy as np

from .agentes import embedding_store as _store
from .agentes import embedding_store_migracao as _migracao
from .consulta_codigo_dados import carregar, indice_de_sufixos

TIPO_ARQUIVO = 'documentacao-tecnica'
TIPO_PASTA = 'resumo-pastas'
MENSAGEM_SEM_INDICE = ('Nenhum embedding encontrado. Execute o agente Embedding Semântico '
                       'primeiro, pelo card Processar.')


def _sem_extensao_md(caminho):
    return caminho[:-3] if caminho.endswith('.md') else caminho


def _pastas_da_arvore(arquivos):
    """Todas as pastas que contêm arquivos do projeto, com o caminho completo."""
    pastas = set()
    for arquivo in arquivos:
        partes = arquivo.split('/')
        for nivel in range(1, len(partes)):
            pastas.add('/'.join(partes[:nivel]))
    return sorted(pastas)


def _melhores_por_fonte(meta, scores, tipo):
    """Um resultado por documento (o melhor pedaço de cada um), do mais parecido para o menos."""
    ordem = np.argsort(-scores)
    vistos, resultados = set(), []
    for i in ordem:
        registro = meta[int(i)]
        fonte = _sem_extensao_md(registro['source_file'])
        if fonte in vistos:
            continue
        vistos.add(fonte)
        resultados.append({
            'fonte': fonte,
            'tipo': tipo,
            'score': float(scores[int(i)]),
            'trecho': registro.get('excerpt', ''),
        })
    return resultados


def buscar(api, project_name, termo, top_k=20):
    """Os arquivos e as pastas do projeto mais parecidos com o termo, com a porcentagem de semelhança."""
    dados = carregar(project_name)
    _migracao.migrate_json_tree(project_name)

    vetor, erro = api._emb_embed_text(termo, papel='busca')
    if vetor is None:
        raise ValueError(erro or 'Não foi possível gerar o embedding do termo.')
    qvec = np.asarray(vetor, dtype=np.float32)
    norma = np.linalg.norm(qvec)
    if norma > 1e-9:
        qvec = qvec / norma

    arquivos_de_codigo = indice_de_sufixos(dados['arquivos'])
    pastas_de_codigo = indice_de_sufixos(_pastas_da_arvore(dados['arquivos']))

    achados, existe_algum = [], False
    for tipo, ehPasta, indice in ((TIPO_ARQUIVO, False, arquivos_de_codigo), (TIPO_PASTA, True, pastas_de_codigo)):
        matriz, meta = _store.load_matrix(project_name, tipo)
        if matriz.shape[0] == 0:
            continue
        existe_algum = True
        for resultado in _melhores_por_fonte(meta, matriz @ qvec, tipo):
            caminho = indice.get(resultado['fonte'])
            if not caminho:  # não existe na árvore de Código, ou o sufixo é ambíguo: não chuta
                continue
            achados.append({
                'caminho': caminho,
                'ehPasta': ehPasta,
                'trecho': resultado['trecho'],
                'score': round(resultado['score'] * 100),
            })

    if not existe_algum:
        return {'itens': [], 'mensagem': MENSAGEM_SEM_INDICE}
    achados.sort(key=lambda a: -a['score'])
    return {'itens': achados[:top_k], 'mensagem': ''}
