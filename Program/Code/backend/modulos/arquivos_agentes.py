"""Os agentes da biblioteca para o popover de "＋ Terminal".

Até 2026-11-30 este arquivo também CRIAVA e EDITAVA agentes: o «＋ Novo agente»
de Arquivos › Agentes, com um editor do frontmatter (`name`, `description`,
`tools`, `model`) e o catálogo de ferramentas por assistente
(`catalogo_ferramentas_de_agente.py`). Saiu a pedido do usuário: o agente se
escreve por fora, como skill, comando, MCP, instrução base e hook — basta
copiar a pasta para a biblioteca e ele aparece na lista. Um editor só para um
tipo ficava velho a cada versão do assistente externo.

⛔ Não trazer o editor de volta sem conversar: a decisão está registrada em
`Saída das skills/Regras e instruções/`.
"""

import os


class ArquivosAgentesMixin:

    def agentes_para_o_terminal(self, project_name):
        """A lista que o popover de "＋ Terminal" da Oficina mostra.

        Numa ida só, como `carregar_agentes` já faz para os produtos: o popover
        abre no clique, e duas viagens de ponte aí são duas esperas visíveis.

        `ja_no_projeto` existe para a tela poder dizer o que vai acontecer antes
        de acontecer — escolher um agente que ainda não está ligado COPIA o `.md`
        para dentro do projeto, e isso é uma mudança em disco que o usuário
        merece ver vindo.

        ⚠️ E ELE PERGUNTA AO DISCO, NÃO À LISTA `activated`. Aqui se lia só o
        `activated` do `Workspace.json`, e o resultado era um agente que NUNCA
        mais era copiado: o popover via "já está no projeto", pulava o
        `activate_item` inteiro, e criava o nó — sem erro, sem aviso, sem log.
        O terminal então subia com `--agent` apontando para um arquivo que não
        existia, e o Claude Code recusava a sessão na abertura.

        O estado se cria sozinho e é permanente. O caminho mais fácil: ligar o
        agente com um assistente externo cujo `destino` de agentes é vazio
        (Codex, OpenCode e Gemini são assim de fábrica) — a cópia não
        acontece, mas `activate_item` grava em `activated` do mesmo jeito. Ao
        trocar depois para o Claude Code, nada reavalia. Foi assim que um
        projeto ficou com cinco agentes "ativados" e a `.claude/agents/` vazia.

        Duas verdades sobre a mesma coisa é o defeito que este projeto já
        catalogou em três lugares. A que vale é o disco: é ele que o assistente
        externo lê.
        """
        try:
            r = self.list_arquivos('agentes')
            if not r.get('success'):
                return r
            itens = []
            for it in r.get('items') or []:
                itens.append(dict(it, ja_no_projeto=self._ag_esta_no_projeto(
                    project_name, it['name'])))
            return {'success': True, 'itens': itens}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def _ag_esta_no_projeto(self, project_name, item_name):
        """O `.md` deste agente está mesmo na pasta de agentes do projeto?

        Devolve `False` em toda dúvida — projeto sem raiz, sem preset, preset
        cujo `destino` de agentes é vazio. É a resposta segura: no pior caso o
        programa copia de novo por cima de um arquivo que já estava certo, o
        que não custa nada. A resposta errada no outro sentido custa um
        terminal que não abre.
        """
        try:
            config = (self.load_workspace(project_name) or {}).get('config') or {}
            raiz = config.get('root_folder')
            if not raiz or not os.path.isdir(raiz):
                return False
            preset = self._assistente_externo(config.get('assistente_externo'))
            destino = ((preset or {}).get('categorias') or {}).get('agentes') or {}
            if not destino.get('destino'):
                # Assistente que não tem pasta de agentes: nada é copiado, e
                # dizer "já está lá" seria mentira das antigas.
                return False
            pasta = os.path.join(raiz, destino['destino'])
            src = self._arquivos_caminho_do_item('agentes', item_name)
            if not src:
                return False
            # Os mesmos nomes de arquivo que `_copiar_item_com_preset` grava —
            # e por isso a pergunta vem DELE, e não de uma segunda montagem de
            # nome aqui, que era como as duas versões divergiriam.
            nomes = [n for n, _ in self._arquivos_arquivos_do_item(src)]
            return bool(nomes) and all(
                os.path.isfile(os.path.join(pasta, n)) for n in nomes)
        except Exception:
            return False
