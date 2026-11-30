"""O Log do LM Studio: o que cada rotina com IA mandou ao modelo e o que voltou.

Até aqui nenhuma rotina gravava isso — o log do Chat/Fila era a atividade dos
subagentes e saiu com eles (Fase 01). Esta é a gravação nova, no molde do log
do MCP: **um arquivo por dia**, segredo mascarado antes de gravar, e arquivos
com mais de `lmlog_dias` dias (padrão 7) apagados ao gravar.

    Program/Internal/logs/lmstudio/<projeto>/AAAA-MM-DD.jsonl

Uma linha por chamada: `{hora, dia, rotina, alvo, tokens_in, tokens_out,
segundos, estado, enviado, recebido}`. `estado` é `ok`, `erro` ou `refeito`
(a chamada fez parte de um arquivo dividido em partes pela costura — o `alvo`
termina com «· parte N de M»).

⚠️ COMO A CHAMADA SABE DE QUEM É. `chat_json` (llm_estruturado.py) não conhece
rotina nem projeto, e dar-lhe esses parâmetros mudaria a assinatura de todo
mundo. Quem chama envolve a chamada em `with lm_log.contexto(projeto, rotina,
alvo):` — três valores guardados num `threading.local()`. `chat_json` só grava
se achar o contexto: chamada fora de rotina (um teste, por exemplo) não deixa
rastro.

⚠️ NUNCA DERRUBA A CHAMADA. Tudo aqui dentro de `gravar_chamada` está num
`try/except`: log que falha não pode ser a razão de a documentação não sair.

O que a rotina envia ao modelo NÃO muda (P16): esta camada só lê.
"""

import json
import os
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timedelta

from ..mascara import mascarar_segredos
from .trava_ia import TRAVA_IA

# Program/Internal/logs/lmstudio — fora de qualquer repositório (Fase 08 põe
# `Program/Internal/logs/` no .gitignore).
LOG_DIR = os.path.abspath(os.path.join(
    os.path.dirname(__file__), '..', '..', '..', '..', 'Internal', 'logs', 'lmstudio'))

DIAS_PADRAO = 7
CORTE_CARACTERES = 20000
MAX_LINHAS_TELA = 500

# As rotinas que usam o modelo, na ordem em que a tela as mostra.
ROTINAS_COM_IA = ('doc-tecnica', 'resumo-pastas', 'glossario', 'pipeline')
NOMES_DAS_ROTINAS = {
    'doc-tecnica': 'Documentação Técnica',
    'resumo-pastas': 'Resumo de Pastas',
    'glossario': 'Glossário',
    'pipeline': 'Pipeline',
}

_local = threading.local()
_trava_arquivo = threading.Lock()


# ── O contexto da chamada ───────────────────────────────────────────────────

@contextmanager
def contexto(project_name, rotina, alvo, dias=None, parte=None):
    """Diz de quem é a chamada que acontece lá dentro.

    `rotina` é o NOME mostrado (`Documentação Técnica`): é o que fica gravado e
    o que a tela agrupa e filtra. `parte=(n, m)` marca a chamada como de um arquivo
    dividido pela costura: o `alvo` ganha «· parte N de M» e o estado vira
    `refeito`.
    """
    anterior = getattr(_local, 'ctx', None)
    _local.ctx = {'projeto': project_name, 'rotina': rotina, 'alvo': alvo,
                  'dias': dias, 'parte': parte}
    try:
        yield
    finally:
        _local.ctx = anterior


def marcar_parte(n=None, m=None, costura=False):
    """Marca, no contexto aberto, que as próximas chamadas são de um arquivo
    dividido pela costura: parte N de M, ou a chamada que costura (`costura=True`).
    Sem argumento, desmarca. Sem contexto aberto, não faz nada."""
    ctx = _contexto_atual()
    if ctx is not None:
        ctx['parte'] = 'costura' if costura else ((n, m) if n else None)


def _contexto_atual():
    return getattr(_local, 'ctx', None)


