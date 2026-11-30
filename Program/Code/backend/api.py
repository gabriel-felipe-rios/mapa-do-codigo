import threading

from modulos.constantes import *
from modulos.projetos import ProjetosMixin
from modulos.configuracoes import ConfigsMixin
from modulos.explorer import ExplorerMixin
from modulos.workspace import WorkspaceMixin
from modulos.arquivos import ArquivosMixin
from modulos.arquivos_agentes import ArquivosAgentesMixin
from modulos.contexto import ContextoMixin
from modulos.analise import AnaliseMixin
from modulos.indexacao import IndexacaoMixin
from modulos.analise_grafo import AnáliseGrafoMixin
from modulos.complexidade import ComplexidadeMixin
from modulos.agentes.rotinas_leitura import RotinasLeituraMixin
from modulos.agentes.indexacao.hashes import HashesMixin
from modulos.agentes.indexacao.identificadores import IdentificadoresMixin
from modulos.agentes.indexacao.indice_navegacao import IndiceNavegacaoMixin
from modulos.agentes.indexacao.bibliotecas import BibliotecasMixin
from modulos.agentes.indexacao.comentarios import ComentariosMixin
from modulos.agentes.indexacao.indice_simbolos import IndiceSimbolosMixin
from modulos.agentes.indexacao.indice_codigo_consultas import IndiceCodigoConsultasMixin
from modulos.agentes.indexacao.consulta_base import ConsultaBaseMixin
from modulos.agentes.indexacao.consulta_estado import ConsultaEstadoMixin
from modulos.agentes.indexacao.consulta_estado_tipos import ConsultaEstadoTiposMixin
from modulos.agentes.indexacao.consulta_sem_uso import ConsultaSemUsoMixin
from modulos.agentes.indexacao.consulta_inventario import ConsultaInventarioMixin
from modulos.mcp_log import McpLogMixin
from modulos.area_de_transferencia import AreaDeTransferenciaMixin
from modulos.agentes.indexacao.glossario_indice import GlossarioIndiceMixin
from modulos.agentes.indexacao.pipeline_indice import PipelineIndiceMixin
from modulos.mapas_pipeline import VisualizarPipelineMixin
from modulos.mapas_pipeline_niveis import MapaNiveisMixin
from modulos.agentes.documentacao.resumo_pastas import ResumoPastasMixin
from modulos.agentes.documentacao.documentacao_tecnica_render import DocumentacaoTecnicaRenderMixin
from modulos.agentes.documentacao.documentacao_tecnica_llm import DocumentacaoTecnicaLlmMixin
from modulos.agentes.documentacao.documentacao_tecnica import DocumentacaoTecnicaMixin
from modulos.agentes.embedding import EmbeddingMixin
from modulos.agentes.arquivos_grandes import ArquivosGrandesMixin
from modulos.agentes.erros_das_rotinas import ErrosDasRotinasMixin
from modulos.agentes.cobertura import CoberturaMixin
from modulos.agentes.processando import ProcessandoMixin
from modulos.agentes.automacao.detector import DetectorMixin
from modulos.agentes.automacao.detector_vigia import DetectorVigiaMixin
from modulos.agentes.automacao.detector_classes import DetectorClassesMixin
from modulos.agentes.automacao.detector_impressoes import DetectorImpressoesMixin
from modulos.agentes.automacao.detector_pedacos import DetectorPedacosMixin
from modulos.agentes.automacao.detector_reguas import DetectorReguasMixin
from modulos.agentes.automacao.acionamentos_config import AcionamentosConfigMixin
from modulos.agentes.automacao.rotinas_clique import RotinasCliqueMixin
from modulos.agentes.automacao.acionamentos_espera import AcionamentosEsperaMixin
from modulos.agentes.automacao.acionamentos_pipeline import AcionamentosPipelineMixin
from modulos.agentes.automacao.rotinas_pendencias import RotinasPendenciasMixin
from modulos.agentes.automacao.historico import HistoricoDasRotinasMixin
from modulos.agentes.sincronia.sincronia import SincroniaMixin
from modulos.agentes.rotinas_config import RotinasConfigMixin
from modulos.agentes.trava_ia import TravaIAMixin
from modulos.agentes.lm_log import LmLogMixin
from modulos.agentes.parada_do_projeto import ParadaDoProjetoMixin
from modulos.agentes.ferramentas_subagentes import FerramentasSubagentesMixin
from modulos.documentacao import DocumentacaoMixin
from modulos.projetos_grupos import ProjetosGruposMixin
from modulos.projetos_descricoes import ProjetosDescricoesMixin
from modulos.consulta_codigo import ConsultaCodigoMixin
from modulos.idioma import IdiomaMixin


