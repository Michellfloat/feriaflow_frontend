import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo';
type Tamanho = 'sm' | 'md';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-brand text-brand-fg hover:bg-brand-strong',
  secundario: 'border border-border bg-raised text-fg hover:bg-surface',
  fantasma: 'text-fg hover:bg-surface',
  perigo: 'bg-bad text-bg hover:opacity-90',
};
const TAMANHOS: Record<Tamanho, string> = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-sm' };

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  carregando?: boolean;
}

export function Button({ variante = 'primario', tamanho = 'md', carregando = false, className, children, disabled, type = 'button', ...resto }: Props) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium transition-colors',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANTES[variante],
        TAMANHOS[tamanho],
        className,
      )}
      {...resto}
    >
      {carregando && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}