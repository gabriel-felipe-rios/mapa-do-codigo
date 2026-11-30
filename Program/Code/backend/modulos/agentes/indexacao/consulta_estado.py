"""Estado do programa: tudo o que o código define, e onde cada nome nasce, muda e
é lido (D78, D92, D101, D109; discussão «Melhorias gerais do programa», D7 e D13).

Lê só o que o Índice do código e os Identificadores gravaram. Só entra o que está
escrito direto: a passagem de um valor de uma função a outra, por uma chamada,
fica de fora (D78). Este arquivo responde variáveis e constantes e despacha os
outros tipos para a irmã `consulta_estado_tipos.py`.
"""

TIPOS_ESTADO = ('variaveis', 'constantes', 'funcoes', 'metodos', 'classes', 'campos', 'parametros', 'eventos', 'ids', 'imports')

import os

from .consulta_base import consulta_guardada
from ...idioma import texto as texto_da_tela


class ConsultaEstadoMixin:

    # «estado-v2»: a forma da resposta mudou com os tipos novos — a guardada com o
    # nome antigo («estado-…») não serve mais e fica para trás no disco, sem uso.
    @consulta_guardada('estado-v2')
    def get_estado_programa(self, project_name, tipo):
        """`{success, itens: [...]}` para `tipo` em TIPOS_ESTADO, ou `todos` (todos juntos)."""
        if tipo == 'todos':
            itens = []
            for t in TIPOS_ESTADO:
                r = self.get_estado_programa(project_name, t)
                if not r.get('success'):
                    return r
                itens.extend(r['itens'])
            return {'success': True, 'itens': itens}
        if tipo not in TIPOS_ESTADO:
            return {'success': False, 'error': texto_da_tela('backend.consulta_estado.tipo_desconhecido', tipo=tipo)}
        falta = self._cq_sem_extra(project_name)
        if falta:
            return falta
        extra = self._cq_extra(project_name)
        if tipo in ('variaveis', 'constantes'):
            itens = self._ce_definicoes(project_name, extra, 'variable' if tipo == 'variaveis' else 'constant')
        elif tipo in ('funcoes', 'metodos'):
            itens = self._cet_funcoes(project_name, extra, tipo == 'metodos')
        elif tipo == 'classes':
            itens = self._cet_classes_itens(project_name, extra)
        elif tipo == 'campos':
            itens = self._cet_campos(project_name, extra)
        elif tipo == 'parametros':
            itens = self._cet_parametros(project_name, extra)
        elif tipo == 'eventos':
            itens = self._cet_eventos(project_name, extra)
        elif tipo == 'ids':
            itens = self._cet_ids(project_name, extra)
        else:
            itens = self._cet_imports(project_name, extra)
        itens.sort(key=lambda i: (i['nome'].lower(), i['arquivo'], i['linha']))
        return {'success': True, 'itens': itens}

    def get_trecho_do_projeto(self, project_name, arquivo, linha, contexto=4):
        """As linhas em volta de `linha` no arquivo `arquivo` (relativo à pasta de trabalho,
        como as consultas devolvem) — a coluna de código do Estado do programa."""
        alvo = str(arquivo or '').replace('\\', '/')
        for pasta in self._cq_pastas(project_name):
            caminho = os.path.join(pasta, *alvo.split('/'))
            if os.path.isfile(caminho):
                return self.get_file_lines(caminho, int(linha or 1), contexto)
        return {'success': False, 'error': texto_da_tela('backend.consulta_estado.arquivo_nao_encontrado', arquivo=arquivo), 'lines': []}

    def get_fluxo_nome(self, project_name, tipo, nome, arquivo, linha):
        """Um item só (o mesmo formato de `get_estado_programa`) para a tela de Fluxos."""
        resposta = self.get_estado_programa(project_name, tipo)
        if not resposta.get('success'):
            return resposta
        for item in resposta['itens']:
            if item['nome'] == nome and item['arquivo'] == arquivo and item['linha'] == linha:
                return {'success': True, 'item': item}
        return {'success': True, 'item': None}

    # ── variáveis e constantes ────────────────────────────────────────────

    def _ce_definicoes(self, project_name, extra, tipo_def):
        ident = self._cq_ident(project_name)
        de_fora = ident.get('variaveis') or {}
        # Nome de nível de arquivo definido em mais de um arquivo: ambíguo.
        onde_define = {}
        for fpath, bloco in extra.items():
            for d in bloco.get('definicoes') or []:
                if d.get('em_funcao') is None:
                    onde_define.setdefault(d['nome'], set()).add(fpath)

        itens = []
        for fpath, bloco in extra.items():
            rel = self._cq_rel(project_name, fpath)
            for d in bloco.get('definicoes') or []:
                if d.get('tipo') != tipo_def:
                    continue
                itens.append(self._ce_item_definicao(
                    project_name, extra, fpath, rel, bloco, d, de_fora, onde_define))
        return itens

    def _ce_item_definicao(self, project_name, extra, fpath, rel, bloco, d, de_fora, onde_define):
        nome, linha_def = d['nome'], d['linha']
        escopos = bloco.get('escopos') or []
        local = d.get('em_funcao') is not None
        dono = self._cq_escopo(bloco, linha_def) if local else None
        faixa = (dono['inicio'], dono['fim']) if dono else (1, 10 ** 9)

        def no_alcance(n):
            """A linha cai no alcance da definição? Local: dentro da função que a
            contém. Nível do arquivo: em todo o arquivo. Nos dois, de fora ficam os
            escopos que escondem o nome com um parâmetro ou uma definição local."""
            if not (faixa[0] <= n <= faixa[1]):
                return False
            for e in escopos:
                if e is dono or e.get('tipo') == 'class' or not (e['inicio'] <= n <= e['fim']):
                    continue
                if dono is not None and not (dono['inicio'] <= e['inicio'] and e['fim'] <= dono['fim']):
                    continue
                if nome in (e.get('parametros') or ()):
                    return False
                for o in bloco.get('definicoes') or []:
                    if (o['nome'] == nome and o is not d and o.get('em_funcao') == e['nome']
                            and e['inicio'] <= o['linha'] <= e['fim']):
                        return False
            return True

        def fn_de(b, n):
            e = self._cq_escopo(b, n)
            return e['nome'] if e else None

        linhas = []      # (arquivo abs, fn, l, trecho, tipo)
        linhas.append((fpath, d.get('em_funcao'), linha_def,
                       self._cq_linha(project_name, fpath, linha_def), 'nasce'))
        for e in bloco.get('escritas') or []:
            if e['nome'] == nome and e['linha'] != linha_def and no_alcance(e['linha']):
                linhas.append((fpath, fn_de(bloco, e['linha']), e['linha'],
                               e.get('trecho') or self._cq_linha(project_name, fpath, e['linha']), 'muda'))
        for e in bloco.get('leituras') or []:
            if (e['nome'] == nome and e.get('def_em') == d.get('em_funcao')
                    and no_alcance(e['linha'])):
                linhas.append((fpath, e.get('em_funcao'), e['linha'],
                               self._cq_linha(project_name, fpath, e['linha']), 'lê'))

        ambiguo = False
        if not local:
            if len(onde_define.get(nome, ())) > 1:
                ambiguo = True
            else:
                vistos = set()
                for o in de_fora.get(nome) or []:
                    outro = o.get('abs')
                    if not outro or self._cq_chave(outro) == self._cq_chave(fpath):
                        continue
                    chave = (outro, o['linha'])
                    if chave in vistos:
                        continue
                    vistos.add(chave)
                    b_outro = extra.get(outro)
                    if b_outro and self._cq_sombra(b_outro, nome, o['linha']):
                        continue
                    linhas.append((outro, fn_de(b_outro, o['linha']) if b_outro else None, o['linha'],
                                   self._cq_linha(project_name, outro, o['linha']), 'lê'))

        # Agrupa por (arquivo, função), em ordem de arquivo e linha.
        nivel = texto_da_tela('backend.consulta_estado.nivel_do_arquivo')
        grupos = {}
        for arq, fn, l, trecho, t in sorted(linhas, key=lambda x: (self._cq_rel(project_name, x[0]), x[2])):
            chave = (arq, fn)
            grupos.setdefault(chave, []).append({'l': l, 'trecho': trecho, 'tipo': t})
        blocos = [{'fn': fn or nivel, 'arquivo': self._cq_rel(project_name, arq),
                   'linhas': ls} for (arq, fn), ls in grupos.items()]
        arquivos = sorted({b['arquivo'] for b in blocos})

        escrevem = [b for b in blocos if any(x['tipo'] in ('nasce', 'muda') for x in b['linhas'])]
        flags = {
            'escrita_varios': len(escrevem) > 1,
            'varios_arquivos': len(arquivos) > 1,
            'nunca_lida': not any(x['tipo'] == 'lê' for b in blocos for x in b['linhas']),
            'nunca_muda': not any(x['tipo'] == 'muda' for b in blocos for x in b['linhas']),
        }
        if d.get('tipo') == 'constant':
            flags['escrita_varios'] = False
        porque = ''
        if d.get('tipo') == 'variable' and flags['escrita_varios']:
            nomes = [b['fn'] + '()' if b['fn'] != nivel else b['fn'] for b in escrevem]
            porque = texto_da_tela('backend.consulta_estado.escrita_em_n_funcoes', n=len(escrevem),
                                   nomes=', '.join(nomes[:6]) + ('…' if len(nomes) > 6 else ''))
        elif flags['nunca_lida']:
            porque = (texto_da_tela('backend.consulta_estado.recebe_valor_ninguem_le')
                      if d.get('tipo') == 'variable' else texto_da_tela('backend.consulta_estado.definida_e_nunca_lida'))
        elif flags['varios_arquivos']:
            porque = texto_da_tela('backend.consulta_estado.usada_em_n_arquivos', n=len(arquivos))
        locais = [{'arquivo': self._cq_rel(project_name, arq), 'linha': l,
                   'fn': fn or nivel, 'trecho': trecho, 'tag': t}
                  for arq, fn, l, trecho, t in sorted(linhas, key=lambda x: (self._cq_rel(project_name, x[0]), x[2]))]
        filtros = [k for k, v in (('escrita', flags['escrita_varios']), ('arqs', flags['varios_arquivos']),
                                  ('nuncaLida', flags['nunca_lida'])) if v]
        alerta = (texto_da_tela('backend.consulta_estado.varias_escritas') if flags['escrita_varios'] else
                  texto_da_tela('backend.consulta_estado.nunca_lida') if flags['nunca_lida'] else '')
        valor = ''
        if d.get('tipo') == 'constant':
            definicao = self._cq_linha(project_name, fpath, linha_def)
            if '=' in definicao:
                valor = definicao.split('=', 1)[1].strip().rstrip(';').strip()[:60]
        return {'tipo': 'variaveis' if d.get('tipo') == 'variable' else 'constantes',
                'nome': nome, 'arquivo': rel, 'linha': linha_def,
                'em_funcao': d.get('em_funcao'), 'filtros': filtros, 'alerta': alerta,
                'escreve': [x for x in locais if x['tag'] in ('nasce', 'muda')],
                'le': [x for x in locais if x['tag'] == 'lê'],
                'arquivos': arquivos, 'porque': porque, 'valor': valor, 'ambiguo': ambiguo}
