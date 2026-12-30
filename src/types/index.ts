// Contrato com a API (espelha os DTOs do back-end). Datas: "YYYY-MM-DD"; data/hora: ISO-8601.

export type Perfil = 'ADMIN' | 'GESTOR' | 'COLABORADOR';
export type StatusFerias = 'PENDENTE' | 'APROVADA' | 'REJEITADA' | 'CANCELADA';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  setorId: number | null;
  setorNome: string | null;
  cargoId?: number | null;
  cargoNome?: string | null;
  cargoNivel?: number | null;
  ativo: boolean;
  dataAdmissao: string | null;
  /** data URI; só vem em /auth/me e no login */
  foto: string | null;
  criadoEm: string;
  deveTrocarSenha?: boolean;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  expiraEm: string;
  usuario: Usuario;
}

export interface Setor {
  id: number;
  nome: string;
  limiteSimultaneo: number;
  gestorId: number | null;
  gestorNome: string | null;
  criadoEm: string;
}

export interface Membro {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
}

export interface Ferias {
  id: number;
  usuarioId: number;
  usuarioNome: string;
  setorId: number;
  dataInicio: string;
  dataFim: string;
  dias: number;
  status: StatusFerias;
  motivoRejeicao: string | null;
  decididoPorNome: string | null;
  decididoEm: string | null;
  criadoEm: string;
  cargoNome?: string | null;
  alertaQuorum?: string | null;
  alertaConcorrencia?: string | null;
  motivoCancelamento?: string | null;
  canceladoPorNome?: string | null;
  canceladoEm?: string | null;
}

export interface Disponibilidade {
  dataInicio: string;
  dataFim: string;
  dias: number;
  disponivel: boolean;
  codigo: string | null;
  mensagem: string | null;
  alertaQuorum?: string | null;
  alertaConcorrencia?: string | null;
  motivoCancelamento?: string | null;
  canceladoPorNome?: string | null;
  canceladoEm?: string | null;
}

export interface PeriodoSaldo {
  inicio: string;
  fim: string;
  concessivoFim: string;
  direitoDias: number;
  aprovados: number;
  pendentes: number;
  saldo: number;
  fracoes: number;
  vencido: boolean;
}

export interface SaldoFerias {
  cltHabilitada: boolean;
  dataAdmissao: string | null;
  referencia: string;
  primeiraDataPermitida: string | null;
  periodos: PeriodoSaldo[];
}

export interface Feriado {
  id: number | null;
  data: string;
  nome: string;
  origem: 'NACIONAL' | 'LOCAL';
  recorrente: boolean;
}

export interface OcupacaoDia {
  data: string;
  aprovadas: number;
  pendentes: number;
  limiteAtingido: boolean;
  conflitoPotencial: boolean;
}

export interface CalendarioSetor {
  setorId: number;
  setorNome: string;
  limiteSimultaneo: number;
  inicio: string;
  fim: string;
  ferias: Ferias[];
  ocupacao: OcupacaoDia[];
  feriados: Feriado[];
}

export interface QuorumResumoCargoCalendario {
  cargoId: number;
  cargoNome: string;
  cargoSigla: string;
  nivelHierarquico: number;
  quorumMinimo: number;
  totalAtivos: number;
  diasAbaixoQuorum: number;
  diasRiscoPendente: number;
}

export interface QuorumCargoNoDia {
  cargoId: number;
  cargoNome: string;
  cargoSigla: string;
  nivelHierarquico: number;
  quorumMinimo: number;
  totalAtivos: number;
  emFeriasAprovadas: number;
  pendentes: number;
  ativosRestantes: number;
  ativosSeTodasAprovadas: number;
  abaixoQuorum: boolean;
  riscoPendente: boolean;
  ausentesAprovados: string[];
  ausentesPendentes: string[];
}

export interface QuorumDiaCalendario {
  data: string;
  possuiViolacao: boolean;
  possuiRiscoPendente: boolean;
  cargos: QuorumCargoNoDia[];
}

export interface CalendarioQuorumSetor {
  setorId: number;
  setorNome: string;
  inicio: string;
  fim: string;
  cargos: QuorumResumoCargoCalendario[];
  dias: QuorumDiaCalendario[];
}

export interface Delegacao {
  id: number;
  setorId: number;
  setorNome: string;
  gestorId: number;
  gestorNome: string;
  substitutoId: number;
  substitutoNome: string;
  dataInicio: string;
  dataFim: string;
  ativa: boolean;
  vigente: boolean;
}

export type AcaoAuditoria =
  | 'LOGIN_SUCESSO' | 'LOGIN_FALHA' | 'SENHA_ALTERADA'
  | 'PRIMEIRO_ACESSO_CONCLUIDO' | 'RECUPERACAO_SENHA_SOLICITADA' | 'RECUPERACAO_SENHA_CONCLUIDA'
  | 'FERIAS_SOLICITADA' | 'FERIAS_CANCELADA' | 'FERIAS_APROVADA' | 'FERIAS_REJEITADA'
  | 'LIMITE_ALTERADO' | 'GESTOR_DEFINIDO' | 'SETOR_CRIADO' | 'SETOR_ATUALIZADO' | 'SETOR_EXCLUIDO'
  | 'USUARIO_CRIADO' | 'USUARIO_REGISTRADO' | 'USUARIO_ATUALIZADO' | 'SENHA_REDEFINIDA'
  | 'DELEGACAO_CRIADA' | 'DELEGACAO_REVOGADA' | 'FERIADO_CRIADO' | 'FERIADO_REMOVIDO'
  | 'TOKEN_REUTILIZADO'
  | 'CARGO_CRIADO' | 'CARGO_ATUALIZADO' | 'RODIZIO_DESIGNADO' | 'RODIZIO_CANCELADO';

