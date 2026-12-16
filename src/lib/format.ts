import type { AcaoAuditoria, Perfil, StatusFerias } from '../types';

export const STATUS_ROTULO: Record<StatusFerias, string> = {
  PENDENTE: 'Pendente',
  APROVADA: 'Aprovada',
  REJEITADA: 'Rejeitada',
  CANCELADA: 'Cancelada',
};

export const PERFIL_ROTULO: Record<Perfil, string> = {
  ADMIN: 'RH / Diretoria',
  GESTOR: 'Gestor',
  COLABORADOR: 'Colaborador',
};

export const ACAO_ROTULO: Record<AcaoAuditoria, string> = {
  LOGIN_SUCESSO: 'Login realizado',
  LOGIN_FALHA: 'Falha de login',
  SENHA_ALTERADA: 'Senha alterada',
  PRIMEIRO_ACESSO_CONCLUIDO: 'Primeiro acesso concluído',
  RECUPERACAO_SENHA_SOLICITADA: 'Recuperação solicitada',
  RECUPERACAO_SENHA_CONCLUIDA: 'Senha recuperada',
  FERIAS_SOLICITADA: 'Férias solicitadas',
  FERIAS_CANCELADA: 'Férias canceladas',
  FERIAS_APROVADA: 'Férias aprovadas',
  FERIAS_REJEITADA: 'Férias rejeitadas',
  LIMITE_ALTERADO: 'Limite alterado',
  GESTOR_DEFINIDO: 'Gestor definido',
  SETOR_CRIADO: 'Setor criado',
  SETOR_ATUALIZADO: 'Setor atualizado',
  SETOR_EXCLUIDO: 'Setor excluído',
  USUARIO_CRIADO: 'Usuário criado',
  USUARIO_REGISTRADO: 'Cadastro público',
  USUARIO_ATUALIZADO: 'Usuário atualizado',
  SENHA_REDEFINIDA: 'Senha redefinida',
  DELEGACAO_CRIADA: 'Delegação criada',
  DELEGACAO_REVOGADA: 'Delegação revogada',
  FERIADO_CRIADO: 'Feriado criado',
  FERIADO_REMOVIDO: 'Feriado removido',
  TOKEN_REUTILIZADO: 'Token reutilizado',
  CARGO_CRIADO: 'Cargo criado',
  CARGO_ATUALIZADO: 'Cargo atualizado',
  RODIZIO_DESIGNADO: 'Substituição de rodízio designada',
  RODIZIO_CANCELADO: 'Substituição de rodízio cancelada',
};

export const plural = (n: number, singular: string, pluralForma: string): string =>
  `${n} ${n === 1 ? singular : pluralForma}`;

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : '';
  return (primeira + ultima).toUpperCase();
}

/** Mensagens amigáveis para os códigos de regra de negócio mais comuns. */
export const DICA_POR_CODIGO: Record<string, string> = {
  LIMITE_SETOR_ATINGIDO: 'O setor já atingiu o limite de pessoas de férias ao mesmo tempo nesse período. Escolha outras datas.',
  PERIODO_SOBREPOSTO: 'Você já tem uma solicitação pendente ou aprovada que se sobrepõe a essas datas.',
  INICIO_VEDADO: 'Pela CLT, as férias não podem começar nos 2 dias que antecedem feriado ou fim de semana.',
  TROCA_SENHA_OBRIGATORIA: 'Defina uma nova senha no primeiro acesso antes de utilizar o sistema.',
};