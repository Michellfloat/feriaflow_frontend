import { api } from '../lib/api';
import type { LinhaRelatorio } from '../types';
import { baixar } from './arquivos';

export type FormatoRelatorio = 'PDF' | 'XLSX';

export const relatoriosService = {
  previa: (ano: number, mes: number, setorId?: number) =>
    api.get<LinhaRelatorio[]>('/api/relatorios/ferias', { params: { ano, mes, setorId } }).then((r) => r.data),
  exportar: (ano: number, mes: number, formato: FormatoRelatorio, setorId?: number) =>
    baixar(
      '/api/relatorios/ferias/exportar',
      { ano, mes, formato, setorId },
      `ferias-${ano}-${String(mes).padStart(2, '0')}.${formato.toLowerCase()}`,
    ),
};