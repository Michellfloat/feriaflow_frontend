import { api } from '../lib/api';
import type { RiscoFeriasResponse } from '../types';

export interface ConsultaRiscoFeriasParams {
  setorId?: number;
  diasLimite?: number;
  referencia?: string;
}

export const riscoFeriasService = {
  consultar: (params: ConsultaRiscoFeriasParams = {}) =>
    api
      .get<RiscoFeriasResponse>('/api/ferias/risco-vencimento', {
        params: {
          ...(params.setorId !== undefined && { setorId: params.setorId }),
          ...(params.diasLimite !== undefined && { diasLimite: params.diasLimite }),
          ...(params.referencia !== undefined && { referencia: params.referencia }),
        },
      })
      .then((r) => r.data),
};