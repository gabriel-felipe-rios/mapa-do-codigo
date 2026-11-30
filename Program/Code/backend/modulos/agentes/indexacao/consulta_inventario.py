"""Hierarquia de classes, Achados no código, Eventos e os Fluxos
«Outro» (campo, parâmetro, retorno) — D80, D88, D91, D99, D104, D111, D122.

Só lê o que o Índice do código gravou. Só entra o que está escrito direto (D92).
"""

import re

_RETORNO = re.compile(r'\b(?:return|yield)\b\s*([^;]*)')

from .consulta_base import consulta_guardada
from ...idioma import texto as texto_da_tela


class ConsultaInventarioMixin:

    @consulta_guardada('hierarquia')
    def get_hierarquia_classes(self, project_name):
        falta = self._cq_sem_extra(project_name)
        if falta:
            return falta
        extra = self._cq_extra(project_name)
        classes = []
        for fpath, bloco in extra.items():
            rel = self._cq_rel(project_name, fpath)
            for k in bloco.get('classes') or []:
                classes.append({'nome': k['nome'], 'arquivo': rel, 'linha': k['linha'],
                                'herda': list(k.get('pais') or [])})
        existentes = {c['nome'] for c in classes}

        def pais_do_projeto(c):
            achados = []
            for p in c['herda']:
                nome = p if p in existentes else p.rsplit('.', 1)[-1]
                if nome in existentes and nome != c['nome']:
                    achados.append(nome)
            return achados

        filhos = {}
        raizes = []
        for c in classes:
            ps = pais_do_projeto(c)
            if not ps:
                raizes.append(c)
            for p in ps:
                filhos.setdefault(p, []).append(c)

        saida = []

        def descer(c, nivel, caminho):
            externa = nivel == 0 and bool(c['herda'])
            saida.append({'nivel': nivel, 'nome': c['nome'], 'arquivo': c['arquivo'],
                          'linha': c['linha'], 'herda': c['herda'], 'externa': externa})
            if c['nome'] in caminho:
                return          # ciclo: cortado no segundo encontro
            for f in sorted(filhos.get(c['nome'], ()), key=lambda x: (x['nome'], x['arquivo'])):
                descer(f, nivel + 1, caminho | {c['nome']})

        for c in sorted(raizes, key=lambda x: (x['nome'], x['arquivo'])):
            descer(c, 0, frozenset())
        return {'success': True, 'classes': saida}

    # ── Análise › Achados no código (D8, D10) ─────────────────────────────
    # Duas camadas: a guardada em disco junta o que o Índice do código gravou
    # (`bloco['achados']`) por (regra, valor); a de fora aplica as regras de HOJE
    # (nome, campos, máscara, alerta, ligada) — mudar um rótulo em Configurações
    # vale na hora, sem a consulta guardada ficar velha. O que a regra ACHA só
    # muda na próxima passada do Índice do código.

    @consulta_guardada('achados')
    def _get_achados_brutos(self, project_name):
        falta = self._cq_sem_extra(project_name)
        if falta:
            return falta
        grupos = {}
        for fpath, bloco in self._cq_extra(project_name).items():
            rel = self._cq_rel(project_name, fpath)
            for a in bloco.get('achados') or []:
                partes = list(a.get('partes') or [])
                chave = (a.get('regra') or '', a.get('valor') or '', tuple(partes))
                grupos.setdefault(chave, []).append(
                    {'arquivo': rel, 'linha': a['linha'], 'trecho': a.get('trecho') or ''})
        itens = [{'regra': r, 'valor': v, 'partes': list(p),
                  'ocorrencias': sorted(ocs, key=lambda o: (o['arquivo'], o['linha']))}
                 for (r, v, p), ocs in sorted(grupos.items())]
        return {'success': True, 'itens': itens}

    def get_achados(self, project_name):
        r = self._get_achados_brutos(project_name)
        if not r or not r.get('success'):
            return r
        from .indice_codigo_achados import regras_para_a_tela
        regras = regras_para_a_tela()
        por_id = {x['id']: x for x in regras}
        itens = []
        for bruto in r.get('itens') or []:
            regra = por_id.get(bruto['regra'])
            if regra is None:
                continue          # regra desligada ou apagada depois da passada
            itens.append(_achado_para_a_tela(regra, bruto))
        return {'success': True, 'itens': itens,
                'regras': [{'id': x['id'], 'nome': x['nome']} for x in regras]}

    @consulta_guardada('eventos')
    def get_eventos(self, project_name):
        falta = self._cq_sem_extra(project_name)
        if falta:
            return falta
        extra = self._cq_extra(project_name)
        definidas = {}
        for s in self._cq_simbolos(project_name):
            if s.get('type') in ('function', 'method'):
                definidas.setdefault(s['name'], []).append(s)
        itens = []
        for fpath, bloco in extra.items():
            rel = self._cq_rel(project_name, fpath)
            for ev in bloco.get('eventos') or []:
                nome_fn = ev.get('funcao') or ''
                achadas = definidas.get(nome_fn.rsplit('.', 1)[-1], [])
                s = next((x for x in achadas if self._cq_chave(x['file']) == self._cq_chave(fpath)),
                         achadas[0] if achadas else None)
                itens.append({'nome': ev['nome'], 'evento': ev.get('evento', ''), 'arquivo': rel,
                              'linha': ev['linha'], 'funcao': nome_fn,
                              'funcao_arquivo': self._cq_rel(project_name, s['file']) if s else '',
                              'funcao_linha': s['line'] if s else 0, 'trecho': ev.get('trecho') or ''})
        itens.sort(key=lambda i: (i['arquivo'], i['linha']))
        return {'success': True, 'itens': itens}

    # ── Fluxos › Outro ────────────────────────────────────────────────────

    @consulta_guardada('outro')
    def get_fluxo_outro(self, project_name, tipo):
        """`tipo` ∈ campo | parametro | retorno."""
        if tipo not in ('campo', 'parametro', 'retorno'):
            return {'success': False, 'error': texto_da_tela('backend.consulta_estado.tipo_desconhecido', tipo=tipo)}
        falta = self._cq_sem_extra(project_name)
        if falta:
            return falta
        extra = self._cq_extra(project_name)
        if tipo == 'campo':
            itens = self._cfo_campos(project_name, extra)
        else:
            itens = self._cfo_funcoes(project_name, extra, tipo)
        itens.sort(key=lambda i: (i['nome'].lower(), i['arquivo']))
        return {'success': True, 'itens': itens}

    def _cfo_campos(self, project_name, extra):
        grupos = {}
        for fpath, bloco in extra.items():
            rel = self._cq_rel(project_name, fpath)
            for c in bloco.get('campos') or []:
                chave = '%s.%s' % (c['objeto'], c['campo'])
                grupos.setdefault(chave, []).append(
                    {'fn': c.get('em_funcao') or texto_da_tela('backend.consulta_estado.nivel_do_arquivo'), 'arquivo': rel, 'l': c['linha'],
                     'trecho': c.get('trecho') or '', 'tag': 'escreve' if c['acao'] == 'escreve' else 'lê'})
        return [{'nome': nome, 'arquivo': sorted(ls, key=lambda x: (x['arquivo'], x['l']))[0]['arquivo'],
                 'linhas': sorted(ls, key=lambda x: (x['arquivo'], x['l']))}
                for nome, ls in grupos.items()]

    def _cfo_funcoes(self, project_name, extra, tipo):
        chamadas = {}      # nome final → [(arquivo, chamada)]
        for fpath, bloco in extra.items():
            rel = self._cq_rel(project_name, fpath)
            for c in bloco.get('chamadas') or []:
                chamadas.setdefault(c['chamada'].rsplit('.', 1)[-1], []).append((rel, c))
        itens = []
        for s in self._cq_simbolos(project_name):
            if s.get('type') not in ('function', 'method'):
                continue
            nome, fpath = s['name'], s['file']
            rel = self._cq_rel(project_name, fpath)
            bloco = extra.get(fpath) or {}
            linhas = []
            if tipo == 'parametro':
                for rel_c, c in chamadas.get(nome, ()):
                    args = ', '.join(c.get('argumentos') or [])
                    linhas.append({'fn': c.get('em_funcao') or texto_da_tela('backend.consulta_estado.nivel_do_arquivo'), 'arquivo': rel_c,
                                   'l': c['linha'], 'trecho': c.get('trecho') or '',
                                   'tag': (texto_da_tela('backend.consulta_estado.recebe', args=args) if args
                                           else texto_da_tela('backend.consulta_estado.sem_argumentos'))})
            else:
                escopo = next((e for e in bloco.get('escopos') or []
                               if e['nome'] == nome and e['inicio'] <= s['line'] <= e['fim']), None)
                for r in bloco.get('retornos') or []:
                    if escopo and self._cq_escopo(bloco, r['linha']) is escopo:
                        achou = _RETORNO.search(r.get('trecho') or '')
                        expr = achou.group(1).strip().rstrip('}').strip() if achou else ''
                        linhas.append({'fn': nome, 'arquivo': rel, 'l': r['linha'],
                                       'trecho': r.get('trecho') or '',
                                       'tag': (texto_da_tela('backend.consulta_estado.devolve', expr=expr) if expr
                                               else texto_da_tela('backend.consulta_estado.nao_devolve_valor'))})
                if not linhas:
                    continue
                for rel_c, c in chamadas.get(nome, ()):
                    linhas.append({'fn': c.get('em_funcao') or texto_da_tela('backend.consulta_estado.nivel_do_arquivo'), 'arquivo': rel_c,
                                   'l': c['linha'], 'trecho': c.get('trecho') or '',
                                   'tag': (texto_da_tela('backend.consulta_estado.guarda_em', destino=c['guarda_em'])
                                           if c.get('guarda_em')
                                           else texto_da_tela('backend.consulta_estado.usa_o_resultado_na_hora'))})
            if linhas:
                itens.append({'nome': nome + '()', 'arquivo': rel, 'linha': s['line'], 'linhas': linhas})
        return itens


