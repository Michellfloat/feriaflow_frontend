import type { ReactNode } from 'react';
import { cn } from './cn';

export type Tom = 'neutro' | 'marca' | 'ok' | 'aviso' | 'erro';

const TONS: Record<Tom, string> = {
  neutro: 'bg-surface text-muted border-border',
  marca: 'bg-brand-soft text-brand-strong border-transparent',
  ok: 'bg-ok-soft text-ok border-transparent',
  aviso: 'bg-warn-soft text-warn border-transparent',
  erro: 'bg-bad-soft text-bad border-transparent',
};

export function Badge({ tom = 'neutro', children, className }: { tom?: Tom; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium', TONS[tom], className)}>
      {children}
    </span>
  );
}