"""Ler e gravar um JSON de `Program/Internal/config/`: lê devolvendo `{}` se faltar ou estiver corrompido; grava por arquivo temporário e `os.replace`."""

import os
import json

from .constantes import CONFIGS_DIR


def ler_json_de_config(nome_arquivo, exigir_dicionario=False):
    """Lê um JSON de `Internal/config/` — `{}` se não existir, se o disco
    recusar ou se o conteúdo estiver corrompido.

    Devolver `{}` em vez de lançar é deliberado: um arquivo de estado
    corrompido não pode impedir a lista inteira de pintar. O usuário vê tudo
    desligado (o padrão de fábrica) em vez de uma tela vazia sem explicação.

    `exigir_dicionario` existe para os arquivos de ORDEM, que são sempre um
    mapa `{pasta: [nomes]}`: um JSON válido mas com uma lista no topo viraria
    um `.get` em lista logo adiante.
    """
    caminho = os.path.join(CONFIGS_DIR, nome_arquivo)
    if not os.path.exists(caminho):
        return {}
    try:
        with open(caminho, 'r', encoding='utf-8') as f:
            dado = json.load(f)
    except (json.JSONDecodeError, OSError):
        return {}
    if exigir_dicionario and not isinstance(dado, dict):
        return {}
    return dado


def gravar_json_de_config(nome_arquivo, dado):
    """Grava um JSON em `Internal/config/`, criando a pasta se preciso.

    ⚠️ Grava num arquivo temporário ao lado e TROCA com `os.replace`, que é
    atômico no Windows. Escrever direto por cima do arquivo deixava uma janela
    em que uma queda do programa (ou do disco) o cortava no meio — e
    `ler_json_de_config` devolve `{}` para JSON corrompido, de propósito. O
    sintoma seria uma configuração voltar ao padrão de fábrica, sem uma linha
    de explicação.
    """
    os.makedirs(CONFIGS_DIR, exist_ok=True)
    destino = os.path.join(CONFIGS_DIR, nome_arquivo)
    temporario = destino + '.tmp'
    with open(temporario, 'w', encoding='utf-8') as f:
        json.dump(dado, f, ensure_ascii=False, indent=2)
    os.replace(temporario, destino)
