"""O log do servidor MCP: cada pedido que o assistente externo faz e a resposta (D21, D64, D130).

O servidor (`server/mapa_do_codigo/servidor.py`) é um processo separado do app, lançado
pelo assistente externo; por isso grava direto em arquivo, e a aba MCP do app lê o
mesmo arquivo. Um arquivo por dia, em `Program/Internal/logs/mcp/AAAA-MM-DD.jsonl`
(um log global, com a coluna Projeto). Pedido e resposta saem cortados em 8 KB, mas os
tokens são contados ANTES do corte. Não há máscara de segredos (D12): o app fica só no
computador de quem tem o código-fonte, e essa pessoa já tem as senhas. O log fica em
disco, em `Program/Internal/logs/mcp/`; se um dia o app for compartilhado, ele deixa de ser seguro.

⚠️ Um log nunca derruba o servidor: nada aqui levanta exceção para fora de
`gravar_pedido`.
"""

import json
import os
from datetime import datetime, timedelta

from modulos.catalogo_mcp import CATALOGO_MCP, GRUPOS_DAS_FERRAMENTAS_MCP
from modulos.tokens import contar_tokens
from modulos.catalogo_mcp_tela import grupo_da_sintese_para_tela, partes_para_tela, rotulo_do_grupo

PASTA_DO_LOG_MCP = os.path.abspath(os.path.join(
    os.path.dirname(__file__), '..', '..', '..', 'Internal', 'logs', 'mcp'))
CORTE_RESPOSTA = 8192        # bytes
CORTE_PEDIDO = 4096
LIMIAR_CONECTADO_S = 300     # 5 minutos
PADROES_DO_LOG_MCP = {'mcp_log_guardar': True, 'mcp_log_dias': 7}

# Os grupos das 18 ferramentas, na ordem de uso. Derivam do catálogo (`grupo` de cada entrada):
# a ordem e os nomes mudam num lugar só (D43).
GRUPOS_MCP = [(nome, [f['name'] for f in CATALOGO_MCP if f['grupo'] == nome])
              for nome, _pergunta, _aviso in GRUPOS_DAS_FERRAMENTAS_MCP]

# A parte (seção) que a ferramenta lê: a segunda caixa do filtro só aparece para estas. São as
# 7 ferramentas com partes (D45); as outras 11 respondem de uma vez.
FUNCOES_MCP = {
    'indice_navegacao': [('lista', 'Lista das partes'), ('pasta', 'Uma pasta')],
    'grafo_imports': [('lista', 'Lista das partes'), ('pasta', 'Uma pasta')],
    'resumo_pastas': [('papel', 'Papel'), ('arquivos', 'Arquivos'), ('simbolos', 'Símbolos'),
                      ('internas', 'Internas'), ('externas', 'Externas'), ('tudo', 'Tudo')],
    'doc_tecnica': [('sintese', 'Síntese'), ('atribuicoes', 'Atribuições'), ('metadados', 'Metadados'),
                    ('termos', 'Termos'), ('simbolos', 'Símbolos'), ('conexoes', 'Conexões'), ('tudo', 'Tudo')],
    'pipeline': [('visao', 'Visão geral'), ('area', 'Área'), ('bloco', 'Bloco'),
                 ('cadeia', 'Cadeia'), ('filtro', 'Por arquivo')],
    'io': [('le', 'Lê'), ('grava', 'Grava')],
    'arquivos_grandes': [('margem', 'Margem usada'), ('maiores', 'Os maiores')],
}

_SECOES_RESUMO = ('papel', 'arquivos', 'simbolos', 'internas', 'externas', 'tudo')
_SECOES_DOC = ('sintese', 'atribuicoes', 'metadados', 'termos', 'simbolos', 'conexoes', 'tudo')


def _inteiro(valor, padrao):
    try:
        return int(valor)
    except (TypeError, ValueError):
        return padrao


def _sem_acento(texto):
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFD', str(texto or ''))
                   if not unicodedata.combining(c)).lower()


def config(api):
    """`{guardar, dias}` lido de `settings.json`; `dias == 0` quer dizer «não manter»."""
    try:
        s = api.load_settings()['settings']
    except Exception:
        s = {}
    dias = min(365, max(0, _inteiro(s.get('mcp_log_dias'), PADROES_DO_LOG_MCP['mcp_log_dias'])))
    guardar = s.get('mcp_log_guardar', PADROES_DO_LOG_MCP['mcp_log_guardar'])
    return {'guardar': bool(guardar) and dias > 0, 'dias': dias}


