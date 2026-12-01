import { api } from '../lib/api';
import type { Feriado } from '../types';

export const feriadosService = {
  listar: (ano: number) => api.get<Feriado[]>('/api/feriados', { params: { ano } }).then((r) => r.data),
  criar: (dados: { data: string; nome: string; recorrente: boolean }) =>
    api.post<Feriado>('/api/feriados', dados).then((r) => r.data),
  remover: (id: number) => api.delete<void>(`/api/feriados/${id}`).then(() => undefined),
};