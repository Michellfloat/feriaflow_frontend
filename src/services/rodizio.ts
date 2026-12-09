import { api } from '../lib/api';
import type { PainelRodizioSetor, SetorResumoRodizio, SubstituicaoRodizio } from '../types';

export interface DesignarSubstitutoDados {
  feriasId: number;
  substitutoId: number;
  observacao?: string;
}

export const rodizioService = {
  listarSetoresDisponiveis: () =>
    api.get<SetorResumoRodizio[]>('/api/rodizio/setores-disponiveis').then((r) => r.data),
  painelDoSetor: (setorId: number) =>
    api.get<PainelRodizioSetor>(`/api/rodizio/setores/${setorId}`).then((r) => r.data),
  designar: (setorId: number, dados: DesignarSubstitutoDados) =>
    api.post<SubstituicaoRodizio>(`/api/rodizio/setores/${setorId}/designar`, dados).then((r) => r.data),
  cancelar: (substituicaoId: number, motivo: string) =>
    api.post<SubstituicaoRodizio>(`/api/rodizio/${substituicaoId}/cancelar`, { motivo }).then((r) => r.data),
};