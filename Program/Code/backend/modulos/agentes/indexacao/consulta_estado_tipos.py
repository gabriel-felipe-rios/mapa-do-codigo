"""Estado do programa — os tipos além de variável e constante: funções, métodos,
classes, campos, parâmetros, eventos, IDs do HTML e imports (discussão «Melhorias
gerais do programa», D7 e D13).

Irmã de `consulta_estado.py` (que responde variáveis e constantes e despacha).
Cada tipo reaproveita o que as rotinas já gravaram — o Índice do código (os
símbolos e a lista à parte `extra`) e os Identificadores. A única leitura nova é a
linha de `import` de cada arquivo, porque nenhuma rotina grava o nome importado com
a linha: ela é lida aqui, uma vez, e a resposta fica guardada em disco pelo
`consulta_guardada` de quem chama.

Todo item tem o mesmo esqueleto, que é o que a tela precisa: `tipo`, `nome`,
`arquivo` (relativo), `linha`, `filtros` (as
chaves dos filtros da tela que o item satisfaz) e `alerta` (texto curto, ou vazio).
Um local (quem escreve, quem lê, quem chama) é `{arquivo, linha, fn, trecho, tag}`.
O caminho absoluto NÃO vai na resposta (repetido em cada local, passava de 25 MB): a
coluna de código pede o trecho pelo caminho relativo (`get_trecho_do_projeto`).
"""

import os
import re

from .bibliotecas_gramaticas import _BIB_LINGUAGENS
from ...idioma import texto as texto_da_tela

_ID_NO_JS = re.compile(r'''(?<![\w-])id\s*=\s*\\?["']([A-Za-z_][\w-]*)\\?["']''')
_LER_ID = ('getElementById',)
_IMPORT_PY = re.compile(r'^\s*import\s+(.+)$')
_FROM_PY = re.compile(r'^\s*from\s+(\.*)([\w.]*)\s+import\s+(.+)$')
_IMPORT_JS = re.compile(r'''^\s*import\s+(.*?)\s*from\s*["']([^"']+)["']''')
_IMPORT_JS_SO = re.compile(r'''^\s*import\s*["']([^"']+)["']''')
_REQUIRE_JS = re.compile(r'''(?:const|let|var)\s+(.+?)\s*=\s*require\(\s*["']([^"']+)["']\s*\)''')
_EXT_PY = ('.py', '.pyw')
_EXT_JS = ('.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx')
_TIPO_DO_EVENTO = {'click': 'clique', 'dblclick': 'clique', 'change': 'mudanca', 'input': 'mudanca',
                   'submit': 'envio'}


def _partes_no_nivel(texto):
    """`a, b=(1, 2), c` → `['a', 'b=(1, 2)', 'c']`: vírgula só no nível de fora."""
    saida, atual, fundo = [], '', 0
    for ch in texto:
        if ch in '([{':
            fundo += 1
        elif ch in ')]}':
            fundo -= 1
        if ch == ',' and fundo == 0:
            saida.append(atual)
            atual = ''
        else:
            atual += ch
    if atual.strip():
        saida.append(atual)
    return [p.strip() for p in saida if p.strip()]


def _assinatura(texto):
    """O que está entre os parênteses da definição, já sem eles. `None` se não achou."""
    ini = texto.find('(')
    if ini < 0:
        return None
    fundo = 0
    for i in range(ini, len(texto)):
        if texto[i] == '(':
            fundo += 1
        elif texto[i] == ')':
            fundo -= 1
            if fundo == 0:
                return texto[ini + 1:i]
    return None


def _parametro(parte):
    """`valor: int = 3` → `('valor', '3')`; `*args` → `('args', None)`."""
    nome, padrao = parte, None
    if '=' in parte:
        nome, padrao = parte.split('=', 1)
        padrao = padrao.strip()
    nome = nome.split(':', 1)[0].strip().lstrip('*').strip()
    nome = re.sub(r'^\.\.\.', '', nome)
    return (nome, padrao) if re.match(r'^[A-Za-z_$][\w$]*$', nome) else (None, None)


