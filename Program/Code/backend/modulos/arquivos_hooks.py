"""Hooks: o que é um hook da biblioteca, e como ele entra (e sai) de um projeto.

Irmão de `arquivos_ativacao.py`, pela regra de sempre — cada arquivo responde
uma pergunta. Lá é *o que acontece ao clicar em ligar*, categoria por
categoria; aqui é *como um hook neutro vira o hook de UM assistente*, que é uma
tradução inteira e não cabia como mais um ramo de lá.

Um hook na biblioteca é uma PASTA com um `hook.json` neutro e os scripts que ele
roda ao lado:

    {"evento": "PostToolUse", "ferramentas": "Edit|Write",
     "comando": "formatar.sh", "tempo_limite": 30}

Ligar num projeto olha o DESTINO da categoria Hooks no assistente externo do
projeto, e a extensão dele diz o formato da escrita:

| Destino | Ligar faz | Desligar faz |
|---|---|---|
| `.json` (Claude Code, Cursor, Gemini) | copia os scripts e ACRESCENTA a entrada | tira só a entrada (pelo comando) e os scripts |
| `.toml` (Codex) | copia os scripts e acrescenta um bloco marcado | tira exatamente o bloco e os scripts |
| vazio (OpenCode) | nada — não tem arquivo de hook | — |

⛔ O Mapa do código NÃO TEM HOOK PRÓPRIO e não instala nenhum: ele funciona
inteiro pelo MCP. Esta categoria é só a biblioteca do usuário.

⚠️ NADA QUE JÁ ESTÁ NO ARQUIVO DE DESTINO SE APAGA. O `.claude/settings.json`
guarda permissões, modelo e outros hooks do usuário; ligar mescla, desligar tira
só a entrada cujo comando é exatamente o que a ligação escreveu.
"""

from .constantes import *
from .idioma import texto as texto_da_tela

try:
    import tomllib
except Exception:   # Python < 3.11: lê sem conferir
    tomllib = None


# Os momentos que o `hook.json` aceita, com o nome em palavras (o «quando
# roda» do cartão) e se o assistente pode RECUSAR o uso naquele momento.
HOOK_EVENTOS = {
    'PreToolUse':       ('antes de usar uma ferramenta', True),
    'PostToolUse':      ('depois de usar uma ferramenta', False),
    'Stop':             ('ao terminar a resposta', True),
    'Notification':     ('ao pedir atenção', False),
    'SessionStart':     ('ao abrir a sessão', False),
    'UserPromptSubmit': ('ao enviar uma mensagem', True),
}

# Como cada assistente chama cada momento. `None` = o assistente não tem esse
# momento: ligar ali fica desligado. Conferido nas documentações em 2026-11-29:
# Gemini CLI (geminicli.com/docs/hooks/reference) — BeforeAgent = depois de a
# pessoa enviar a mensagem, AfterAgent = fim do turno, Notification, SessionStart;
# Codex (developers.openai.com/codex/hooks) — UserPromptSubmit e SessionStart, sem
# notificação; Cursor (cursor.com/docs/hooks) — beforeSubmitPrompt e sessionStart,
# sem notificação.
# ⚠️ O Cursor tem DOIS «antes»: o de ler arquivo e o de rodar comando — quem
# escolhe é a lista de ferramentas (ver `_evento_no_dialeto`).
_HOOK_EVENTO_POR_DIALETO = {
    'claude': {e: e for e in HOOK_EVENTOS},
    'gemini': {'PreToolUse': 'BeforeTool', 'PostToolUse': 'AfterTool', 'Stop': 'AfterAgent',
               'SessionStart': 'SessionStart', 'Notification': 'Notification',
               'UserPromptSubmit': 'BeforeAgent'},
    'cursor': {'PreToolUse': 'beforeShellExecution', 'PostToolUse': 'afterFileEdit',
               'Stop': 'stop', 'SessionStart': 'sessionStart', 'Notification': None,
               'UserPromptSubmit': 'beforeSubmitPrompt'},
    'codex':  {'PreToolUse': 'PreToolUse', 'PostToolUse': 'PostToolUse', 'Stop': 'Stop',
               'SessionStart': 'SessionStart', 'Notification': None,
               'UserPromptSubmit': 'UserPromptSubmit'},
}