def resumir(metodo, ferramenta, args):
    """Até 90 caracteres: o que o pedido faz, em palavras."""
    if metodo == 'initialize':
        return 'abre a conexão'
    if metodo == 'tools/list':
        return 'lista as ferramentas'
    partes = []
    for nome, valor in (args or {}).items():
        if isinstance(valor, bool):
            texto = 'verdadeiro' if valor else 'falso'
        elif isinstance(valor, dict):
            texto = ' · '.join('%s · %s' % (k, v) for k, v in valor.items()) if nome == 'ler' \
                else json.dumps(valor, ensure_ascii=False)
        elif isinstance(valor, list):
            itens = [str(x) for x in valor[:3]]
            texto = ', '.join(itens) + ('…' if len(valor) > 3 else '')
        elif isinstance(valor, str):
            texto = '"%s"' % valor
        else:
            texto = str(valor)
        partes.append('%s: %s' % (nome, texto) if nome != 'ler' else texto)
    texto = ' · '.join(partes)
    return texto if len(texto) <= 90 else texto[:89] + '…'


def _primeira_secao(args, validas):
    ler = (args or {}).get('ler')
    if not isinstance(ler, dict) or not ler:
        return ''
    valor = str(next(iter(ler.values())) or '')
    primeira = valor.split(',')[0].strip()
    return primeira if primeira in validas else ''


def funcao_de(ferramenta, args):
    """A chave de «Função» (a seção que a ferramenta lê), ou `''`."""
    args = args or {}
    if ferramenta == 'indice_navegacao':
        return 'pasta' if args.get('parte') else 'lista'
    if ferramenta == 'resumo_pastas':
        return _primeira_secao(args, _SECOES_RESUMO)
    if ferramenta == 'doc_tecnica':
        return _primeira_secao(args, _SECOES_DOC)
    if ferramenta == 'pipeline':
        parte = str(args.get('parte') or '')
        if args.get('filtro'):
            return 'filtro'
        return {'A': 'area', 'B': 'bloco', 'C': 'cadeia'}.get(parte[:1], 'visao' if not parte else '')
    if ferramenta in ('io', 'arquivos_grandes'):
        parte = str(args.get('parte') or '')
        return parte if parte in ('le', 'grava', 'margem', 'maiores') else ''
    if ferramenta == 'grafo_imports':
        return 'pasta' if args.get('parte') else 'lista'
    return ''


def _cortar(texto, limite):
    """`(texto, cortado?, bytes originais)`: corta em `limite` bytes sem quebrar um caractere."""
    bruto = texto.encode('utf-8')
    if len(bruto) <= limite:
        return texto, False, len(bruto)
    return bruto[:limite].decode('utf-8', errors='ignore'), True, len(bruto)


def _arquivos_do_log():
    try:
        return sorted(n for n in os.listdir(PASTA_DO_LOG_MCP) if n.endswith('.jsonl'))
    except OSError:
        return []


def _apagar_velhos(dias):
    limite = (datetime.now() - timedelta(days=dias)).strftime('%Y-%m-%d')
    for nome in _arquivos_do_log():
        if nome[:-6] < limite:
            try:
                os.remove(os.path.join(PASTA_DO_LOG_MCP, nome))
            except OSError:
                pass


def gravar_pedido(api, projeto, metodo, ferramenta, args, enviado, recebido, ms, estado):
    """Acrescenta uma linha ao log do dia. Nunca levanta exceção."""
    try:
        cfg = config(api)
        if not cfg['guardar']:
            return
        enviado, recebido = enviado or '', recebido or ''
        resumo = resumir(metodo, ferramenta, args)
        # Os tokens são contados ANTES do corte de 8 KB: a IA recebeu o texto inteiro.
        # `tokens_pedido` é o que a IA mandou; `tokens_resposta`, o que o MCP mandou para ela.
        tokens_pedido, tokens_resposta = contar_tokens(enviado), contar_tokens(recebido)
        enviado, _, _ = _cortar(enviado, CORTE_PEDIDO)
        recebido, cortou, original = _cortar(recebido, CORTE_RESPOSTA)
        ficou = len(recebido.encode('utf-8'))
        agora = datetime.now()
        linha = {
            'hora': agora.strftime('%H:%M:%S'), 'dia': agora.strftime('%Y-%m-%d'),
            'projeto': projeto, 'metodo': metodo, 'ferramenta': ferramenta,
            'funcao': funcao_de(ferramenta, args), 'resumo': resumo,
            'ms': ms, 'estado': estado, 'enviado': enviado, 'recebido': recebido,
            'cortado': 'resposta cortada · %.1f KB de %.1f KB' % (ficou / 1024, original / 1024) if cortou else '',
            'tokens_pedido': tokens_pedido, 'tokens_resposta': tokens_resposta,
        }
        os.makedirs(PASTA_DO_LOG_MCP, exist_ok=True)
        with open(os.path.join(PASTA_DO_LOG_MCP, linha['dia'] + '.jsonl'), 'a', encoding='utf-8') as f:
            f.write(json.dumps(linha, ensure_ascii=False) + '\n')
        _apagar_velhos(cfg['dias'])
    except Exception:
        pass


