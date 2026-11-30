from .constantes import *
from modulos.ignorados import esta_ignorado as _esta_ignorado
from modulos.treesitter import EXT_LANG, make_parser, tree_sitter_instalado, extrair_erros_de_sintaxe
from modulos.analise_io import extrair_por_arvore, extrair_por_regex
from modulos.linguagens import nome_da_linguagem, e_linguagem
from modulos.analise_imports import imports_sem_uso, lidos_por_estrela
from modulos.treesitter import IO_CHAMADAS
from .idioma import texto as texto_da_tela


class AnaliseMixin:

    # ── Tree-sitter: análise semântica ────────────────────────────────────────
    def parse_treesitter(self, project_name):
        if not tree_sitter_instalado():
            return {'success': False, 'error': texto_da_tela('backend.comum.tree_sitter_nao_instalado'), 'files': []}

        workspace = self.load_workspace(project_name)
        if not workspace['success']:
            return {'success': False, 'error': texto_da_tela('backend.comum.workspace_nao_carregado'), 'files': []}
        config = workspace['config']
        folders = config.get('working_folders', [])
        ignore_list = config.get('ignore_list', [])
        if not folders:
            return {'success': True, 'files': []}

        def esta_ignorado(path):
            return _esta_ignorado(path, ignore_list)

        # `EXT_LANG` e `make_parser` moram em `modulos/treesitter.py`: a rotina
        # Comentários precisa dos mesmos dois, e duas cópias divergem no primeiro
        # dia em que alguém acrescentar uma linguagem só de um lado.

        TYPE_MAP = {
            'Python':     {'class_definition': 'class', 'function_definition': 'function'},
            'JavaScript': {'class_declaration': 'class', 'function_declaration': 'function', 'method_definition': 'method'},
            'TypeScript': {'class_declaration': 'class', 'function_declaration': 'function', 'method_definition': 'method'},
            'C#':         {'class_declaration': 'class', 'method_declaration': 'method', 'interface_declaration': 'interface'},
            'Java':       {'class_declaration': 'class', 'method_declaration': 'method', 'interface_declaration': 'interface'},
            'Go':         {'function_declaration': 'function', 'method_declaration': 'method', 'type_spec': 'type'},
            'Rust':       {'struct_item': 'struct', 'function_item': 'function', 'impl_item': 'impl', 'enum_item': 'enum'},
            'C':          {'function_definition': 'function', 'struct_specifier': 'struct'},
            'C++':        {'class_specifier': 'class', 'function_definition': 'function', 'struct_specifier': 'struct'},
        }

        NAME_TYPES = {'identifier', 'type_identifier', 'name', 'field_identifier'}

        def extract_symbols(root, lang_name):
            wanted = TYPE_MAP.get(lang_name, {})
            symbols = []
            def walk(node):
                if node.type in wanted:
                    for child in node.children:
                        if child.type in NAME_TYPES:
                            try:
                                name = child.text.decode('utf-8', errors='replace')
                                symbols.append({'type': wanted[node.type], 'name': name, 'line': node.start_point[0] + 1})
                            except Exception:
                                pass
                            break
                for child in node.children:
                    walk(child)
            walk(root)
            return symbols

        # As constantes e variáveis vêm da lista à parte do Índice do código (D29,
        # D131): a passada daqui só lê símbolos. Chave normalizada, porque o caminho
        # do índice e o desta varredura podem diferir só na caixa ou na barra.
        extra_do_indice = {os.path.normcase(os.path.normpath(k)): v
                           for k, v in (self._ic_extra(project_name) or {}).items()}

        parser_cache = {}
        result_files = []
        MAX_SIZE = 500 * 1024
        context_descs = self._build_context_descs(config.get('context_items', []))

        for folder in folders:
            if not os.path.isdir(folder): continue
            for root, dirs, files in os.walk(folder):
                if esta_ignorado(root): dirs.clear(); continue
                dirs[:] = [d for d in dirs if not esta_ignorado(os.path.join(root, d))]
                for fname in sorted(files):
                    fpath = os.path.join(root, fname)
                    if esta_ignorado(fpath): continue
                    if self._get_ctx_desc(fpath, context_descs) is not None: continue
                    ext = os.path.splitext(fname)[1].lower()
                    lang = EXT_LANG.get(ext)
                    if not lang: continue
                    try:
                        if os.path.getsize(fpath) > MAX_SIZE: continue
                    except OSError:
                        continue
                    if lang not in parser_cache:
                        parser_cache[lang] = make_parser(lang)
                    parser = parser_cache.get(lang)
                    if not parser: continue
                    try:
                        with open(fpath, 'rb') as f:
                            content = f.read()
                        tree = parser.parse(content)
                        symbols = extract_symbols(tree.root_node, lang)
                        bloco = extra_do_indice.get(os.path.normcase(os.path.normpath(fpath)))
                        for d in (bloco or {}).get('definicoes') or []:
                            symbols.append({'type': d['tipo'], 'name': d['nome'], 'line': d['linha']})
                        symbols.sort(key=lambda x: x['line'])
                        result_files.append({
                            'path': fpath,
                            'relative': os.path.relpath(fpath, folder),
                            'folder': folder,
                            'language': lang,
                            'symbols': symbols,
                        })
                    except Exception:
                        pass

        return {'success': True, 'files': result_files, 'sem_extra': not extra_do_indice}

    # ── Busca literal no conteúdo dos arquivos do projeto ─────────────────────
    # Serve a barra de busca das três telas de árvore da aba Análise (Mapa de
    # I/O, Relações, Tree-sitter) no modo "Por conteúdo". Devolve só CAMINHOS:
    # quem filtra a árvore é o frontend, que já tem os caminhos desenhados.
    #
    # Os caminhos saem no mesmo formato que as três telas usam como chave —
    # `<último segmento da pasta de trabalho>/<caminho relativo>` (ver
    # `_mioChave` em mapaio.js). Devolver mais do que a árvore mostra é
    # inofensivo: caminho que não existe na árvore não casa com linha nenhuma.
    #
    # ⚠️ NÃO há lista de extensões aqui, e isso é deliberado. O projeto já tem
    # três listas que se parecem e não podem ser unificadas (`CODE_EXTS` em
    # `scan_file_io`, `TEXT_EXTS` em `indexacao.py`, `_COB_EXT_GRAFO` em
    # `cobertura.py`), cada uma respondendo a uma pergunta diferente. A pergunta
    # daqui é a mais simples de todas — "dá para ler isto como texto?" — e ela
    # se responde OLHANDO o arquivo: um byte 0x00 nos primeiros 4 KB significa
    # binário. Uma quarta lista para manter seria só mais uma para esquecer de
    # atualizar.
    def search_code_content(self, project_name, query, max_results=1000):
        """Caminhos dos arquivos de trabalho que contêm `query` (busca literal)."""
        try:
            termo = (query or '').strip()
            if not termo:
                return {'success': True, 'paths': [], 'truncated': False}

            workspace = self.load_workspace(project_name)
            if not workspace['success']:
                return {'success': False, 'error': texto_da_tela('backend.comum.workspace_nao_carregado'), 'paths': []}
            config = workspace['config']
            folders = config.get('working_folders', [])
            ignore_list = config.get('ignore_list', [])
            if not folders:
                return {'success': True, 'paths': [], 'truncated': False}

            alvo = termo.lower()
            MAX_SIZE = 2 * 1024 * 1024
            paths = []
            truncated = False

            for folder in folders:
                if not os.path.isdir(folder):
                    continue
                raiz = os.path.basename(os.path.normpath(folder))
                for root, dirs, files in os.walk(folder):
                    if _esta_ignorado(root, ignore_list):
                        dirs.clear()
                        continue
                    dirs[:] = [d for d in dirs
                               if not _esta_ignorado(os.path.join(root, d), ignore_list)]
                    for fname in sorted(files):
                        if len(paths) >= max_results:
                            truncated = True
                            break
                        fpath = os.path.join(root, fname)
                        if _esta_ignorado(fpath, ignore_list):
                            continue
                        try:
                            if os.path.getsize(fpath) > MAX_SIZE:
                                continue
                            with open(fpath, 'rb') as f:
                                cabeca = f.read(4096)
                                if 0 in cabeca:   # um byte 0x00 nos primeiros 4 KB = binario
                                    continue
                                conteudo = cabeca + f.read()
                        except Exception:
                            continue
                        texto = conteudo.decode('utf-8', errors='replace')
                        if alvo not in texto.lower():
                            continue
                        rel = os.path.relpath(fpath, folder).replace(os.sep, '/')
                        paths.append(f'{raiz}/{rel}' if raiz else rel)
                    if truncated:
                        break
                if truncated:
                    break

            return {'success': True, 'paths': paths, 'truncated': truncated}
        except Exception as e:
            return {'success': False, 'error': str(e), 'paths': []}

    def get_file_lines(self, path, line, context=5):
        try:
            with open(path, 'r', encoding='utf-8', errors='replace') as f:
                all_lines = f.readlines()
            start = max(0, line - 1 - context)
            end   = min(len(all_lines), line + context)
            return {
                'success': True,
                'lines': [
                    {'n': i + 1, 'text': all_lines[i].rstrip('\n\r'), 'highlight': i + 1 == line}
                    for i in range(start, end)
                ],
                'total': len(all_lines),
            }
        except Exception as e:
            return {'success': False, 'error': str(e), 'lines': []}

    def scan_file_io(self, project_name):
        """As operações de disco de cada arquivo do projeto — o Mapa de I/O.

        Este método é só a VARREDURA: decide quais arquivos entram e qual motor
        lê cada um. Quem olha dentro do arquivo é `modulos/analise_io.py`.

        ⚠️ Duas coisas aqui NÃO são detalhe de implementação — são contrato com
        o usuário, e quebrá-las é regressão silenciosa (nenhum teste cobre):

        1. A varredura parte de `working_folders` e SÓ dela. Nada fora da pasta
           de trabalho entra — nem a raiz do projeto, nem o arquivo principal.
           É por isso que a pasta de trabalho existe.
        2. A lista Remover (`ignore_list`) é respeitada em três pontos: a pasta,
           as subpastas e o arquivo.

        E uma que NÃO existe de propósito: "Contexto sem leitura"
        (`context_items`) não filtra nada aqui. Aquilo diz o que a IA não deve
        ler; o Mapa de I/O é análise do código, não leitura para o modelo.
        `parse_treesitter`, logo acima neste arquivo, TEM esse filtro — não
        copie de lá sem perceber a diferença.

        ⚠️ Desde a Fase 04 a varredura LÊ O GRAVADO: as operações de cada arquivo
        vêm da lista à parte que a rotina Índice do código escreveu
        (`extra.arquivos[caminho].operacoes_disco`), sem abrir o arquivo (D94,
        D114). Só o arquivo que o índice não tem (linguagem fora do índice, como
        `.rb`/`.php`/`.swift`/`.kt`, ou índice que ainda não rodou) é calculado
        na hora, pelo motor de sempre — e a resposta diz isso em `fonte`.
        """
        workspace = self.load_workspace(project_name)
        if not workspace['success']:
            return {'success': False, 'error': texto_da_tela('backend.comum.workspace_nao_carregado'), 'files': []}
        config = workspace['config']
        folders = config.get('working_folders', [])
        ignore_list = config.get('ignore_list', [])
        if not folders:
            return {'success': True, 'files': [], 'total_files': 0, 'files_with_io': 0}

        def esta_ignorado(path):
            return _esta_ignorado(path, ignore_list)

        # "Isto conta como arquivo de código?" — a pergunta da ESTATÍSTICA.
        # Inclui .rb/.php/.swift porque Ruby, PHP e Swift são código mesmo que
        # o Grafo de Imports não saiba parseá-los; exclui .html/.css porque a
        # fronteira aqui é código × marcação, não texto × binário.
        # ⚠️ NÃO UNIFICAR com `_COB_EXT_GRAFO` (cobertura.py) nem com
        # `TEXT_EXTS` (indexacao.py): a diferença é deliberada. O quadro
        # completo está no comentário de `cobertura.py::_COB_EXT_GRAFO`.
        #
        # ⚠️ E NÃO TROCAR por `EXT_LANG`: são coisas diferentes de propósito.
        # `CODE_EXTS` decide o que ENTRA na varredura; `EXT_LANG` decide COMO o
        # que entrou é lido. `EXT_LANG` tem `.html` e `.css`, que não são código
        # para esta tela; `CODE_EXTS` tem `.rb`/`.php`/`.swift`, que não têm
        # gramática instalada e caem no motor de regex.
        CODE_EXTS = {
            '.py','.pyw','.js','.jsx','.ts','.tsx','.mts','.cts','.cs','.java','.go',
            '.rs','.c','.cpp','.cc','.h','.hpp','.rb','.php','.swift',
            '.kt','.kts','.ps1','.lua','.sh',
        }
        EXT_SKIP = {'.pyc', '.pyo', '.min.js', '.map'}

        parser_cache = {}
        result_files = []
        total_files = 0
        MAX_SIZE = 500 * 1024
        gravado = self._ic_extra(project_name)   # {caminho absoluto: bloco do Índice}
        na_hora = 0
        cobertura = {}                            # linguagem → contagens

        def somar_cobertura(lang_nome, entries):
            c = cobertura.setdefault(lang_nome, {
                'arquivos': 0, 'operacoes': 0, 'com_caminho_direto': 0,
                'tem_tabela': lang_nome in IO_CHAMADAS})
            c['arquivos'] += 1
            c['operacoes'] += len(entries)
            c['com_caminho_direto'] += sum(1 for e in entries if e.get('caminho_direto') is True)

        for folder in folders:
            if not os.path.isdir(folder): continue
            for root, dirs, files in os.walk(folder):
                if esta_ignorado(root): dirs.clear(); continue
                dirs[:] = [d for d in dirs if not esta_ignorado(os.path.join(root, d))]
                for fname in sorted(files):
                    fpath = os.path.join(root, fname)
                    if esta_ignorado(fpath): continue
                    ext = os.path.splitext(fname)[1].lower()
                    if ext not in CODE_EXTS or ext in EXT_SKIP: continue
                    try:
                        if os.path.getsize(fpath) > MAX_SIZE: continue
                    except OSError:
                        continue
                    total_files += 1
                    lang_nome = EXT_LANG.get(ext) or nome_da_linguagem(ext) or ext
                    bloco = gravado.get(fpath)
                    if bloco is not None and 'operacoes_disco' in bloco:
                        entries = [{'type': o['tipo'], 'line': o['linha'],
                                    'call': (o.get('trecho') or '')[:120], 'alvo': o['alvo'],
                                    'chamada': o.get('chamada', ''), 'destino': o.get('destino', ''),
                                    'caminho_direto': o.get('caminho_direto'),
                                    'via': o.get('via') or [], 'trecho': o.get('trecho', '')}
                                   for o in bloco['operacoes_disco']]
                        somar_cobertura(lang_nome, entries)
                        if entries:
                            result_files.append({
                                'path': fpath, 'relative': os.path.relpath(fpath, folder),
                                'folder': folder, 'io_count': len(entries), 'entries': entries,
                            })
                        continue
                    na_hora += 1
                    try:
                        with open(fpath, 'rb') as f:
                            bruto = f.read()
                    except Exception:
                        continue

                    # Motor principal: a gramática da linguagem. Cai no regex
                    # quando não há gramática (.rb/.php/.swift), quando o
                    # binding não está instalado nesta máquina, ou quando a
                    # árvore não montou — nunca some com o arquivo.
                    #
                    # ⚠️ `None` é "não consegui ler"; lista vazia é "li e não há
                    # I/O aqui". Só o `None` cai no regex. Tratar os dois igual
                    # faz todo arquivo sem I/O ser reescaneado pelo motor antigo,
                    # que inventa operações a partir de `open(` escrito dentro
                    # de comentário ou docstring.
                    lang = EXT_LANG.get(ext)
                    entries = None
                    if lang:
                        if lang not in parser_cache:
                            parser_cache[lang] = make_parser(lang)
                        parser = parser_cache.get(lang)
                        if parser is not None:
                            entries = extrair_por_arvore(bruto, parser, lang)
                    if entries is None:
                        texto = bruto.decode('utf-8', errors='replace')
                        entries = extrair_por_regex(texto.splitlines())

                    somar_cobertura(lang_nome, entries)
                    if entries:
                        result_files.append({
                            'path':     fpath,
                            'relative': os.path.relpath(fpath, folder),
                            'folder':   folder,
                            'io_count': len(entries),
                            'entries':  entries,
                        })

        result_files.sort(key=lambda f: f['path'])
        return {
            'success':        True,
            'files':          result_files,
            'total_files':    total_files,
            'files_with_io':  len(result_files),
            # «gravado»: veio da rotina Índice do código; «na hora»: o índice ainda
            # não gravou nada (a tela avisa) ou nenhum arquivo estava nele.
            'fonte':          'na hora' if na_hora == total_files else 'gravado',
            'calculados_na_hora': na_hora,
            'cobertura':      cobertura,
        }

    def run_diagnostics(self, project_name):
        """Verificação (era o LSP): os trechos que a sintaxe não fecha — parêntese
        faltando, bloco quebrado —, achados pela árvore do Tree-sitter em TODAS as
        linguagens que o programa lê (D120, D121), e o «import sem uso» (D45b, discussão
        «Melhorias gerais do programa»), lido do que o Índice de Identificadores e o Grafo de
        imports já guardam. O que não foi verificado volta em `nao_verificados`.

        Na prática o «import sem uso» sai da MESMA árvore que acha a sintaxe
        (`analise_imports.py`): nenhuma rotina grava o nome trazido por cada import com a
        linha dele. Os limites da regra estão escritos lá.
        """
        if not tree_sitter_instalado():
            return {'success': False, 'error': texto_da_tela('backend.comum.tree_sitter_nao_instalado'), 'diagnostics': []}
        workspace = self.load_workspace(project_name)
        if not workspace['success']:
            return {'success': False, 'error': texto_da_tela('backend.comum.workspace_nao_carregado'), 'diagnostics': []}
        config      = workspace['config']
        folders     = config.get('working_folders', [])
        ignore_list = config.get('ignore_list', [])
        vazio = {'arquivos': 0, 'com_erro': 0, 'erros': 0, 'linguagens': [],
                 'verificados': 0, 'total': 0, 'imports_sem_uso': 0, 'nao_verificados': 0}
        if not folders:
            return {'success': True, 'diagnostics': [], 'nao_verificados': [], 'summary': vazio}

        MAX_SIZE = 500 * 1024
        context_descs = self._build_context_descs(config.get('context_items', []))
        parser_cache = {}
        diagnostics = []
        arquivos = 0
        com_erro = set()
        linguagens = set()
        nao_verificados = []     # {file, motivo, language} — antes sumiam em silêncio
        estrela = set()          # módulos lidos com `from x import *` (reexportam)
        e_codigo = {}            # extensão → é linguagem? (lido uma vez por extensão)

        for folder in folders:
            if not os.path.isdir(folder): continue
            for root, dirs, files in os.walk(folder):
                if _esta_ignorado(root, ignore_list): dirs.clear(); continue
                dirs[:] = [d for d in dirs if not _esta_ignorado(os.path.join(root, d), ignore_list)]
                for fname in sorted(files):
                    fpath = os.path.join(root, fname)
                    if _esta_ignorado(fpath, ignore_list): continue
                    if self._get_ctx_desc(fpath, context_descs) is not None: continue
                    ext = os.path.splitext(fname)[1].lower()
                    lang = EXT_LANG.get(ext)
                    if ext not in e_codigo:
                        e_codigo[ext] = bool(lang) or e_linguagem(ext)
                    if not e_codigo[ext]: continue
                    lang_nome = lang or nome_da_linguagem(ext) or ext
                    if not lang:
                        nao_verificados.append({'file': fpath, 'language': lang_nome,
                                                'motivo': texto_da_tela('backend.analise.sem_gramatica', ext=ext)})
                        continue
                    try:
                        tamanho = os.path.getsize(fpath)
                    except OSError:
                        nao_verificados.append({'file': fpath, 'language': lang_nome,
                                                'motivo': texto_da_tela('backend.analise.nao_deu_para_ler_arquivo')})
                        continue
                    if tamanho > MAX_SIZE:
                        nao_verificados.append({'file': fpath, 'language': lang_nome,
                                                'motivo': texto_da_tela('backend.analise.maior_que_500kb', tamanho=_tamanho_legivel(tamanho))})
                        continue
                    if lang not in parser_cache:
                        parser_cache[lang] = make_parser(lang)
                    parser = parser_cache.get(lang)
                    if not parser:
                        nao_verificados.append({'file': fpath, 'language': lang_nome,
                                                'motivo': texto_da_tela('backend.analise.sem_gramatica', ext=ext)})
                        continue
                    try:
                        with open(fpath, 'rb') as f:
                            bruto = f.read()
                        bruto.decode('utf-8')
                        arvore = parser.parse(bruto)
                        achados = extrair_erros_de_sintaxe(arvore)
                    except Exception:
                        nao_verificados.append({'file': fpath, 'language': lang_nome,
                                                'motivo': texto_da_tela('backend.analise.nao_deu_para_ler_arquivo_2')})
                        continue
                    arquivos += 1
                    try:
                        sem_uso = imports_sem_uso(arvore, lang, fpath,
                                                  bruto.decode('utf-8').splitlines())
                    except Exception:
                        sem_uso = []
                    estrela |= lidos_por_estrela(arvore, lang)
                    for imp in sem_uso:
                        diagnostics.append({'file': fpath, 'line': imp['linha'], 'column': imp['coluna'],
                                            'severity': 'warning', 'code': 'import',
                                            'message': texto_da_tela('backend.analise.import_sem_uso', nome=imp['nome']),
                                            'language': lang})
                    for e in achados:
                        com_erro.add(fpath)
                        linguagens.add(lang)
                        mensagem = ('Falta «%s»' % e['esperado'] if e['tipo'] == 'faltando'
                                    else 'Trecho que a sintaxe não reconhece: «%s»' % e['trecho'])
                        diagnostics.append({'file': fpath, 'line': e['linha'], 'column': e['coluna'],
                                            'severity': 'error', 'code': 'sintaxe',
                                            'message': mensagem, 'language': lang})
        # Import de um módulo que outro lê com `from x import *` é reexportação: sai.
        diagnostics = [d for d in diagnostics if not (
            d['code'] == 'import' and os.path.splitext(os.path.basename(d['file']))[0] in estrela)]
        for d in diagnostics:
            if d['code'] == 'import':
                linguagens.add(d['language'])
        n_imports = sum(1 for d in diagnostics if d['code'] == 'import')
        n_sintaxe = sum(1 for d in diagnostics if d['code'] == 'sintaxe')
        return {'success': True, 'diagnostics': diagnostics, 'nao_verificados': nao_verificados,
                'summary': {'arquivos': arquivos, 'com_erro': len(com_erro),
                            'erros': n_sintaxe, 'linguagens': sorted(linguagens),
                            'verificados': arquivos, 'total': arquivos + len(nao_verificados),
                            'imports_sem_uso': n_imports,
                            'nao_verificados': len(nao_verificados)}}


def _tamanho_legivel(n):
    """`1887436` → `1,8 MB`; `734003` → `717 KB`."""
    if n >= 1024 * 1024:
        return ('%.1f MB' % (n / (1024 * 1024))).replace('.', ',')
    return '%d KB' % round(n / 1024)