export interface RegistroAuditoria {
  id: number;
  ocorridoEm: string;
  atorId: number | null;
  atorNome: string;
  acao: AcaoAuditoria;
  entidade: string;
  entidadeId: number | null;
  setorId: number | null;
  detalhes: string | null;
  ipOrigem?: string | null;
}

export interface LinhaRelatorio {
  colaborador: string;
  email: string;
  setor: string;
  inicio: string;
  fim: string;
  diasTotais: number;
  diasNoMes: number;
  aprovadoPor: string | null;
  aprovadoEm: string | null;
}

export interface Pagina<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProblemaApi {
  status?: number;
  title?: string;
  detail?: string;
  codigo?: string;
  erros?: Record<string, string>;
}

export interface Cargo {
  id: number;
  nome: string;
  sigla: string;
  nivelHierarquico: number;
  descricao: string | null;
  ativo: boolean;
}

export interface QuorumCargo {
  cargoId: number;
  cargoNome: string;
  cargoSigla: string;
  nivelHierarquico: number;
  quorumMinimo: number;
  totalAtivos: number;
  emFeriasHoje: number;
  ativosHoje: number;
  abaixoDoQuorumHoje: boolean;
}

export type StatusSubstituicao = 'ATIVA' | 'CONCLUIDA' | 'CANCELADA';

export interface SubstituicaoRodizio {
  id: number;
  setorId: number;
  setorNome: string;
  feriasId: number;
  titularId: number;
  titularNome: string;
  cargoTitularNome: string;
  cargoTitularSigla: string;
  cargoTitularNivel: number;
  substitutoId: number;
  substitutoNome: string;
  cargoSubstitutoNome: string;
  cargoSubstitutoSigla: string;
  cargoSubstitutoNivel: number;
  dataInicio: string;
  dataFim: string;
  ciclo: number;
  status: StatusSubstituicao;
  observacao: string | null;
  motivoCancelamento: string | null;
  criadoEm: string;
}

export interface ElegivelRodizio {
  usuarioId: number;
  nome: string;
  email: string;
  cargoNome: string;
  cargoSigla: string;
  cargoNivel: number;
  jaAssumiuNoCiclo: boolean;
  disponivelNoPeriodo: boolean;
  motivoIndisponibilidade: string | null;
}

export interface FeriasRodizioItem {
  feriasId: number;
  titularId: number;
  titularNome: string;
  cargoTitularNome: string;
  cargoTitularSigla: string;
  cargoTitularNivel: number;
  dataInicio: string;
  dataFim: string;
  dias: number;
  cicloAtualTitular: number;
  substituicaoAtiva: SubstituicaoRodizio | null;
  candidatos: ElegivelRodizio[];
}

export interface CicloTitular {
  titularId: number;
  titularNome: string;
  cargoNome: string;
  cargoSigla: string;
  cargoNivel: number;
  cicloAtual: number;
  totalElegiveis: number;
  assumiramNoCiclo: number;
  elegiveis: ElegivelRodizio[];
}

export interface SetorResumoRodizio {
  id: number;
  nome: string;
  limiteSimultaneo: number;
  podeGerenciar: boolean;
}

export interface PainelRodizioSetor {
  setorId: number;
  setorNome: string;
  podeGerenciar: boolean;
  cargos: Cargo[];
  quoruns?: QuorumCargo[];
  ciclosPorTitular: CicloTitular[];
  feriasElegiveis: FeriasRodizioItem[];
  historico: SubstituicaoRodizio[];
}

export type NivelRiscoFerias = 'VENCIDO' | 'CRITICO' | 'ALERTA' | 'ATENCAO';

export interface ItemRiscoFerias {
  usuarioId: number;
  usuarioNome: string;
  usuarioEmail: string;
  setorId: number | null;
  setorNome: string | null;
  cargoId: number | null;
  cargoNome: string | null;
  aquisitivoInicio: string;
  aquisitivoFim: string;
  concessivoFim: string;
  diasParaVencer: number;
  nivel: NivelRiscoFerias;
  direitoDias: number;
  aprovados: number;
  pendentes: number;
  saldo: number;
  fracoes: number;
  coberturaPendente: boolean;
}

export interface RiscoFeriasResponse {
  referencia: string;
  diasLimite: number;
  cltHabilitada: boolean;
  totalColaboradoresAvaliados: number;
  totalSemDataAdmissao: number;
  totalVencidos: number;
  totalCriticos: number;
  totalAlerta: number;
  totalAtencao: number;
  totalEmRisco: number;
  totalComPendente: number;
  itens: ItemRiscoFerias[];
}