# ── Gravação ────────────────────────────────────────────────────────────────

def _cortar(texto):
    texto = texto if isinstance(texto, str) else json.dumps(texto, ensure_ascii=False, default=str)
    texto, _ = mascarar_segredos(texto)
    if len(texto) > CORTE_CARACTERES:
        texto = texto[:CORTE_CARACTERES] + '\n… cortado'
    return texto


def _pasta_do_projeto(project_name):
    nome = ''.join(c if (c.isalnum() or c in ' ._-') else '_' for c in str(project_name)).strip() or '_'
    return os.path.join(LOG_DIR, nome)


def _apagar_velhos(pasta, dias):
    limite = (datetime.now() - timedelta(days=dias)).strftime('%Y-%m-%d')
    for nome in os.listdir(pasta):
        if nome.endswith('.jsonl') and nome[:-6] < limite:
            try:
                os.remove(os.path.join(pasta, nome))
            except OSError:
                pass


def gravar_chamada(enviado, recebido, tokens_in, tokens_out, segundos, estado):
    """Acrescenta uma linha ao log do dia. Sem contexto na thread, não grava."""
    try:
        ctx = _contexto_atual()
        if not ctx:
            return
        alvo = ctx['alvo']
        if ctx.get('parte'):
            if ctx['parte'] == 'costura':
                alvo = f'{alvo} · costura'
            else:
                n, m = ctx['parte']
                alvo = f'{alvo} · parte {n} de {m}'
            if estado == 'ok':
                estado = 'refeito'
        agora = datetime.now()
        linha = {
            'hora': agora.strftime('%H:%M:%S'), 'dia': agora.strftime('%Y-%m-%d'),
            'rotina': ctx['rotina'], 'alvo': alvo,
            'tokens_in': tokens_in, 'tokens_out': tokens_out,
            'segundos': round(float(segundos or 0), 1), 'estado': estado,
            'enviado': _cortar(enviado), 'recebido': _cortar(recebido),
        }
        pasta = _pasta_do_projeto(ctx['projeto'])
        dias = ctx.get('dias') or DIAS_PADRAO
        with _trava_arquivo:
            os.makedirs(pasta, exist_ok=True)
            with open(os.path.join(pasta, linha['dia'] + '.jsonl'), 'a', encoding='utf-8') as f:
                f.write(json.dumps(linha, ensure_ascii=False) + '\n')
            _apagar_velhos(pasta, int(dias))
    except Exception:
        pass


def gravar_de_resposta(mensagens, resp, inicio, erro=None):
    """O que `chat_json` chama: monta `enviado`/`recebido` e grava.

    `mensagens` é a lista `[{role, content}]` enviada; `resp` é a resposta do
    SDK (ou None, se deu erro); `erro` é a exceção, se houve.
    """
    try:
        if not _contexto_atual():
            return
        enviado = '\n\n'.join(
            '[%s]\n%s' % (m.get('role', '?'), m.get('content', '')) for m in (mensagens or []))
        segundos = time.monotonic() - inicio
        if erro is not None:
            gravar_chamada(enviado, f'{type(erro).__name__}: {erro}', None, None, segundos, 'erro')
            return
        usage = getattr(resp, 'usage', None)
        try:
            recebido = resp.choices[0].message.content or ''
        except Exception:
            recebido = ''
        gravar_chamada(enviado, recebido,
                       getattr(usage, 'prompt_tokens', None),
                       getattr(usage, 'completion_tokens', None), segundos, 'ok')
    except Exception:
        pass


# ── Leitura ─────────────────────────────────────────────────────────────────

def _ler_linhas(project_name):
    pasta = _pasta_do_projeto(project_name)
    if not os.path.isdir(pasta):
        return []
    linhas = []
    for nome in sorted((n for n in os.listdir(pasta) if n.endswith('.jsonl')), reverse=True):
        try:
            with open(os.path.join(pasta, nome), 'r', encoding='utf-8') as f:
                for texto in f:
                    texto = texto.strip()
                    if texto:
                        try:
                            linhas.append(json.loads(texto))
                        except ValueError:
                            continue
        except OSError:
            continue
        if len(linhas) > MAX_LINHAS_TELA * 4:
            break
    linhas.sort(key=lambda l: (l.get('dia', ''), l.get('hora', '')), reverse=True)
    return linhas


