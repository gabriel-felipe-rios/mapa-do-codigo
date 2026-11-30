"""As peças que as consultas da Fase 06 dividem (Estado do programa, Código sem
uso, Fluxos, Hierarquia, Achados no código).

Cada consulta só LÊ o que as rotinas já gravaram — o Índice do código (e a lista
à parte `extra`), os Identificadores e o Grafo de imports — e as linhas de código
que mostra (P14). As leituras de disco ficam guardadas por caminho + data de
modificação: o mesmo arquivo lido duas vezes seguidas custa uma vez só.
"""

import functools
import json
import os

from ...caminhos import (obter_pasta_da_rotina, obter_arquivo_de_indice_de_simbolos,
                         obter_arquivo_de_workspace, obter_pasta_de_dados,
                         lingua_escolhida, LINGUA_PADRAO)
from ...idioma import texto as texto_da_tela

LIMITE_DA_LINHA = 200


def consulta_guardada(nome):
    """A resposta da consulta fica gravada em disco (`Análise/Consultas/` do projeto) e só é
    refeita quando uma rotina de que ela depende gravou de novo — o Índice do código, os
    Identificadores ou o Grafo de imports. Sem isto, cada abertura do programa recalculava
    tudo (milhares de nomes), e a tela demorava."""
    def deco(fn):
        @functools.wraps(fn)
        def interno(self, project_name, *args, **kw):
            chave = nome + ('-' + '-'.join(str(a) for a in args) if args else '')
            # A resposta leva texto da tela (rótulos, motivos): cada língua guarda a sua.
            # O português fica com o nome de antes, para não perder o que já está gravado.
            lingua = lingua_escolhida()
            if lingua != LINGUA_PADRAO:
                chave += '-' + lingua
            return self._cq_guardada(project_name, chave, lambda: fn(self, project_name, *args, **kw))
        return interno
    return deco


