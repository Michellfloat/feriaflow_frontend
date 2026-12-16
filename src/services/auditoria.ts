import { api } from '../lib/api';
import type { AcaoAuditoria, Pagina, RegistroAuditoria } from '../types';

export interface FiltroAuditoria {
  acao?: AcaoAuditoria;
  setorId?: number;
  busca?: string;
  de?: string;
  ate?: string;
  page?: number;
  size?: number;
}

export const auditoriaService = {
  consultar: (filtro: FiltroAuditoria) =>
    api.get<Pagina<RegistroAuditoria>>('/api/auditoria', { params: filtro }).then((r) => r.data),
};