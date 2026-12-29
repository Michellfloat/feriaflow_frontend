import { api } from '../lib/api';
import type { CalendarioQuorumSetor, CalendarioSetor, Disponibilidade, Ferias, SaldoFerias, StatusFerias } from '../types';
import { baixar } from './arquivos';

export const feriasService = {
  solicitar: (dataInicio: string, dataFim: string) =>
    api.post<Ferias>('/api/ferias', { dataInicio, dataFim }).then((r) => r.data),
  minhas: (status?: StatusFerias) =>
    api.get<Ferias[]>('/api/ferias/minhas', { params: { status } }).then((r) => r.data),
  verificar: (inicio: string, fim: string) =>
    api.get<Disponibilidade>('/api/ferias/verificar', { params: { inicio, fim } }).then((r) => r.data),
  saldo: (referencia?: string) =>
    api.get<SaldoFerias>('/api/ferias/saldo', { params: { referencia } }).then((r) => r.data),
  cancelar: (id: number) => api.patch<Ferias>(`/api/ferias/${id}/cancelar`).then((r) => r.data),

  pendentes: (setorId?: number) =>
    api.get<Ferias[]>('/api/ferias/pendentes', { params: { setorId } }).then((r) => r.data),
  aprovar: (id: number, forcarQuorum = false, justificativaQuorum?: string) => {
    const justLimpa = justificativaQuorum?.trim();
    const params = forcarQuorum
      ? { forcarQuorum: true, ...(justLimpa ? { justificativaQuorum: justLimpa } : {}) }
      : undefined;
    return api.patch<Ferias>(`/api/ferias/${id}/aprovar`, null, params ? { params } : undefined).then((r) => r.data);
  },
  rejeitar: (id: number, motivo: string) =>
    api.patch<Ferias>(`/api/ferias/${id}/rejeitar`, { motivo }).then((r) => r.data),
  calendario: (setorId: number, inicio: string, fim: string) =>
    api.get<CalendarioSetor>(`/api/setores/${setorId}/calendario`, { params: { inicio, fim } }).then((r) => r.data),
  calendarioQuorum: (setorId: number, inicio: string, fim: string) =>
    api.get<CalendarioQuorumSetor>(`/api/setores/${setorId}/calendario/quorum`, { params: { inicio, fim } }).then((r) => r.data),

  baixarIcsDoPedido: (id: number) => baixar(`/api/ferias/${id}/ics`, {}, `ferias-${id}.ics`),
  baixarIcsMinhas: () => baixar('/api/ferias/minhas.ics', {}, 'minhas-ferias.ics'),
  baixarIcsDoSetor: (setorId: number, inicio: string, fim: string) =>
    baixar(`/api/setores/${setorId}/calendario.ics`, { inicio, fim }, `ferias-setor-${setorId}.ics`),
};