# ── como um achado aparece na tela ────────────────────────────────────────

def _mascarar(texto):
    """`sk_live_4eC39…7dc` → `sk_li••••7dc`: começo de 5, fim de 3."""
    texto = str(texto or '')
    if len(texto) <= 8:
        return '•' * len(texto)
    return texto[:5] + '••••' + texto[-3:]


def _alerta(regra, partes):
    if not regra.get('alerta'):
        return ''
    q = regra.get('alerta_quando') or {}
    tipo = q.get('tipo') or 'sempre'
    try:
        valor = partes[int(q.get('campo') or 1) - 1] or ''
    except (ValueError, IndexError):
        valor = ''
    alvo = str(q.get('valor') or '')
    bate = (tipo == 'sempre'
            or (tipo == 'igual' and valor.lower() == alvo.lower())
            or (tipo == 'contem' and alvo.lower() in valor.lower())
            or (tipo == 'vazio' and not valor.strip()))
    return (regra.get('alerta_texto') or 'alerta') if bate else ''


def _achado_para_a_tela(regra, bruto):
    partes = bruto.get('partes') or []
    mascara = bool(regra.get('mascara'))

    def parte(n):
        try:
            v = partes[int(n) - 1]
        except (ValueError, IndexError, TypeError):
            v = ''
        return _mascarar(v) if (mascara and v) else (v or '')

    campos = [[str(c[0]), parte(c[1])] for c in (regra.get('campos') or [])
              if isinstance(c, (list, tuple)) and len(c) >= 2]
    if regra.get('como') == 'chamada' and campos and campos[0][1]:
        nome = campos[0][1]
    else:
        nome = _mascarar(bruto.get('valor')) if mascara else (bruto.get('valor') or '')
    nome = ' '.join(str(nome).split()).rstrip(' );,') or '(vazio)'
    ocorrencias = bruto.get('ocorrencias') or []
    if mascara:
        segredos = [p for p in partes if p] + [bruto.get('valor') or '']
        ocorrencias = [dict(o, trecho=_esconder(o.get('trecho') or '', segredos)) for o in ocorrencias]
    return {'tipo': regra['id'], 'nome': nome, 'campos': campos,
            'alerta': _alerta(regra, partes), 'ocorrencias': ocorrencias}


def _esconder(trecho, segredos):
    for s in sorted({x for x in segredos if len(x) > 3}, key=len, reverse=True):
        trecho = trecho.replace(s, _mascarar(s))
    return trecho
