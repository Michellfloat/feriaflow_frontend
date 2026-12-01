import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

const CONTROLE =
  'w-full rounded-lg border bg-raised px-3 text-sm text-fg placeholder:text-muted transition-colors ' +
  'focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-brand/40 disabled:opacity-60';

interface Comum {
  rotulo: string;
  erro?: string | undefined;
  dica?: string | undefined;
}

function Moldura({ id, rotulo, erro, dica, children }: Comum & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="text-sm text-bad">
          {erro}
        </p>
      ) : (
        dica && (
          <p id={`${id}-dica`} className="text-sm text-muted">
            {dica}
          </p>
        )
      )}
    </div>
  );
}

const descricao = (id: string, erro?: string, dica?: string) => (erro ? `${id}-erro` : dica ? `${id}-dica` : undefined);

export function Input({ rotulo, erro, dica, className, id: idExterno, ...resto }: Comum & InputHTMLAttributes<HTMLInputElement>) {
  const gerado = useId();
  const id = idExterno ?? gerado;
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao(id, erro, dica)}
        className={cn(CONTROLE, 'h-10', erro ? 'border-bad' : 'border-border', className)}
        {...resto}
      />
    </Moldura>
  );
}

export function Select({ rotulo, erro, dica, className, id: idExterno, children, ...resto }: Comum & SelectHTMLAttributes<HTMLSelectElement>) {
  const gerado = useId();
  const id = idExterno ?? gerado;
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao(id, erro, dica)}
        className={cn(CONTROLE, 'h-10', erro ? 'border-bad' : 'border-border', className)}
        {...resto}
      >
        {children}
      </select>
    </Moldura>
  );
}

export function Textarea({ rotulo, erro, dica, className, id: idExterno, ...resto }: Comum & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const gerado = useId();
  const id = idExterno ?? gerado;
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <textarea
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao(id, erro, dica)}
        className={cn(CONTROLE, 'min-h-24 py-2', erro ? 'border-bad' : 'border-border', className)}
        {...resto}
      />
    </Moldura>
  );
}

export function Checkbox({ rotulo, ...resto }: { rotulo: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <input id={id} type="checkbox" className="size-4 rounded border-border accent-[var(--brand)]" {...resto} />
      <label htmlFor={id} className="text-sm">
        {rotulo}
      </label>
    </div>
  );
}