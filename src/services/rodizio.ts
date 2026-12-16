import { api } from '../lib/api';
import type { PainelRodizioSetor, QuorumCargo, SetorResumoRodizio, SubstituicaoRodizio } from '../types';

export interface DesignarSubstitutoDados {
  feriasId: number;
  substitutoId: number;
  observacao?: string;
}

export interface ItemQuorumDados {
  cargoId: number;
  quorumMinimo: number;
}

export const rodizioService = {
  listarSetoresDisponiveis: () =>
    api.get<SetorResumoRodizio[]>('/api/rodizio/setores-disponiveis').then((r) => r.data),
  painelDoSetor: (setorId: number) =>
    api.get<PainelRodizioSetor>(`/api/rodizio/setores/${setorId}`).then((r) => r.data),
  listarQuorum: (setorId: number) =>
    api.get<QuorumCargo[]>(`/api/rodizio/setores/${setorId}/quorum`).then((r) => r.data),
  atualizarQuorum: (setorId: number, itens: ItemQuorumDados[]) =>
    api.put<QuorumCargo[]>(`/api/rodizio/setores/${setorId}/quorum`, { itens }).then((r) => r.data),
  designar: (setorId: number, dados: DesignarSubstitutoDados) =>
    api.post<SubstituicaoRodizio>(`/api/rodizio/setores/${setorId}/designar`, dados).then((r) => r.data),
  cancelar: (substituicaoId: number, motivo: string) =>
    api.post<SubstituicaoRodizio>(`/api/rodizio/${substituicaoId}/cancelar`, { motivo }).then((r) => r.data),
};