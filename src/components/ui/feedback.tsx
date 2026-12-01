import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { cn } from './cn';

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {texto}
    </div>
  );
}

type TomAlerta = 'info' | 'ok' | 'aviso' | 'erro';
const ESTILO: Record<TomAlerta, { caixa: string; icone: ReactNode }> = {
  info: { caixa: 'bg-brand-soft text-fg', icone: <Info className="size-4 text-brand" aria-hidden /> },
  ok: { caixa: 'bg-ok-soft text-fg', icone: <CheckCircle2 className="size-4 text-ok" aria-hidden /> },
  aviso: { caixa: 'bg-warn-soft text-fg', icone: <AlertTriangle className="size-4 text-warn" aria-hidden /> },
  erro: { caixa: 'bg-bad-soft text-fg', icone: <XCircle className="size-4 text-bad" aria-hidden /> },
};

export function Alerta({ tom = 'info', titulo, children, className }: { tom?: TomAlerta; titulo?: string; children?: ReactNode; className?: string }) {
  const { caixa, icone } = ESTILO[tom];
  return (
    <div role={tom === 'erro' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-lg px-4 py-3 text-sm', caixa, className)}>
      <span className="mt-0.5 shrink-0">{icone}</span>
      <div className="min-w-0 space-y-0.5">
        {titulo && <p className="font-medium">{titulo}</p>}
        {children && <div className="text-muted [&_strong]:text-fg">{children}</div>}
      </div>
    </div>
  );
}

export function EstadoVazio({ titulo, descricao, acao }: { titulo: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <p className="font-medium">{titulo}</p>
      {descricao && <p className="max-w-sm text-sm text-muted">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}