class ConsultaBaseMixin:

    # caminho → (mtime, conteúdo)
    _cq_cache = {}
    _cq_cache_linhas = {}

    # ── leitura guardada ──────────────────────────────────────────────────

    def _cq_json(self, caminho, vazio):
        try:
            mtime = os.path.getmtime(caminho)
        except OSError:
            return vazio
        guardado = self._cq_cache.get(caminho)
        if guardado and guardado[0] == mtime:
            return guardado[1]
        try:
            with open(caminho, 'r', encoding='utf-8') as f:
                dados = json.load(f)
        except Exception:
            dados = vazio
        self._cq_cache[caminho] = (mtime, dados)
        return dados

    # ── resposta guardada em disco ───────────────────────────────────────

    def _cq_assinatura(self, project_name):
        """Muda quando uma rotina de que as consultas dependem grava de novo (ou quando mudam as
        pastas de trabalho). É o que decide se a resposta guardada ainda vale."""
        partes = []
        for caminho in (obter_arquivo_de_indice_de_simbolos(project_name),
                        os.path.join(obter_pasta_da_rotina(project_name, 'identificadores'), 'identificadores.json'),
                        obter_pasta_da_rotina(project_name, 'grafo-imports', 'grafo.json')):
            try:
                st = os.stat(caminho)
                partes.append([st.st_mtime_ns, st.st_size])
            except OSError:
                partes.append(None)
        partes.append((self._cq_workspace(project_name).get('config') or {}).get('working_folders'))
        return partes

    def _cq_guardada(self, project_name, chave, calcular):
        arquivo = os.path.join(obter_pasta_de_dados(project_name, 'Análise', 'Consultas'), chave + '.json')
        assinatura = self._cq_assinatura(project_name)
        try:
            with open(arquivo, 'r', encoding='utf-8') as f:
                guardado = json.load(f)
            if guardado.get('assinatura') == assinatura and isinstance(guardado.get('resposta'), dict):
                return guardado['resposta']
        except Exception:
            pass
        resposta = calcular()
        if isinstance(resposta, dict) and resposta.get('success'):
            try:
                os.makedirs(os.path.dirname(arquivo), exist_ok=True)
                tmp = arquivo + '.tmp'
                with open(tmp, 'w', encoding='utf-8') as f:
                    json.dump({'assinatura': assinatura, 'resposta': resposta}, f, ensure_ascii=False)
                os.replace(tmp, arquivo)
            except OSError:
                pass          # sem gravar, só perde a economia: a resposta segue valendo
        return resposta

    def _cq_indice(self, project_name):
        """O JSON do Índice do código (`symbols`, `extra`…), ou `{}`."""
        dados = self._cq_json(obter_arquivo_de_indice_de_simbolos(project_name), {})
        return dados if isinstance(dados, dict) else {}

    def _cq_ident(self, project_name):
        dados = self._cq_json(
            os.path.join(obter_pasta_da_rotina(project_name, 'identificadores'), 'identificadores.json'), {})
        return dados if isinstance(dados, dict) else {}

    def _cq_grafo(self, project_name):
        dados = self._cq_json(obter_pasta_da_rotina(project_name, 'grafo-imports', 'grafo.json'), {})
        return dados if isinstance(dados, dict) else {}

    def _cq_workspace(self, project_name):
        dados = self._cq_json(obter_arquivo_de_workspace(project_name), {})
        return dados if isinstance(dados, dict) else {}

    def _cq_extra(self, project_name):
        """`extra.arquivos` do índice, ou `None` se a rotina ainda não gravou a lista à parte."""
        extra = self._cq_indice(project_name).get('extra')
        if not isinstance(extra, dict) or not isinstance(extra.get('arquivos'), dict):
            return None
        return extra['arquivos']

    def _cq_sem_extra(self, project_name):
        """A resposta honesta de toda consulta quando falta o `extra`; `None` se ele existe."""
        if self._cq_extra(project_name) is not None:
            return None
        return {'success': False, 'sem_extra': True, 'error': texto_da_tela('backend.consulta_estado.rode_o_indice_do_codigo')}

    # ── linhas e caminhos ─────────────────────────────────────────────────

    def _cq_linha(self, project_name, arquivo, linha):
        """O texto da linha `linha` (1-based) de `arquivo`, cortado em 200."""
        try:
            mtime = os.path.getmtime(arquivo)
        except OSError:
            return ''
        guardado = self._cq_cache_linhas.get(arquivo)
        if not guardado or guardado[0] != mtime:
            try:
                with open(arquivo, 'r', encoding='utf-8', errors='replace') as f:
                    linhas = f.read().split('\n')
            except Exception:
                linhas = []
            if len(self._cq_cache_linhas) > 60:
                self._cq_cache_linhas.clear()
            guardado = (mtime, linhas)
            self._cq_cache_linhas[arquivo] = guardado
        linhas = guardado[1]
        if 1 <= linha <= len(linhas):
            return linhas[linha - 1].strip()[:LIMITE_DA_LINHA]
        return ''

    def _cq_linhas_do_corpo(self, arquivo, inicio, fim, maximo=40):
        self._cq_linha(None, arquivo, inicio)           # garante o cache
        guardado = self._cq_cache_linhas.get(arquivo)
        if not guardado:
            return []
        saida = []
        for n in range(inicio, min(fim, inicio + maximo - 1) + 1):
            if 1 <= n <= len(guardado[1]):
                saida.append({'l': n, 'texto': guardado[1][n - 1].rstrip()[:LIMITE_DA_LINHA]})
        return saida

    def _cq_pastas(self, project_name):
        config = self._cq_workspace(project_name)
        return [p for p in (config.get('working_folders') or []) if p]

    def _cq_rel(self, project_name, caminho):
        """O caminho relativo à pasta de trabalho que contém o arquivo, com `/`."""
        for pasta in self._cq_pastas(project_name):
            try:
                if os.path.commonpath([os.path.abspath(pasta), os.path.abspath(caminho)]) == os.path.abspath(pasta):
                    return os.path.relpath(caminho, pasta).replace('\\', '/')
            except ValueError:
                continue
        return os.path.basename(caminho)

    def _cq_chave(self, caminho):
        return os.path.normcase(os.path.normpath(caminho or ''))

    # ── escopos ───────────────────────────────────────────────────────────

    @staticmethod
    def _cq_escopo(bloco, linha):
        """O escopo function/method mais interno do bloco que contém a linha, ou `None`."""
        melhor = None
        for e in (bloco or {}).get('escopos') or []:
            if e.get('tipo') == 'class':
                continue
            if e['inicio'] <= linha <= e['fim']:
                if melhor is None or (e['fim'] - e['inicio']) <= (melhor['fim'] - melhor['inicio']):
                    melhor = e
        return melhor

    @staticmethod
    def _cq_classe_de(bloco, linha):
        """A classe mais interna do bloco que contém a linha, ou `None`."""
        melhor = None
        for e in (bloco or {}).get('escopos') or []:
            if e.get('tipo') != 'class':
                continue
            if e['inicio'] <= linha <= e['fim']:
                if melhor is None or (e['fim'] - e['inicio']) <= (melhor['fim'] - melhor['inicio']):
                    melhor = e
        return melhor

    @staticmethod
    def _cq_sombra(bloco, nome, linha):
        """Verdadeiro se, nesta linha, `nome` é um parâmetro ou uma definição LOCAL
        de alguma função que contém a linha (então não é o nome do nível do arquivo)."""
        for e in (bloco or {}).get('escopos') or []:
            if e.get('tipo') == 'class' or not (e['inicio'] <= linha <= e['fim']):
                continue
            if nome in (e.get('parametros') or ()):
                return True
            for d in bloco.get('definicoes') or []:
                if d['nome'] == nome and d.get('em_funcao') == e['nome'] and e['inicio'] <= d['linha'] <= e['fim']:
                    return True
        return False

    def _cq_simbolos(self, project_name):
        s = self._cq_indice(project_name).get('symbols')
        return s if isinstance(s, list) else []
