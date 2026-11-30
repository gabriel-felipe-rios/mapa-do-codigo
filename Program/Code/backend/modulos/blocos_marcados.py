"""Blocos marcados: um trecho que o programa soma ao fim do CLAUDE.md / AGENTS.md do projeto.

É o jeito dos itens «Do programa» de Instruções base (hoje, «Mapa do código»): ligar **anexa** o bloco ao fim do
arquivo que já existe, desligar **retira só o bloco**. O resto do arquivo é do usuário e nunca é tocado.

O bloco carrega os próprios marcadores, no texto do item da biblioteca:

    <!-- mapa-do-codigo:inicio -->  …  <!-- mapa-do-codigo:fim -->

Regras (decididas na obra «Avaliação dos MCPs»):
- arquivo que não existe: é criado só com o bloco;
- marcadores que já existem no arquivo: troca só o que está entre eles (ligar duas vezes não duplica);
- senão: anexa ao fim, depois de uma linha em branco, no mesmo fim de linha do arquivo (`\\r\\n` ou `\\n`);
- desligar: retira o bloco e a linha em branco que o precedia; se o arquivo fica VAZIO (era só o bloco), ele é
  apagado — um CLAUDE.md de 0 bytes deixado para trás fazia o próximo ligar dizer «anexado» a um arquivo
  que o usuário nem via (2026-11-30). Arquivo com texto do usuário nunca é apagado.
"""

import os
import re
from modulos.idioma import texto as texto_da_tela

_MARCADORES = re.compile(r'<!--\s*([\w-]+):inicio\s*-->.*?<!--\s*\1:fim\s*-->', re.S)


def _marcador_do_bloco(texto):
    """O nome do marcador do bloco (`mapa-do-codigo`), ou `None` se o texto não tem o par de marcadores."""
    achou = _MARCADORES.search(texto or '')
    return achou.group(1) if achou else None


def _padrao_do_bloco(nome):
    return re.compile(r'<!--\s*%s:inicio\s*-->.*?<!--\s*%s:fim\s*-->' % (re.escape(nome), re.escape(nome)), re.S)


def _ler(caminho):
    with open(caminho, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def _gravar(caminho, texto):
    with open(caminho, 'w', encoding='utf-8', newline='') as f:
        f.write(texto)


def _fim_de_linha(conteudo):
    return '\r\n' if '\r\n' in conteudo else '\n'


def _com_fim_de_linha(texto, eol):
    return texto.replace('\r\n', '\n').replace('\n', eol)


def arquivo_tem_bloco(raiz, nome_arquivo, texto_do_bloco):
    """O arquivo da raiz existe e já tem o par de marcadores deste bloco?"""
    nome = _marcador_do_bloco(texto_do_bloco)
    caminho = os.path.join(raiz, nome_arquivo)
    if not nome or not os.path.isfile(caminho):
        return False
    try:
        return bool(_padrao_do_bloco(nome).search(_ler(caminho)))
    except OSError:
        return False


def anexar_bloco(raiz, nome_arquivo, texto_do_bloco):
    """Soma o bloco ao arquivo. Devolve `'criado'`, `'anexado'` ou `'atualizado'`; levanta `ValueError` sem marcadores."""
    nome = _marcador_do_bloco(texto_do_bloco)
    if not nome:
        raise ValueError(texto_da_tela('backend.blocos.sem_marcadores'))
    bloco = texto_do_bloco.strip()
    caminho = os.path.join(raiz, nome_arquivo)
    if not os.path.isfile(caminho):
        os.makedirs(os.path.dirname(caminho) or raiz, exist_ok=True)
        _gravar(caminho, _com_fim_de_linha(bloco, '\n') + '\n')
        return 'criado'
    conteudo = _ler(caminho)
    eol = _fim_de_linha(conteudo)
    bloco = _com_fim_de_linha(bloco, eol)
    padrao = _padrao_do_bloco(nome)
    if padrao.search(conteudo):
        _gravar(caminho, padrao.sub(lambda _m: bloco, conteudo, count=1))
        return 'atualizado'
    ponte = '' if (not conteudo or conteudo.endswith(eol)) else eol
    _gravar(caminho, conteudo + ponte + eol + bloco + eol)
    return 'anexado'


def retirar_bloco(raiz, nome_arquivo, texto_do_bloco):
    """Tira só o bloco (e a linha em branco antes dele). `True` se havia bloco; apaga o arquivo só se ficou vazio."""
    nome = _marcador_do_bloco(texto_do_bloco)
    caminho = os.path.join(raiz, nome_arquivo)
    if not nome or not os.path.isfile(caminho):
        return False
    conteudo = _ler(caminho)
    achou = _padrao_do_bloco(nome).search(conteudo)
    if not achou:
        return False
    eol = _fim_de_linha(conteudo)
    antes, depois = conteudo[:achou.start()], conteudo[achou.end():]
    if depois.startswith(eol):
        depois = depois[len(eol):]
    if antes.endswith(eol + eol):
        antes = antes[:-len(eol)]
    resto = antes + depois
    if not resto.strip():
        os.remove(caminho)
        return True
    _gravar(caminho, resto)
    return True
