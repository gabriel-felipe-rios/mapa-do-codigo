"""Esconde segredos num texto antes de ele ir parar num log.

Quem usa: o Log do LM Studio (`agentes/lm_log.py`) e, na Fase 07, o log do
servidor MCP. Os dois gravam texto que o programa não escreveu — o código do
usuário dentro de um prompt, o argumento de uma chamada — e esse texto pode
conter uma chave de API esquecida. O log fica em disco, então o segredo é
trocado por `••••••••` ANTES de gravar.

⚠️ É determinístico e conservador de propósito: só troca o que casa com uma
forma conhecida (nome de chave suspeito, prefixo de token famoso, bloco de
chave privada). Não tenta adivinhar "string que parece segredo" — palpite
trocaria texto legítimo e esconderia o que o usuário precisa ler.
"""

import re

MASCARA = '••••••••'

# `chave = "valor"` · `chave: valor` · `"chave": "valor"` — a CHAVE é quem decide.
# O nome pode ter algo antes e depois (`openai_api_key`, `AUTH_TOKEN_2`).
_NOMES = r'(?:token|senha|password|passwd|secret|api[_-]?key|apikey|authorization|bearer)'
_PAR = re.compile(
    r'(?P<chave>["\']?[\w.\-]*' + _NOMES + r'[\w.\-]*["\']?\s*[:=]\s*)'
    r'(?P<aspa>["\']?)(?P<valor>[^\s"\',;}\]]+)(?P=aspa)',
    re.IGNORECASE)

# `Authorization: Bearer abc123` — o valor é a segunda palavra.
_BEARER = re.compile(r'(?P<ini>\bBearer\s+)(?P<valor>[A-Za-z0-9._\-~+/]{8,}=*)', re.IGNORECASE)

# Prefixos de token conhecidos, seguidos de 16+ caracteres alfanuméricos.
_PREFIXOS = re.compile(r'\b(?:sk-|ghp_|xox[a-z]?-?|AKIA)[A-Za-z0-9_\-]{16,}')

# Bloco de chave privada, do BEGIN ao END.
_PRIVADA = re.compile(
    r'-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----',
    re.DOTALL)


def mascarar_segredos(texto):
    """Devolve `(texto_mascarado, quantidade)`.

    `quantidade` é quantos trechos foram trocados — o log mostra que algo foi
    escondido sem mostrar o quê.
    """
    if not texto:
        return texto or '', 0
    total = 0

    def trocar_par(m):
        nonlocal total
        valor = m.group('valor')
        # `Authorization: Bearer xxx`: o valor útil é a palavra seguinte, que
        # `_BEARER` já tratou; aqui a palavra "Bearer" sozinha não é segredo.
        if valor == MASCARA or valor.lower() in ('bearer', 'basic'):
            return m.group(0)
        total += 1
        aspa = m.group('aspa')
        return f"{m.group('chave')}{aspa}{MASCARA}{aspa}"

    def trocar_bearer(m):
        nonlocal total
        total += 1
        return m.group('ini') + MASCARA

    def trocar_inteiro(m):
        nonlocal total
        total += 1
        return MASCARA

    texto = _PRIVADA.sub(trocar_inteiro, texto)
    texto = _BEARER.sub(trocar_bearer, texto)
    texto = _PAR.sub(trocar_par, texto)
    texto = _PREFIXOS.sub(trocar_inteiro, texto)
    return texto, total
