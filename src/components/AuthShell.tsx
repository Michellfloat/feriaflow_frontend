import type { ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTema } from '../context/ThemeContext';

/** Moldura das telas de login e cadastro. */
export function AuthShell({ titulo, subtitulo, children, rodape }: { titulo: string; subtitulo: string; children: ReactNode; rodape?: ReactNode }) {
  const { tema, alternar } = useTema();
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex justify-end p-4">
        <button
          type="button"
          onClick={alternar}
          aria-label={tema === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-fg"
        >
          {tema === 'escuro' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
        </button>
      </div>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-16">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand text-brand-fg" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M3 15c2.2-3.2 4.4-3.2 6.6 0s4.4 3.2 6.6 0 3.4-2.4 4.8-1" />
              <circle cx="16.5" cy="7" r="2.3" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="text-xl font-semibold tracking-tight">FeriaFlow</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{subtitulo}</p>
        {children}
        {rodape && <div className="mt-6 text-center text-sm text-muted">{rodape}</div>}
      </main>
    </div>
  );
}