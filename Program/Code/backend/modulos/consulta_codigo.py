"""Aba Análise › Código: a casca que a ponte expõe (só LÊ).

Cada método público vira uma função do JavaScript, como nas outras consultas.
Devolve `{success, dados}` ou `{success: False, error}`, para a tela mostrar a
mensagem em vez de travar. As contas moram nas peças irmãs:
`consulta_codigo_dados` (leitura), `consulta_codigo_pasta` (pastas e ícones) e
`consulta_codigo_arquivo` (raio-x, texto e busca).
"""
from . import consulta_codigo_arquivo as arquivo_
from . import consulta_codigo_pasta as pasta_
from . import consulta_codigo_semantica as semantica_


def _responder(funcao, *args):
    try:
        return {'success': True, 'dados': funcao(*args)}
    except Exception as erro:  # a tela recebe a mensagem; nunca derruba o programa
        return {'success': False, 'error': str(erro) or erro.__class__.__name__}


class ConsultaCodigoMixin:

    def get_codigo_projeto(self, project_name, recarregar=False):
        """A árvore de arquivos do projeto e os ícones que ela usa."""
        return _responder(pasta_.montar_projeto, project_name, recarregar)

    def get_codigo_pasta(self, project_name, caminho):
        """O que há dentro de uma pasta: papel, arquivos com síntese, subpastas e números."""
        return _responder(pasta_.pasta, project_name, caminho)

    def get_codigo_raio_x(self, project_name, caminho):
        """O raio-x de um arquivo: Resumo, Pipeline, definições, disco, termos, usos e ligações."""
        return _responder(arquivo_.raio_x, project_name, caminho)

    def get_codigo_arquivo(self, project_name, caminho):
        """O texto de um arquivo do projeto, lido do disco."""
        return _responder(arquivo_.ler_arquivo, project_name, caminho)

    def get_codigo_semantico(self, project_name, termo):
        """Os arquivos e as pastas mais parecidos com o termo, pelo índice da Documentação."""
        return _responder(semantica_.buscar, self, project_name, termo)

    def get_codigo_buscar(self, project_name, termo):
        """As linhas do projeto que contêm o termo."""
        return _responder(arquivo_.buscar_conteudo, project_name, termo)
