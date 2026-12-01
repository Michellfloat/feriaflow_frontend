import { STATUS_ROTULO } from '../../lib/format';
import type { StatusFerias } from '../../types';
import { Badge, type Tom } from './Badge';

const TOM: Record<StatusFerias, Tom> = { PENDENTE: 'aviso', APROVADA: 'ok', REJEITADA: 'erro', CANCELADA: 'neutro' };

export function StatusBadge({ status }: { status: StatusFerias }) {
  return <Badge tom={TOM[status]}>{STATUS_ROTULO[status]}</Badge>;
}