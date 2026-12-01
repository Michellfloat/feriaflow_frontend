import { useId, useState, type InputHTMLAttributes } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { avaliarSenha } from '../lib/password';
import { cn } from './ui/cn';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  rotulo: string;
  valor: string;
  onMudar: (valor: string) => void;
  erro?: string | undefined;
  /** Exibe a barra de força e a lista de requisitos (cadastro / troca de senha). */
  mostrarForca?: boolean;
}

const COR_NIVEL = ['bg-border', 'bg-bad', 'bg-warn', 'bg-brand', 'bg-ok'] as const;

export function CampoSenha({ rotulo, valor, onMudar, erro, mostrarForca = false, className, id: idExterno, ...resto }: Props) {
  const gerado = useId();
  const id = idExterno ?? gerado;
  const [visivel, setVisivel] = useState(false);
  const avaliacao = avaliarSenha(valor);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {rotulo}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          value={valor}
          onChange={(e) => onMudar(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={mostrarForca ? `${id}-forca` : erro ? `${id}-erro` : undefined}
          className={cn(
            'h-10 w-full rounded-lg border bg-raised pl-3 pr-11 text-sm text-fg transition-colors',
            'focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-brand/40',
            erro ? 'border-bad' : 'border-border',
            className,
          )}
          {...resto}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visivel}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-fg"
        >
          {visivel ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>

      {mostrarForca && (
        <div id={`${id}-forca`} className="space-y-2 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1" aria-hidden>
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={cn('h-1.5 flex-1 rounded-full', avaliacao.nivel >= n ? COR_NIVEL[avaliacao.nivel] : 'bg-border')} />
              ))}
            </div>
            <span className="w-16 text-right text-xs font-medium text-muted" data-testid="forca-rotulo">
              {avaliacao.rotulo}
            </span>
          </div>
          <ul className="grid gap-1 text-xs sm:grid-cols-2">
            {avaliacao.criterios.map((c) => (
              <li key={c.id} className={cn('flex items-center gap-1.5', c.ok ? 'text-ok' : 'text-muted')}>
                {c.ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
                <span>
                  {c.rotulo}
                  <span className="sr-only">{c.ok ? ' (atendido)' : ' (pendente)'}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-sm text-bad">
          {erro}
        </p>
      )}
    </div>
  );
}