import { iniciais } from '../../lib/format';
import { cn } from './cn';

const TAMANHOS = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-20 text-2xl' };

export function Avatar({ nome, foto, tamanho = 'md', className }: { nome: string; foto?: string | null | undefined; tamanho?: keyof typeof TAMANHOS; className?: string }) {
  if (foto) {
    return <img src={foto} alt={`Foto de ${nome}`} className={cn('shrink-0 rounded-full object-cover', TAMANHOS[tamanho], className)} />;
  }
  return (
    <span
      role="img"
      aria-label={`Iniciais de ${nome}`}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-strong', TAMANHOS[tamanho], className)}
    >
      {iniciais(nome)}
    </span>
  );
}