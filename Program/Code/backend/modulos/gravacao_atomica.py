"""Grava um JSON por substituição: arquivo temporário primeiro, `os.replace()` depois, insistindo enquanto o Windows disser "acesso negado"."""
import os
import json
import time


def gravar_json_atomico(caminho, dados):
    """Grava por substituição: `.tmp` primeiro, `os.replace()` depois.

    Uma queda no meio da escrita não pode deixar o arquivo truncado. `os.replace()` é
    atômico no mesmo volume — ou o arquivo é o velho inteiro, ou o novo
    inteiro, nunca metade de cada.
    """
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    temporario = caminho + '.tmp'
    with open(temporario, 'w', encoding='utf-8') as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)
    _substituir_teimosamente(temporario, caminho)


# Quanto se insiste no `os.replace()`, e de quanto em quanto.
TENTATIVAS_DE_SUBSTITUICAO = 12
INTERVALO_ENTRE_SUBSTITUICOES = 0.04


def _substituir_teimosamente(temporario, caminho):
    """`os.replace()` que insiste enquanto o Windows disser "acesso negado".

    ⚠️ NÃO É CONCORRÊNCIA DE ESCRITA — essa o `.lock` já resolve. É LEITURA.
    No Windows, `os.replace()` falha com `WinError 5` enquanto QUALQUER handle
    do destino estiver aberto, e o `open()` do Python não pede
    `FILE_SHARE_DELETE`. As leituras puras (`_trab_carregar_layout`,
    `_trab_carregar`) são de propósito sem lock, e a tela recarrega sozinha a
    cada ação — então uma dessas leituras cai em cima da gravação de vez em
    quando. O sintoma era exatamente esse: excluir um nó da Oficina falhava com
    `[WinError 5] Acesso negado: 'Layout.json.tmp' -> 'Layout.json'`, e só ÀS
    VEZES — assinatura de corrida, não de permissão.

    A janela dessas leituras é de milissegundos; meio segundo de insistência
    cobre com folga. Passado o teto, o erro sobe igual: engolir a falha aqui
    deixaria a gravação silenciosamente perdida, que é pior que o aviso.
    """
    for tentativa in range(TENTATIVAS_DE_SUBSTITUICAO):
        try:
            os.replace(temporario, caminho)
            return
        except PermissionError:
            if tentativa == TENTATIVAS_DE_SUBSTITUICAO - 1:
                raise
            time.sleep(INTERVALO_ENTRE_SUBSTITUICOES)
