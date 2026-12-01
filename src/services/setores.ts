import { api } from '../lib/api';
import type { Membro, Setor } from '../types';

export const setoresService = {
  listar: () => api.get<Setor[]>('/api/setores').then((r) => r.data),
  meus: () => api.get<Setor[]>('/api/setores/meus').then((r) => r.data),
  geridos: () => api.get<Setor[]>('/api/setores/geridos').then((r) => r.data),
  membros: (id: number) => api.get<Membro[]>(`/api/setores/${id}/membros`).then((r) => r.data),
  criar: (nome: string, limiteSimultaneo: number) =>
    api.post<Setor>('/api/setores', { nome, limiteSimultaneo }).then((r) => r.data),
  atualizar: (id: number, nome: string, limiteSimultaneo: number) =>
    api.put<Setor>(`/api/setores/${id}`, { nome, limiteSimultaneo }).then((r) => r.data),
  excluir: (id: number) => api.delete<void>(`/api/setores/${id}`).then(() => undefined),
  definirGestor: (id: number, gestorId: number) =>
    api.put<Setor>(`/api/setores/${id}/gestor`, { gestorId }).then((r) => r.data),
  alterarLimite: (id: number, limiteSimultaneo: number) =>
    api.patch<Setor>(`/api/setores/${id}/limite`, { limiteSimultaneo }).then((r) => r.data),
};