class LmLogMixin:
    """O que a tela Automação › Log do LM Studio chama."""

    def _lm_log_dias(self):
        try:
            return int(self.load_settings()['settings'].get('lmlog_dias', DIAS_PADRAO))
        except Exception:
            return DIAS_PADRAO

    def _lm_log_contexto(self, project_name, rotina, alvo, parte=None):
        """O `with` que os cinco pontos de chamada usam, já com os dias de Configurações."""
        return contexto(project_name, rotina, alvo, dias=self._lm_log_dias(), parte=parte)

    def get_lm_log(self, project_name, rotina='todas', estado='todos', busca=''):
        """As chamadas de hoje e dos dias guardados, as mais novas primeiro."""
        try:
            todas = _ler_linhas(project_name)
            hoje = datetime.now().strftime('%Y-%m-%d')
            resumo = {
                'chamadas': sum(1 for l in todas if l.get('dia') == hoje),
                'erros': sum(1 for l in todas if l.get('dia') == hoje and l.get('estado') == 'erro'),
                'tokens': sum((l.get('tokens_in') or 0) + (l.get('tokens_out') or 0)
                              for l in todas if l.get('dia') == hoje),
            }
            seg = [l.get('segundos') or 0 for l in todas if l.get('dia') == hoje]
            resumo['segundos_medio'] = round(sum(seg) / len(seg), 1) if seg else 0
            termo = (busca or '').strip().lower()
            saida = []
            for l in todas:
                if rotina not in (None, '', 'todas') and l.get('rotina') != rotina:
                    continue
                if estado == 'ok' and l.get('estado') != 'ok':
                    continue
                if estado == 'erro' and l.get('estado') != 'erro':
                    continue
                if estado == 'refeito' and l.get('estado') != 'refeito':
                    continue
                if termo and termo not in (str(l.get('alvo', '')) + ' ' + str(l.get('rotina', ''))).lower():
                    continue
                saida.append(l)
                if len(saida) >= MAX_LINHAS_TELA:
                    break
            return {'success': True, 'linhas': saida, 'resumo': resumo,
                    'rotinas': [NOMES_DAS_ROTINAS[i] for i in ROTINAS_COM_IA],
                    'dias_guardados': self._lm_log_dias()}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def limpar_lm_log(self, project_name):
        """Apaga todo o histórico do projeto."""
        try:
            pasta = _pasta_do_projeto(project_name)
            apagados = 0
            if os.path.isdir(pasta):
                with _trava_arquivo:
                    for nome in os.listdir(pasta):
                        if nome.endswith('.jsonl'):
                            os.remove(os.path.join(pasta, nome))
                            apagados += 1
                    try:
                        os.rmdir(pasta)
                    except OSError:
                        pass
            return {'success': True, 'apagados': apagados}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def get_lm_vez(self, project_name):
        """Quem tem a janela do modelo agora e quem espera a vez (Revezamento)."""
        try:
            dono = TRAVA_IA.estado()
            na_vez = None
            if dono:
                na_vez = {'rotina': dono.get('motivo'), 'alvo': dono.get('projeto'),
                          'quem': dono.get('quem')}
            esperando = []
            try:
                r = self.get_processando(project_name)
                for item in (r.get('esperando') or []):
                    if item.get('id') in ROTINAS_COM_IA:
                        esperando.append({'rotina': item.get('agente') or item.get('id'),
                                          'itens': item.get('itens')})
            except Exception:
                pass
            return {'success': True, 'na_vez': na_vez, 'esperando': esperando}
        except Exception as e:
            return {'success': False, 'error': str(e)}