# Ferramentas de arquivo: com elas, o «antes» do Cursor é o de ler arquivo.
_HOOK_FERRAMENTAS_DE_ARQUIVO = ('read', 'edit', 'write', 'multiedit')

_HOOK_ARQUIVO = 'hook.json'

# O bloco TOML leva marcadores: é o que deixa o desligar tirar EXATAMENTE ele.
_HOOK_TOML_INICIO = '# >>> Mapa do código · hook: %s'
_HOOK_TOML_FIM = '# <<< Mapa do código · hook: %s'

_HOOK_SEM_ARQUIVO_OPENCODE = 'backend.arquivos.hooks.opencode_sem_arquivo'
# Chaves de `Idiomas/Textos/<língua>.json`.
_HOOK_SEM_ARQUIVO = 'backend.arquivos.hooks.sem_arquivo'
_HOOK_SEM_MOMENTO = 'backend.arquivos.hooks.sem_momento'


class ArquivosHooksMixin:

    # ── O item ─────────────────────────────────────────────────────────────

    def _hook_ler(self, item_path):
        """O `hook.json` do item, normalizado; {} se não há ou não abre."""
        try:
            with open(os.path.join(item_path, _HOOK_ARQUIVO), 'r', encoding='utf-8') as f:
                bruto = json.load(f)
        except Exception:
            return {}
        if not isinstance(bruto, dict):
            return {}
        limite = bruto.get('tempo_limite')
        return {
            'evento': str(bruto.get('evento') or '').strip(),
            'ferramentas': str(bruto.get('ferramentas') or '').strip(),
            'comando': str(bruto.get('comando') or '').strip(),
            'tempo_limite': limite if isinstance(limite, (int, float)) and limite > 0 else None,
        }

    @staticmethod
    def _hook_dialeto(destino):
        """Qual tradução vale para este arquivo de destino."""
        d = (destino or '').replace('\\', '/').lower()
        if d.endswith('.toml'):
            return 'codex'
        if 'cursor' in d:
            return 'cursor'
        if 'gemini' in d:
            return 'gemini'
        return 'claude'

    @staticmethod
    def _evento_no_dialeto(dialeto, hook):
        nome = _HOOK_EVENTO_POR_DIALETO.get(dialeto, {}).get(hook.get('evento'))
        if dialeto == 'cursor' and hook.get('evento') == 'PreToolUse':
            ferr = (hook.get('ferramentas') or '').lower()
            if any(f in ferr for f in _HOOK_FERRAMENTAS_DE_ARQUIVO):
                return 'beforeReadFile'
        return nome

    def _hook_impedimento(self, preset, hook):
        """(destino, dialeto, evento_la, erro) — `erro` vazio = pode ligar."""
        destino = self._categoria_do_assistente(preset, 'hooks')['destino'] if preset else ''
        if not destino:
            nome = (preset or {}).get('nome') or ''
            msg = _HOOK_SEM_ARQUIVO_OPENCODE if nome.lower().startswith('opencode') else _HOOK_SEM_ARQUIVO
            return '', '', None, texto_da_tela(msg)
        if not hook.get('evento') or hook['evento'] not in HOOK_EVENTOS:
            return destino, '', None, texto_da_tela('backend.arquivos.hooks.evento_invalido',
                                                     eventos=', '.join(HOOK_EVENTOS))
        if not hook.get('comando'):
            return destino, '', None, texto_da_tela('backend.arquivos.hooks.sem_comando')
        dialeto = self._hook_dialeto(destino)
        evento = self._evento_no_dialeto(dialeto, hook)
        if not evento:
            return destino, dialeto, None, texto_da_tela(_HOOK_SEM_MOMENTO)
        return destino, dialeto, evento, ''

    def _hook_dados_do_item(self, item_path):
        """O que o cartão de um hook mostra além do genérico: o hook.json lido,
        o momento em palavras, e o quadro «Em cada assistente»."""
        hook = self._hook_ler(item_path)
        quando, bloqueia = HOOK_EVENTOS.get(hook.get('evento'), ('', False))
        if quando:
            quando = texto_da_tela('arquivos.hooks.momento.' + hook['evento'])
        linhas = []
        for preset in self._lista_de_assistentes():
            destino, _dialeto, evento, erro = self._hook_impedimento(preset, hook)
            linhas.append({'assistente': preset.get('nome', ''), 'destino': destino,
                           'evento': evento or '', 'erro': erro})
        return {'hook': hook, 'quando': quando, 'bloqueia': bloqueia,
                'em_cada_assistente': linhas}

    def _hook_garantir_json(self, item_path):
        """Item novo sem `hook.json`: nasce o esqueleto, para o usuário completar."""
        alvo = os.path.join(item_path, _HOOK_ARQUIVO)
        if os.path.isfile(alvo):
            return
        with open(alvo, 'w', encoding='utf-8') as f:
            json.dump({'evento': 'PostToolUse', 'ferramentas': '', 'comando': '',
                       'tempo_limite': 30}, f, ensure_ascii=False, indent=2)

    # ── Ligar e desligar ───────────────────────────────────────────────────

    def _hook_pasta_dos_scripts(self, root_folder, destino, item_name):
        """`<pasta do assistente>/hooks/<nome do hook>/`, relativa e absoluta."""
        base = os.path.dirname(destino.replace('\\', '/').strip('/'))
        rel = '/'.join(p for p in (base, 'hooks', item_name.rsplit('/', 1)[-1]) if p)
        return rel, os.path.abspath(os.path.join(root_folder, rel.replace('/', os.sep)))

    def _hook_scripts(self, src):
        return [(n, p) for n, p in self._arquivos_arquivos_do_item(src)
                if n != _HOOK_ARQUIVO and n.lower() not in self._ARQUIVOS_DESC_FILES]

    def _hook_comando(self, hook, scripts, rel_scripts):
        """O comando como vai no arquivo: cada script citado ganha o caminho da
        cópia (o assistente roda o hook a partir da raiz do projeto). É também
        a IDENTIDADE da entrada — o desligar a reconhece por ele."""
        # Sempre ENTRE ASPAS: o nome do hook vira pasta, e costuma ter espaço
        # («Formatar ao salvar»). Aspas que o usuário já tinha posto são trocadas.
        comando = hook['comando']
        for nome, _p in scripts:
            comando = re.sub(r'(["\']?)(?<![\w./\\-])%s(?![\w.-])\1' % re.escape(nome),
                             lambda _m, n=nome: '"%s/%s"' % (rel_scripts, n), comando)
        return comando

    def _hook_ja_ligado(self, root_folder, assistente, item_name):
        """O hook já está no arquivo do assistente? True / False / None (não dá para saber)."""
        src = self._arquivos_caminho_do_item('hooks', item_name)
        if not src or not assistente:
            return None
        hook = self._hook_ler(src)
        destino, dialeto, _evento, erro = self._hook_impedimento(assistente, hook)
        if erro or self._erro_de_caminho(destino, 'Destino de Hooks'):
            return None
        arquivo = os.path.abspath(os.path.join(root_folder, destino.replace('/', os.sep)))
        if not os.path.isfile(arquivo):
            return False
        with open(arquivo, 'r', encoding='utf-8') as f:
            texto = f.read()
        if dialeto == 'codex':
            return (_HOOK_TOML_INICIO % item_name) in texto
        rel_scripts, _p = self._hook_pasta_dos_scripts(root_folder, destino, item_name)
        comando = self._hook_comando(hook, self._hook_scripts(src), rel_scripts)
        return json.dumps(comando, ensure_ascii=False) in texto

    def _ligar_hook(self, config, item_name, src, assistente=None):
        """Liga no assistente da aba Arquivos; o Preparar passa o do início rápido em `assistente`."""
        root_folder = config.get('root_folder')
        if not root_folder or not os.path.isdir(root_folder):
            return {'success': False, 'error': texto_da_tela('backend.comum.configure_pasta_raiz_projeto_na')}
        preset = assistente or self._assistente_externo(config.get('assistente_externo'))
        if not preset:
            return {'success': False, 'error': texto_da_tela('backend.arquivos.hooks.nenhum_assistente_externo_configurado')}
        hook = self._hook_ler(src)
        destino, dialeto, evento, erro = self._hook_impedimento(preset, hook)
        if erro:
            return {'success': False, 'error': erro}
        if self._erro_de_caminho(destino, 'Destino de Hooks'):
            return {'success': False, 'error': self._erro_de_caminho(destino, 'Destino de Hooks')}
        arquivo = os.path.abspath(os.path.join(root_folder, destino.replace('/', os.sep)))
        rel_scripts, pasta_scripts = self._hook_pasta_dos_scripts(root_folder, destino, item_name)
        scripts = self._hook_scripts(src)
        comando = self._hook_comando(hook, scripts, rel_scripts)
        try:
            if scripts:
                os.makedirs(pasta_scripts, exist_ok=True)
                for nome, caminho in scripts:
                    shutil.copy2(caminho, os.path.join(pasta_scripts, nome))
            os.makedirs(os.path.dirname(arquivo), exist_ok=True)
            if dialeto == 'codex':
                self._hook_toml_acrescentar(arquivo, item_name, evento, hook, comando)
            else:
                self._hook_json_acrescentar(arquivo, dialeto, evento, hook, comando)
        except (OSError, ValueError) as e:
            return {'success': False, 'error': texto_da_tela('backend.arquivos.hooks.nao_ligou', destino=destino, erro=e)}
        return {'success': True, 'message': texto_da_tela('backend.arquivos.hooks.ligado', nome=item_name,
                                                          destino=destino, evento=evento)}

    def _desligar_hook(self, config, item_name, src):
        root_folder = config.get('root_folder')
        preset = self._assistente_externo(config.get('assistente_externo'))
        if not (root_folder and os.path.isdir(root_folder) and preset):
            return
        hook = self._hook_ler(src) if src else {}
        destino = self._categoria_do_assistente(preset, 'hooks')['destino']
        if not destino or self._erro_de_caminho(destino, 'Destino de Hooks'):
            return
        arquivo = os.path.abspath(os.path.join(root_folder, destino.replace('/', os.sep)))
        rel_scripts, pasta_scripts = self._hook_pasta_dos_scripts(root_folder, destino, item_name)
        try:
            if self._hook_dialeto(destino) == 'codex':
                self._hook_toml_retirar(arquivo, item_name)
            elif hook.get('comando'):
                comando = self._hook_comando(hook, self._hook_scripts(src), rel_scripts)
                self._hook_json_retirar(arquivo, comando)
        except (OSError, ValueError):
            pass
        raiz = os.path.abspath(root_folder)
        if pasta_scripts.startswith(raiz + os.sep) and os.path.isdir(pasta_scripts):
            shutil.rmtree(pasta_scripts, ignore_errors=True)

    # ── JSON (Claude Code, Gemini, Cursor) ─────────────────────────────────

    @staticmethod
    def _hook_json_ler(arquivo):
        if not os.path.isfile(arquivo):
            return {}
        with open(arquivo, 'r', encoding='utf-8') as f:
            texto = f.read()
        if not texto.strip():
            return {}
        dados = json.loads(texto)   # inválido levanta: melhor recusar que sobrescrever
        if not isinstance(dados, dict):
            raise ValueError(texto_da_tela('backend.arquivos.hooks.nao_e_objeto_json'))
        return dados

    @staticmethod
    def _hook_json_gravar(arquivo, dados):
        with open(arquivo, 'w', encoding='utf-8') as f:
            json.dump(dados, f, ensure_ascii=False, indent=2)
            f.write('\n')

    def _hook_json_acrescentar(self, arquivo, dialeto, evento, hook, comando):
        dados = self._hook_json_ler(arquivo)
        if dialeto == 'cursor':
            dados.setdefault('version', 1)
            lista = dados.setdefault('hooks', {}).setdefault(evento, [])
            if not any(isinstance(e, dict) and e.get('command') == comando for e in lista):
                lista.append({'command': comando})
        else:
            limite = hook.get('tempo_limite')
            interno = {'type': 'command', 'command': comando}
            if limite:
                # ⚠️ O Gemini CLI mede o tempo-limite em MILISSEGUNDOS; o Claude
                # Code, em segundos. O `hook.json` neutro guarda segundos.
                interno['timeout'] = int(limite * 1000) if dialeto == 'gemini' else limite
            entrada = {'hooks': [interno]}
            if hook.get('ferramentas'):
                entrada = {'matcher': hook['ferramentas'], 'hooks': [interno]}
            lista = dados.setdefault('hooks', {}).setdefault(evento, [])
            ja = any(isinstance(e, dict) and any(isinstance(h, dict) and h.get('command') == comando
                                                 for h in (e.get('hooks') or []))
                     for e in lista)
            if not ja:
                lista.append(entrada)
        self._hook_json_gravar(arquivo, dados)

    def _hook_json_retirar(self, arquivo, comando):
        if not os.path.isfile(arquivo):
            return
        dados = self._hook_json_ler(arquivo)
        hooks = dados.get('hooks')
        if not isinstance(hooks, dict):
            return
        mudou = False
        for evento in list(hooks):
            lista = hooks[evento]
            if not isinstance(lista, list):
                continue
            nova = []
            for e in lista:
                if not isinstance(e, dict):
                    nova.append(e)
                    continue
                if e.get('command') == comando:          # forma do Cursor
                    mudou = True
                    continue
                internos = e.get('hooks')
                if isinstance(internos, list):
                    sobra = [h for h in internos if not (isinstance(h, dict) and h.get('command') == comando)]
                    if len(sobra) != len(internos):
                        mudou = True
                        if not sobra:
                            continue
                        e = dict(e, hooks=sobra)
                nova.append(e)
            if nova:
                hooks[evento] = nova
            else:
                del hooks[evento]
        if not mudou:
            return
        if not hooks:
            del dados['hooks']
        self._hook_json_gravar(arquivo, dados)

    # ── TOML (Codex) ───────────────────────────────────────────────────────
    # O Python 3.11 só LÊ TOML (`tomllib`): a escrita é acrescentar o bloco como
    # texto, e o resultado é relido para conferir antes de gravar.

    @staticmethod
    def _toml_texto(valor):
        return '"%s"' % str(valor).replace('\\', '\\\\').replace('"', '\\"')

    def _hook_toml_bloco(self, item_name, evento, hook, comando):
        linhas = [_HOOK_TOML_INICIO % item_name, '[[hooks.%s]]' % evento]
        if hook.get('ferramentas'):
            linhas.append('matcher = %s' % self._toml_texto(hook['ferramentas']))
        linhas.append('command = %s' % self._toml_texto(comando))
        linhas.append(_HOOK_TOML_FIM % item_name)
        return '\n'.join(linhas) + '\n'

    @staticmethod
    def _toml_conferir(texto):
        if tomllib is not None:
            tomllib.loads(texto)   # levanta se o resultado não for TOML válido

    def _hook_toml_acrescentar(self, arquivo, item_name, evento, hook, comando):
        atual = ''
        if os.path.isfile(arquivo):
            with open(arquivo, 'r', encoding='utf-8') as f:
                atual = f.read()
        if (_HOOK_TOML_INICIO % item_name) in atual:
            atual = self._toml_sem_bloco(atual, item_name)
        if atual and not atual.endswith('\n'):
            atual += '\n'
        novo = atual + ('\n' if atual.strip() else '') + self._hook_toml_bloco(item_name, evento, hook, comando)
        self._toml_conferir(novo)
        with open(arquivo, 'w', encoding='utf-8') as f:
            f.write(novo)

    @staticmethod
    def _toml_sem_bloco(texto, item_name):
        inicio, fim = _HOOK_TOML_INICIO % item_name, _HOOK_TOML_FIM % item_name
        saida, dentro = [], False
        for linha in texto.splitlines(keepends=True):
            if linha.rstrip('\r\n') == inicio:
                dentro = True
                continue
            if dentro:
                if linha.rstrip('\r\n') == fim:
                    dentro = False
                continue
            saida.append(linha)
        return ''.join(saida).rstrip('\n') + ('\n' if ''.join(saida).strip() else '')

    def _hook_toml_retirar(self, arquivo, item_name):
        if not os.path.isfile(arquivo):
            return
        with open(arquivo, 'r', encoding='utf-8') as f:
            atual = f.read()
        if (_HOOK_TOML_INICIO % item_name) not in atual:
            return
        with open(arquivo, 'w', encoding='utf-8') as f:
            f.write(self._toml_sem_bloco(atual, item_name))