def _ler_linhas(so_hoje=False):
    """Todas as linhas do log, da mais nova para a mais velha."""
    hoje = datetime.now().strftime('%Y-%m-%d')
    saida = []
    for nome in reversed(_arquivos_do_log()):
        if so_hoje and nome[:-6] != hoje:
            continue
        try:
            with open(os.path.join(PASTA_DO_LOG_MCP, nome), 'r', encoding='utf-8') as f:
                linhas = f.read().splitlines()
        except OSError:
            continue
        for texto in reversed(linhas):
            try:
                item = json.loads(texto)
            except ValueError:
                continue
            if isinstance(item, dict):
                saida.append(item)
    return saida


def _grupo_da(ferramenta):
    for nome, ferramentas in GRUPOS_MCP:
        if ferramenta in ferramentas:
            return nome
    return ''


class McpLogMixin:

    def get_mcp_grupos(self):
        # `[nome, ferramentas, rótulo]`: o nome é o identificador do filtro; o rótulo, o texto da tela.
        return {'success': True, 'grupos': [[n, list(f), rotulo_do_grupo(n)] for n, f in GRUPOS_MCP],
                'funcoes': partes_para_tela(FUNCOES_MCP)}

    def get_mcp_sintese(self):
        """Os textos que o servidor diz — gerados pela MESMA função que o servidor usa, com as 18 ligadas."""
        from modulos import mcp_sintese
        dados = mcp_sintese.para_tela([dict(f) for f in CATALOGO_MCP], mcp_sintese.PROTOCOLO_MCP)
        # `sintese` e `lista` são o texto literal que o servidor manda, e ficam como são;
        # os grupos são rótulo de tela.
        dados['grupos'] = [grupo_da_sintese_para_tela(g) for g in dados.get('grupos', [])]
        return {'success': True, **dados}

    def get_mcp_log(self, filtros=None):
        f = filtros or {}
        termos = [t.strip() for t in _sem_acento(f.get('busca')).split(',') if t.strip()]
        limite = _inteiro(f.get('limite'), 300)
        todas = _ler_linhas(so_hoje=f.get('dia') == 'hoje')
        projetos = sorted({l.get('projeto', '') for l in _ler_linhas() if l.get('projeto')})
        saida = []
        for l in todas:
            if f.get('grupo') and _grupo_da(l.get('ferramenta')) != f['grupo']:
                continue
            if f.get('ferramenta') and l.get('ferramenta') != f['ferramenta']:
                continue
            if f.get('funcao') and l.get('funcao') != f['funcao']:
                continue
            if f.get('projeto') and l.get('projeto') != f['projeto']:
                continue
            if f.get('so_erros') and l.get('estado') != 'erro':
                continue
            if f.get('so_vazios') and l.get('estado') != 'vazio':
                continue
            if termos:
                texto = _sem_acento(' '.join(str(l.get(k, '')) for k in
                                             ('ferramenta', 'resumo', 'enviado', 'recebido')))
                if not any(t in texto for t in termos):
                    continue
            saida.append(l)
            if len(saida) >= limite:
                break
        return {'success': True, 'linhas': saida, 'projetos': projetos, 'config': config(self)}

    def limpar_mcp_log(self):
        apagados = 0
        for nome in _arquivos_do_log():
            try:
                os.remove(os.path.join(PASTA_DO_LOG_MCP, nome))
                apagados += 1
            except OSError:
                pass
        return {'success': True, 'apagados': apagados}

    def get_mcp_resumo(self):
        hoje = _ler_linhas(so_hoje=True)
        todas = hoje or _ler_linhas()
        chamadas = [l for l in hoje if l.get('metodo') == 'tools/call']
        contagem = {}
        for l in chamadas:
            contagem[l.get('ferramenta')] = contagem.get(l.get('ferramenta'), 0) + 1
        conectado = False
        if todas:
            try:
                quando = datetime.strptime('%s %s' % (todas[0]['dia'], todas[0]['hora']), '%Y-%m-%d %H:%M:%S')
                conectado = (datetime.now() - quando).total_seconds() < LIMIAR_CONECTADO_S
            except (KeyError, ValueError):
                pass
        ms = [_inteiro(l.get('ms'), 0) for l in chamadas]
        return {'success': True, 'pedidos_hoje': len(hoje),
                'erros_hoje': sum(1 for l in hoje if l.get('estado') == 'erro'),
                'tempo_medio_ms': round(sum(ms) / len(ms)) if ms else 0,
                'tokens_enviados_hoje': sum(_inteiro(l.get('tokens_resposta'), 0) for l in hoje),
                'mais_usada': max(contagem, key=contagem.get) if contagem else '—',
                'projeto_atual': (todas[0].get('projeto') or '—') if todas else '—',
                'conectado': conectado, 'config': config(self)}

    def salvar_config_mcp_log(self, cfg):
        cfg = cfg or {}
        dias = _inteiro(cfg.get('dias'), 7)
        self.save_settings_parcial({
            'mcp_log_guardar': bool(cfg.get('guardar', True)),
            'mcp_log_dias': dias if dias in (7, 30, 0) else 7,
        })
        return {'success': True, 'config': config(self)}