class Api(
    ProjetosMixin, ConfigsMixin, ExplorerMixin, WorkspaceMixin,
    ArquivosMixin, ArquivosAgentesMixin,
    ContextoMixin, AnaliseMixin,
    IndexacaoMixin, AnáliseGrafoMixin, ComplexidadeMixin, RotinasLeituraMixin, GlossarioIndiceMixin, PipelineIndiceMixin,
    HashesMixin, IdentificadoresMixin, IndiceNavegacaoMixin, BibliotecasMixin, ComentariosMixin, IndiceSimbolosMixin, IndiceCodigoConsultasMixin,
    ConsultaBaseMixin, ConsultaEstadoMixin, ConsultaEstadoTiposMixin, ConsultaSemUsoMixin, ConsultaInventarioMixin, McpLogMixin, AreaDeTransferenciaMixin,
    VisualizarPipelineMixin, MapaNiveisMixin, ResumoPastasMixin,
    DocumentacaoTecnicaRenderMixin, DocumentacaoTecnicaLlmMixin, DocumentacaoTecnicaMixin,
    EmbeddingMixin, ArquivosGrandesMixin, ErrosDasRotinasMixin, CoberturaMixin, ProcessandoMixin, DetectorMixin, DetectorVigiaMixin,
    DetectorClassesMixin, DetectorImpressoesMixin,
    DetectorPedacosMixin, DetectorReguasMixin,
    AcionamentosConfigMixin, AcionamentosEsperaMixin, AcionamentosPipelineMixin,
    RotinasCliqueMixin,
    RotinasConfigMixin, RotinasPendenciasMixin, HistoricoDasRotinasMixin, SincroniaMixin, DocumentacaoMixin, FerramentasSubagentesMixin, TravaIAMixin, LmLogMixin, ParadaDoProjetoMixin,
    ProjetosGruposMixin, ProjetosDescricoesMixin,
    ConsultaCodigoMixin, IdiomaMixin
):
    def __init__(self):
        self.window = None
        self._drag_paths = []
        self._drag_cursor = None
        self._drag_lock  = threading.Lock()
        self._ac_esperas = {}
        # Os campos de `processando.py` nascem juntos ou nao nascem. Criar so
        # alguns aqui foi o que matou o sinal de vida das rotinas: a
        # inicializacao preguicosa via `_processando` ja existindo e pulava,
        # `_proc_sinal` nunca era criado, e o ciclo desistia de cada rotina
        # lenta aos 5 minutos.
        #
        # ⚠️ Aqui e so o TOPO (indexado por projeto) — nao ha `project_name`
        # ainda neste ponto do `__init__`, antes de qualquer projeto ser
        # aberto. `_proc_state(project_name)` cria a entrada de CADA projeto,
        # sob demanda, na mesma guarda.
        self._processando = {}
        self._proc_sinal = {}
        self._proc_fila = {}
        self._proc_threads = {}
        self._proc_lock = threading.Lock()
        # A fila de partidas de ciclo, por projeto. Nasce aqui, e não por
        # `hasattr` preguiçoso lá dentro, porque quem a lê são threads de
        # projetos diferentes ao mesmo tempo — duas criações concorrentes
        # dariam dois conjuntos, e a guarda de "um ciclo por projeto" deixaria
        # de valer justamente no caso que ela existe para cobrir.
        # Ver `_ac_reservar_partida`, em agentes/automacao/acionamentos_espera.py.
        self._ac_partidas = set()
        self._ac_partidas_lock = threading.Lock()
        self._start_drag_monitor()
