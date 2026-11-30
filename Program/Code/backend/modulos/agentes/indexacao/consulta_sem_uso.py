"""Código sem uso: o que nenhum outro arquivo do projeto usa (D82, D85, D96, D97, D113).

Não é prova de que dá para apagar — a chamada pode vir de fora do projeto. Lê só o
que as rotinas gravaram (Índice do código, Identificadores, Grafo de imports);
nenhuma rotina a mais varre o código (P14).
"""

import os

from modulos.analise_grafo import _id_pela_raiz
from ...idioma import texto

# Nomes que a linguagem chama sozinha: ninguém os escreve numa chamada (D82).
NOMES_ESPECIAIS = {'__init__', '__enter__', '__exit__', '__str__', '__repr__', '__call__',
                   '__getattr__', '__len__', 'main', 'setUp', 'tearDown', 'constructor'}
MIN_DO_NOME = 3     # os Identificadores só acompanham nomes com 3+ letras

from .consulta_base import consulta_guardada


class ConsultaSemUsoMixin:

    @consulta_guardada('sem-uso')
    def get_codigo_sem_uso(self, project_name):
        falta = self._cq_sem_extra(project_name)
        if falta:
            return falta
        extra = self._cq_extra(project_name)
        ident = self._cq_ident(project_name)
        nomes_ident = ident.get('nomes') or {}
        internos = {self._cq_chave(k): v for k, v in (ident.get('internos') or {}).items()}
        de_fora = ident.get('variaveis') or {}
        simbolos = self._cq_simbolos(project_name)
        fora = {'eventos': 0, 'nomes_especiais': 0, 'sobrescritas': 0, 'arquivos_principais': 0,
                'alvo_de_disco': 0, 'nomes_curtos': 0, 'paginas_html': 0}

        funcoes_de_evento = {ev.get('funcao') for b in extra.values() for ev in b.get('eventos') or []}
        metodos_por_classe, pais_por_classe = self._csu_heranca(simbolos, extra)

        def usada_fora(nome, fpath):
            for o in nomes_ident.get(nome) or []:
                if o.get('tipo') == 'uso' and self._cq_chave(o.get('abs')) != self._cq_chave(fpath):
                    return True
            for o in de_fora.get(nome) or []:
                if self._cq_chave(o.get('abs')) != self._cq_chave(fpath):
                    return True
            return False

        def usos_proprios(nome, fpath, bloco, so_leitura):
            linhas = (internos.get(self._cq_chave(fpath)) or {}).get(nome) or []
            if so_leitura:
                escritas = {e['linha'] for e in bloco.get('escritas') or [] if e['nome'] == nome}
                linhas = [l for l in linhas if l not in escritas]
            return linhas

        sem_nenhum, so_proprio = [], []

        def classificar(nome, tipo, fpath, linha, bloco, so_leitura, fim=None):
            if len(nome) < MIN_DO_NOME:
                fora['nomes_curtos'] += 1
                return
            if nome in funcoes_de_evento and tipo != 'class':
                fora['eventos'] += 1
                return
            if nome in NOMES_ESPECIAIS:
                fora['nomes_especiais'] += 1
                return
            if tipo in ('method', 'function') and self._csu_sobrescreve(bloco, linha, nome, metodos_por_classe, pais_por_classe):
                fora['sobrescritas'] += 1
                return
            if usada_fora(nome, fpath):
                return
            proprios = usos_proprios(nome, fpath, bloco, so_leitura)
            item = {'nome': nome, 'tipo': tipo, 'arquivo': self._cq_rel(project_name, fpath),
                    'linha': linha, 'publica': not nome.startswith('_'),
                    'codigo': self._cq_linhas_do_corpo(fpath, linha, fim or linha)}
            if proprios:
                item['motivo'] = (texto('backend.consulta_sem_uso.so_o_proprio_1_vez')
                                  if len(proprios) == 1 else
                                  texto('backend.consulta_sem_uso.so_o_proprio_n_vezes', n=len(proprios)))
                so_proprio.append(item)
            else:
                item['motivo'] = texto('backend.consulta_sem_uso.nenhum_outro_arquivo')
                sem_nenhum.append(item)

        for s in simbolos:
            if s.get('type') not in ('function', 'method', 'class'):
                continue
            bloco = extra.get(s['file']) or {}
            e = next((x for x in bloco.get('escopos') or []
                      if x['nome'] == s['name'] and x['inicio'] <= s['line'] <= x['fim']), None)
            classificar(s['name'], s['type'], s['file'], s['line'], bloco, False,
                        e['fim'] if e else None)
        for fpath, bloco in extra.items():
            for d in bloco.get('definicoes') or []:
                if d.get('tipo') in ('constant', 'variable') and d.get('em_funcao') is None:
                    classificar(d['nome'], d['tipo'], fpath, d['linha'], bloco, True)

        sem_nenhum.sort(key=lambda i: (i['arquivo'], i['linha']))
        so_proprio.sort(key=lambda i: (i['arquivo'], i['linha']))
        inuteis = self._csu_arquivos_inuteis(project_name, extra, simbolos, fora)
        return {'success': True, 'sem_nenhum_uso': sem_nenhum, 'so_no_proprio_arquivo': so_proprio,
                'arquivos_que_nao_fazem_nada': inuteis, 'fora': fora}

    # ── herança: sobrescrever método do pai não é «sem uso» ───────────────

    def _csu_heranca(self, simbolos, extra):
        metodos = {}       # nome da classe → {nomes de método}
        for s in simbolos:
            if s.get('type') not in ('method', 'function'):
                continue          # Python marca o método como `function`: vale estar dentro de uma classe
            classe = self._cq_classe_de(extra.get(s['file']), s['line'])
            if classe:
                metodos.setdefault(classe['nome'], set()).add(s['name'])
        pais = {}
        for bloco in extra.values():
            for k in bloco.get('classes') or []:
                pais.setdefault(k['nome'], set()).update(p.rsplit('.', 1)[-1] for p in k.get('pais') or [])
        return metodos, pais

    def _csu_sobrescreve(self, bloco, linha, nome, metodos, pais):
        classe = self._cq_classe_de(bloco, linha)
        if not classe:
            return False
        vistos, pilha = set(), list(pais.get(classe['nome'], ()))
        while pilha:
            p = pilha.pop()
            if p in vistos:
                continue
            vistos.add(p)
            if nome in metodos.get(p, ()):
                return True
            pilha.extend(pais.get(p, ()))
        return False

    # ── arquivos que não fazem nada ───────────────────────────────────────

    def _csu_arquivos_inuteis(self, project_name, extra, simbolos, fora):
        grafo = self._cq_grafo(project_name)
        config = self._cq_workspace(project_name)
        raiz = config.get('root_folder') or ''
        pastas = self._cq_pastas(project_name)

        def id_no_grafo(fpath):
            """O id do nó no `grafo.json` — o mesmo cálculo de `analyze_imports`."""
            pasta = next((p for p in pastas
                          if self._cq_chave(fpath).startswith(self._cq_chave(p) + os.sep)),
                         os.path.dirname(fpath))
            return _id_pela_raiz(raiz, fpath, pasta)

        entram = {a['target'] for a in grafo.get('edges') or []}
        saem = {a['source'] for a in grafo.get('edges') or []}
        paginas = grafo.get('paginas') or []
        citados = {self._cq_chave(p.get('alvo_abs')) for p in paginas}
        paginas_que_usam = {self._cq_chave(p.get('pagina_abs')) for p in paginas}
        principal = self._cq_chave(config.get('main_file') or '') if config.get('main_file') else None

        # Caminhos que as operações de disco de OUTROS arquivos escrevem inteiros.
        alvos = []
        for fpath, bloco in extra.items():
            for op in bloco.get('operacoes_disco') or []:
                if op.get('caminho_direto') and op.get('alvo'):
                    alvos.append((self._cq_chave(fpath), str(op['alvo']).replace('\\', '/').lower()))

        candidatos = {s['file'] for s in simbolos} | set(extra)
        saida = []
        for fpath in sorted(candidatos):
            bloco = extra.get(fpath)
            if bloco is None:
                continue              # sem parser: não dá para saber
            chave = self._cq_chave(fpath)
            if fpath.lower().endswith(('.html', '.htm')):
                fora['paginas_html'] += 1
                continue
            id_grafo = id_no_grafo(fpath)
            if id_grafo in entram or chave in citados:
                continue
            if principal and chave == principal:
                fora['arquivos_principais'] += 1
                continue
            nome_arq = os.path.basename(fpath).lower()
            if any(dono != chave and (a == nome_arq or a.endswith('/' + nome_arq)) for dono, a in alvos):
                fora['alvo_de_disco'] += 1
                continue
            if id_grafo in saem or chave in paginas_que_usam:
                continue
            if any(c.get('em_funcao') is None for c in bloco.get('chamadas') or []):
                continue
            if bloco.get('operacoes_disco'):
                continue
            saida.append({'nome': os.path.basename(fpath), 'tipo': 'arquivo',
                          'arquivo': self._cq_rel(project_name, fpath), 'linha': 1, 'publica': False,
                          'codigo': self._cq_linhas_do_corpo(fpath, 1, 40),
                          'motivo': texto('backend.consulta.sem.uso.ninguem_importa_este_arquivo_ele')})
        saida.sort(key=lambda i: i['arquivo'])
        return saida