class ConsultaEstadoTiposMixin:

    # ── peças ─────────────────────────────────────────────────────────────

    def _cet_local(self, project_name, fpath, linha, fn, trecho, tag):
        return {'arquivo': self._cq_rel(project_name, fpath), 'linha': linha,
                'fn': fn or texto_da_tela('backend.consulta_estado.nivel_do_arquivo'), 'trecho': trecho or self._cq_linha(project_name, fpath, linha),
                'tag': tag}

    def _cet_item(self, project_name, tipo, nome, fpath, linha, filtros, alerta='', **resto):
        item = {'tipo': tipo, 'nome': nome, 'arquivo': self._cq_rel(project_name, fpath),
                'linha': linha, 'filtros': sorted(set(filtros)), 'alerta': alerta}
        item.update(resto)
        return item

    def _cet_texto_da_definicao(self, fpath, linha):
        """A definição inteira de uma função, que pode ocupar algumas linhas."""
        return ' '.join(t.strip() for t in self._cet_linhas(fpath)[max(linha - 1, 0):linha + 7])

    def _cet_parametros_da_definicao(self, fpath, linha):
        """`[(nome, padrão ou None)]` na ordem escrita; `self`/`cls` saem."""
        dentro = _assinatura(self._cet_texto_da_definicao(fpath, linha))
        if dentro is None:
            return []
        saida = []
        for parte in _partes_no_nivel(dentro):
            nome, padrao = _parametro(parte)
            if nome and nome not in ('self', 'cls'):
                saida.append((nome, padrao))
        return saida

    def _cet_escopo_do_simbolo(self, bloco, s):
        for e in (bloco or {}).get('escopos') or []:
            if e['nome'] == s['name'] and e['inicio'] <= s['line'] <= e['fim'] and e.get('tipo') != 'class':
                return e
        return None

    def _cet_chamadas_por_nome(self, extra):
        """Nome final da chamada (`a.b.nome` → `nome`) → `[(arquivo abs, chamada)]`."""
        por_nome = {}
        for fpath, bloco in extra.items():
            for c in bloco.get('chamadas') or []:
                por_nome.setdefault(c['chamada'].rsplit('.', 1)[-1], []).append((fpath, c))
        return por_nome

    def _cet_classes(self, extra):
        """Nome → `[(arquivo abs, classe gravada, escopo)]`."""
        saida = {}
        for fpath, bloco in extra.items():
            escopos = [e for e in bloco.get('escopos') or [] if e.get('tipo') == 'class']
            for k in bloco.get('classes') or []:
                esc = next((e for e in escopos if e['nome'] == k['nome'] and e['inicio'] == k['linha']), None)
                saida.setdefault(k['nome'], []).append((fpath, k, esc))
        return saida

    # ── funções, métodos e classes ────────────────────────────────────────

    def _cet_funcoes(self, project_name, extra, metodos):
        """Funções (fora de classe) ou métodos (dentro de uma classe)."""
        por_nome = self._cet_chamadas_por_nome(extra)
        eventos = {}
        for fpath, bloco in extra.items():
            for ev in bloco.get('eventos') or []:
                eventos.setdefault(ev.get('funcao') or '', []).append((fpath, ev))
        classes = self._cet_classes(extra)
        candidatas = []
        contagem = {}
        for s in self._cq_simbolos(project_name):
            if s.get('type') not in ('function', 'method'):
                continue
            bloco = extra.get(s['file']) or {}
            classe = self._cq_classe_de(bloco, s['line'])
            if bool(classe) != metodos and not (metodos and s.get('type') == 'method'):
                continue
            candidatas.append((s, bloco, classe))
            contagem[s['name']] = contagem.get(s['name'], 0) + 1

        # Os métodos de cada classe, para «sobrescreve» e «sobrescrito em».
        metodos_da_classe = {}
        if metodos:
            for s, _b, classe in candidatas:
                if classe:
                    metodos_da_classe.setdefault(classe['nome'], set()).add(s['name'])

        itens = []
        for s, bloco, classe in candidatas:
            nome, fpath = s['name'], s['file']
            esc = self._cet_escopo_do_simbolo(bloco, s)
            chamam = []
            for f_c, c in por_nome.get(nome, ()):
                if f_c == fpath and c['linha'] == s['line']:
                    continue
                chamam.append(self._cet_local(project_name, f_c, c['linha'], c.get('em_funcao'),
                                              c.get('trecho'), 'chama'))
            for f_e, ev in eventos.get(nome, ()):
                chamam.append(self._cet_local(project_name, f_e, ev['linha'], ev['nome'], ev.get('trecho'), 'chama'))
            chamam.sort(key=lambda u: (u['arquivo'], u['linha']))
            usa = []
            if esc:
                for c in bloco.get('chamadas') or []:
                    if esc['inicio'] <= c['linha'] <= esc['fim'] and self._cq_escopo(bloco, c['linha']) is esc:
                        alvo = c['chamada'] + '()'
                        if alvo not in usa:
                            usa.append(alvo)
            rel = self._cq_rel(project_name, fpath)
            de_fora = any(u['arquivo'] != rel for u in chamam)
            filtros = ['arqs'] if de_fora else []
            extra_item = {}
            if metodos:
                nome_cls = classe['nome'] if classe else ''
                sobrescreve = sobrescrito = ''
                for _fk, k, _e in classes.get(nome_cls, ()):
                    for pai in k.get('pais') or []:
                        pai = pai.rsplit('.', 1)[-1]
                        if s['name'] in metodos_da_classe.get(pai, ()):
                            sobrescreve = '%s.%s' % (pai, s['name'])
                filhas = [k['nome'] for lst in classes.values() for _f, k, _e in lst
                          if any(p.rsplit('.', 1)[-1] == nome_cls for p in k.get('pais') or [])]
                sobrescrito = ', '.join(sorted(f for f in filhas if s['name'] in metodos_da_classe.get(f, ())))
                if sobrescreve:
                    filtros.append('sobrescreve')
                extra_item = {'classe': nome_cls, 'sobrescreve': sobrescreve, 'sobrescrito_em': sobrescrito}
                nome_mostrado = '%s.%s' % (nome_cls, nome) if nome_cls else nome
            else:
                if not chamam:
                    filtros.append('ninguem')
                nome_mostrado = nome
            itens.append(self._cet_item(
                project_name, 'metodos' if metodos else 'funcoes', nome_mostrado, fpath, s['line'], filtros,
                '' if (chamam or metodos) else texto_da_tela('backend.consulta_estado.ninguem_chama'),
                params=[[n, p or ''] for n, p in self._cet_parametros_da_definicao(fpath, s['line'])],
                linhas=(esc['fim'] - esc['inicio'] + 1) if esc else 0,
                chamam=chamam, usa=usa[:12], ambiguo=contagem[nome] > 1, **extra_item))
        return itens

    def _cet_classes_itens(self, project_name, extra):
        por_nome = self._cet_chamadas_por_nome(extra)
        classes = self._cet_classes(extra)
        itens = []
        for nome, lista in classes.items():
            for fpath, k, esc in lista:
                bloco = extra.get(fpath) or {}
                metodos, campos = [], []
                if esc:
                    for e in bloco.get('escopos') or []:
                        if (e.get('tipo') != 'class' and esc['inicio'] < e['inicio'] <= esc['fim']
                                and self._cq_classe_de(bloco, e['inicio']) is esc and e['nome'] not in metodos):
                            metodos.append(e['nome'])
                    for c in bloco.get('campos') or []:
                        if (c['objeto'] in ('self', 'this') and c['acao'] == 'escreve'
                                and esc['inicio'] <= c['linha'] <= esc['fim'] and c['campo'] not in campos):
                            campos.append(c['campo'])
                filhas = sorted({kk['nome'] for lst in classes.values() for _f, kk, _e in lst
                                 if any(p == nome or p.endswith('.' + nome) for p in kk.get('pais') or [])})
                usam = []
                for f_c, c in por_nome.get(nome, ()):
                    if c['chamada'] == nome and not (f_c == fpath and c['linha'] == k['linha']):
                        usam.append(self._cet_local(project_name, f_c, c['linha'], c.get('em_funcao'),
                                                    c.get('trecho'), 'chama'))
                for lst in classes.values():
                    for f_k, kk, _e in lst:
                        if any(p == nome or p.endswith('.' + nome) for p in kk.get('pais') or []):
                            usam.append(self._cet_local(project_name, f_k, kk['linha'], 'herda: %s' % kk['nome'],
                                                        '', 'chama'))
                usam.sort(key=lambda u: (u['arquivo'], u['linha']))
                rel = self._cq_rel(project_name, fpath)
                de_fora = any(u['arquivo'] != rel for u in usam)
                itens.append(self._cet_item(
                    project_name, 'classes', nome, fpath, k['linha'], ['arqs'] if de_fora else [],
                    herda=', '.join(k.get('pais') or []), metodos=metodos, campos=campos,
                    filhas=filhas, usam=usam, ambiguo=len(lista) > 1))
        return itens

    # ── campos e parâmetros ───────────────────────────────────────────────

    def _cet_campos(self, project_name, extra):
        """`objeto.campo` que o código ESCREVE em algum lugar; só leitura não vira campo."""
        grupos = {}
        for fpath, bloco in extra.items():
            for c in bloco.get('campos') or []:
                chave = '%s.%s' % (c['objeto'], c['campo'])
                grupos.setdefault(chave, []).append((fpath, c))
        itens = []
        for nome, ocs in grupos.items():
            if not any(c['acao'] == 'escreve' for _f, c in ocs):
                continue
            ocs.sort(key=lambda x: (self._cq_rel(project_name, x[0]), x[1]['linha']))
            escreve, le = [], []
            for fpath, c in ocs:
                if c['acao'] == 'escreve':
                    escreve.append(self._cet_local(project_name, fpath, c['linha'], c.get('em_funcao'),
                                                   c.get('trecho'), 'muda' if escreve else 'nasce'))
                else:
                    le.append(self._cet_local(project_name, fpath, c['linha'], c.get('em_funcao'),
                                              c.get('trecho'), 'lê'))
            primeiro_abs, primeiro_c = next((f, c) for f, c in ocs if c['acao'] == 'escreve')
            arquivos = {x['arquivo'] for x in escreve + le}
            filtros = []
            if len(escreve) > 1:
                filtros.append('escrita')
            if len(arquivos) > 1:
                filtros.append('arqs')
            itens.append(self._cet_item(
                project_name, 'campos', nome, primeiro_abs, primeiro_c['linha'], filtros,
                texto_da_tela('backend.consulta_estado.varias_escritas') if len(escreve) > 1 else '',
                escreve=escreve, le=le))
        return itens

    def _cet_parametros(self, project_name, extra):
        por_nome = self._cet_chamadas_por_nome(extra)
        itens = []
        for s in self._cq_simbolos(project_name):
            if s.get('type') not in ('function', 'method'):
                continue
            fpath, fn = s['file'], s['name']
            params = self._cet_parametros_da_definicao(fpath, s['line'])
            if not params:
                continue
            chamadas = [(f_c, c) for f_c, c in por_nome.get(fn, ())
                        if not (f_c == fpath and c['linha'] == s['line'])]
            # Método chamado como `obj.metodo(…)`: o `self` não aparece entre os argumentos.
            for i, (nome, padrao) in enumerate(params):
                lista = []
                for f_c, c in chamadas:
                    args = c.get('argumentos') or []
                    valor = args[i] if i < len(args) else (padrao if padrao is not None else '—')
                    lista.append({**self._cet_local(project_name, f_c, c['linha'], c.get('em_funcao'),
                                                    c.get('trecho'), 'chama'), 'valor': valor})
                itens.append(self._cet_item(
                    project_name, 'parametros', '%s(%s)' % (fn, nome), fpath, s['line'],
                    ['padrao'] if padrao is not None else [], dono=fn + '()', padrao=padrao or '',
                    chamadas=lista))
        return itens

    # ── eventos e IDs do HTML ─────────────────────────────────────────────

    def _cet_eventos(self, project_name, extra):
        ids = self._cet_ids_declarados(project_name, extra)
        itens = []
        por_rel = {self._cq_rel(project_name, f): f for f in extra}
        for ev in self.get_eventos(project_name).get('itens') or []:
            fpath = por_rel.get(ev['arquivo'])
            if not fpath:
                continue
            alvo = re.search(r'#([\w-]+)', ev['nome'])
            elemento = ids.get(alvo.group(1)) if alvo else None
            tipo_ev = _TIPO_DO_EVENTO.get(ev.get('evento') or '')
            itens.append(self._cet_item(
                project_name, 'eventos', ev['nome'], fpath, ev['linha'], [tipo_ev] if tipo_ev else [],
                evento=ev.get('evento') or '', funcao=ev.get('funcao') or '',
                funcao_arquivo=ev.get('funcao_arquivo') or '', funcao_linha=ev.get('funcao_linha') or 0,
                elemento=self._cet_local(project_name, elemento[0], elemento[1], '(HTML)', '', 'nasce')
                if elemento else None))
        return itens

    def _cet_ids_declarados(self, project_name, extra):
        """`id` → `(arquivo abs, linha)` onde ele é declarado: no HTML (os elementos que o
        Índice do código grava) e na marcação que o JavaScript escreve (`id="x"` num
        template) — num programa de scripts clássicos a tela nasce quase toda ali."""
        ids = {}
        for s in self._cq_simbolos(project_name):
            if s.get('type') == 'elemento':
                for achado in re.findall(r'#([A-Za-z_][\w-]*)', s.get('name') or ''):
                    ids.setdefault(achado, (s['file'], s['line']))
        for fpath in extra:
            if not fpath.lower().endswith(_EXT_JS):
                continue
            for n, texto in enumerate(self._cet_linhas(fpath), 1):
                if 'id' in texto:
                    for achado in _ID_NO_JS.findall(texto):
                        ids.setdefault(achado, (fpath, n))
        return ids

    # caminho → (mtime, linhas). Uma consulta passa pelos mesmos arquivos milhares de
    # vezes (uma por função); o cache de 60 de `_cq_linha` não daria conta.
    _cet_cache = {}

    def _cet_linhas(self, fpath):
        try:
            mtime = os.path.getmtime(fpath)
        except OSError:
            return []
        guardado = self._cet_cache.get(fpath)
        if guardado and guardado[0] == mtime:
            return guardado[1]
        try:
            with open(fpath, 'r', encoding='utf-8', errors='replace') as f:
                linhas = f.read().split('\n')
        except OSError:
            linhas = []
        if len(self._cet_cache) > 2000:
            self._cet_cache.clear()
        self._cet_cache[fpath] = (mtime, linhas)
        return linhas

    def _cet_ids(self, project_name, extra):
        declarados = self._cet_ids_declarados(project_name, extra)
        lidos, lidos_abs = {}, {}
        for fpath, bloco in extra.items():
            for c in bloco.get('chamadas') or []:
                if c['chamada'].rsplit('.', 1)[-1] not in _LER_ID:
                    continue
                args = c.get('argumentos') or []
                achou = re.match(r'''^\s*["'`]([A-Za-z_][\w-]*)["'`]\s*$''', args[0]) if args else None
                if achou:
                    lidos_abs.setdefault(achou.group(1), []).append((fpath, c['linha']))
                    lidos.setdefault(achou.group(1), []).append(self._cet_local(
                        project_name, fpath, c['linha'], c.get('em_funcao'), c.get('trecho'), 'lê'))
        ident = self._cq_ident(project_name).get('nomes') or {}
        itens = []
        for id_, (fpath, linha) in declarados.items():
            css = [o for o in ident.get(id_) or [] if str(o.get('arquivo', '')).lower().endswith('.css')]
            lista = sorted(lidos.get(id_, []), key=lambda u: (u['arquivo'], u['linha']))
            itens.append(self._cet_item(
                project_name, 'ids', '#' + id_, fpath, linha, ['lidos'] if lista else ['soHtml'],
                '' if lista else 'ninguém lê', lidos=lista,
                css=['%s:%s' % (o['arquivo'], o['linha']) for o in css[:6]]))
        for id_, lista in lidos_abs.items():
            if id_ in declarados:
                continue
            primeiro_abs, primeiro_linha = sorted(lista, key=lambda u: (u[0], u[1]))[0]
            itens.append(self._cet_item(
                project_name, 'ids', '#' + id_, primeiro_abs, primeiro_linha, ['soJs'],
                texto_da_tela('backend.consulta_estado.nao_existe_no_html'), lidos=sorted(lidos[id_], key=lambda u: (u['arquivo'], u['linha'])), css=[]))
        return itens

    # ── imports ───────────────────────────────────────────────────────────

    def _cet_imports(self, project_name, extra):
        """Uma entrada por nome importado. «De fora» = não é arquivo nem pasta do
        projeto (a mesma regra da rotina Bibliotecas); «sem uso» = o nome não aparece
        de novo no próprio arquivo."""
        locais = set()
        for fpath in extra:
            locais.add(os.path.splitext(os.path.basename(fpath))[0].casefold())
            for parte in os.path.dirname(fpath).replace('\\', '/').split('/'):
                locais.add(parte.casefold())
        cfg_py = _BIB_LINGUAGENS.get('Python')
        itens = []
        for fpath in extra:
            baixo = fpath.lower()
            eh_py, eh_js = baixo.endswith(_EXT_PY), baixo.endswith(_EXT_JS)
            if not (eh_py or eh_js):
                continue
            linhas = self._cet_linhas(fpath)
            texto_todo = '\n'.join(linhas)
            for n, texto in enumerate(linhas, 1):
                achados = []          # (nome usado no arquivo, módulo, é local?)
                if eh_py:
                    m = _FROM_PY.match(texto)
                    if m:
                        pontos, modulo, nomes = m.group(1), m.group(2), m.group(3)
                        if nomes.strip().startswith('(') and ')' not in nomes:
                            # `from x import (` com os nomes nas linhas seguintes.
                            for seguinte in linhas[n:n + 40]:
                                nomes += ' ' + seguinte.split('#', 1)[0]
                                if ')' in seguinte:
                                    break
                        local = bool(pontos) or modulo.split('.')[0].casefold() in locais
                        for parte in _partes_no_nivel(nomes.strip().strip('()\\')):
                            nome = parte.split(' as ')[-1].strip()
                            if nome and nome != '*':
                                achados.append((nome, pontos + modulo, local))
                    else:
                        m = _IMPORT_PY.match(texto)
                        if m:
                            for parte in _partes_no_nivel(m.group(1)):
                                modulo = parte.split(' as ')[0].strip()
                                nome = parte.split(' as ')[-1].strip().split('.')[0]
                                local = modulo.split('.')[0].casefold() in locais
                                achados.append((nome, modulo, local))
                else:
                    m = _IMPORT_JS.match(texto) or _REQUIRE_JS.search(texto)
                    if m:
                        nomes, modulo = m.group(1), m.group(2)
                        local = modulo.startswith(('.', '/'))
                        for parte in _partes_no_nivel(nomes.strip().strip('{}')):
                            nome = parte.split(' as ')[-1].strip().strip('{} ')
                            if re.match(r'^[A-Za-z_$][\w$]*$', nome):
                                achados.append((nome, modulo, local))
                for nome, modulo, local in achados:
                    usos = len(re.findall(r'(?<![\w$.])%s(?![\w$])' % re.escape(nome), texto_todo)) - 1
                    if local:
                        de = modulo
                    elif eh_py and cfg_py and self._bib_eh_padrao(modulo.split('.')[0], cfg_py):
                        de = texto_da_tela('backend.consulta_estado.padrao_da_linguagem', modulo=modulo)
                    else:
                        de = texto_da_tela('backend.consulta_estado.biblioteca_de_fora', modulo=modulo)
                    filtros = [] if local else ['fora']
                    if usos <= 0:
                        filtros.append('semUso')
                    itens.append(self._cet_item(
                        project_name, 'imports', nome, fpath, n, filtros,
                        texto_da_tela('backend.consulta_estado.sem_uso') if usos <= 0 else '', de=de, modulo=modulo, usos=max(usos, 0),
                        trecho=texto.strip()[:200]))
        return itens
