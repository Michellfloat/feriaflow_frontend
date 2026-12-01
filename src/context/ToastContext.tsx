import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';

type Tipo = 'sucesso' | 'erro';
interface Aviso {
  id: number;
  tipo: Tipo;
  texto: string;
}

interface ToastValue {
  sucesso: (texto: string) => void;
  erro: (texto: string) => void;
}

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const proximoId = useRef(1);

  const remover = useCallback((id: number) => setAvisos((lista) => lista.filter((a) => a.id !== id)), []);

  const adicionar = useCallback(
    (tipo: Tipo, texto: string) => {
      const id = proximoId.current++;
      setAvisos((lista) => [...lista.slice(-3), { id, tipo, texto }]);
      window.setTimeout(() => remover(id), tipo === 'erro' ? 8000 : 4500);
    },
    [remover],
  );

  const valor = useMemo<ToastValue>(
    () => ({ sucesso: (t) => adicionar('sucesso', t), erro: (t) => adicionar('erro', t) }),
    [adicionar],
  );

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            role={a.tipo === 'erro' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-raised p-3 text-sm shadow-lg"
          >
            {a.tipo === 'sucesso' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0 text-bad" aria-hidden />
            )}
            <span className="flex-1">{a.texto}</span>
            <button type="button" onClick={() => remover(a.id)} aria-label="Fechar aviso" className="text-muted hover:text-fg">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast deve ser usado dentro de <ToastProvider>');
  return ctx;
}