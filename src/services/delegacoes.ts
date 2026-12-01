import { api } from '../lib/api';
import type { Delegacao } from '../types';

export const delegacoesService = {
  listar: () => api.get<Delegacao[]>('/api/delegacoes').then((r) => r.data),
  criar: (dados: { setorId: number; substitutoId: number; dataInicio: string; dataFim: string }) =>
    api.post<Delegacao>('/api/delegacoes', dados).then((r) => r.data),
  revogar: (id: number) => api.delete<void>(`/api/delegacoes/${id}`).then(() => undefined),
};