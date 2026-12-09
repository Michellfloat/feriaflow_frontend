import { api } from '../lib/api';
import type { Cargo } from '../types';

export interface DadosCargo {
  nome: string;
  sigla: string;
  nivelHierarquico: number;
  descricao?: string | null;
  ativo?: boolean;
}

export const cargosService = {
  listarAtivos: () => api.get<Cargo[]>('/api/cargos').then((r) => r.data),
  listarTodos: () => api.get<Cargo[]>('/api/cargos/todos').then((r) => r.data),
  criar: (dados: DadosCargo) => api.post<Cargo>('/api/cargos', dados).then((r) => r.data),
  atualizar: (id: number, dados: DadosCargo) => api.put<Cargo>(`/api/cargos/${id}`, dados).then((r) => r.data),
};