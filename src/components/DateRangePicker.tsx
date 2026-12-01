import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  dataPorExtenso,
  deslocarMes,
  diasEntre,
  diaDaSemana,
  formatarData,
  hojeISO,
  montarISO,
  tituloDoMes,
  ultimoDiaDoMes,
} from '../lib/dates';
import { plural } from '../lib/format';
import { Button } from './ui/Button';
import { cn } from './ui/cn';

export interface Intervalo {
  inicio: string | null;
  fim: string | null;
}

interface Props {
  valor: Intervalo;
  onMudar: (valor: Intervalo) => void;
  /** Primeiro dia selecionável (padrão: hoje). */
  minimo?: string;
  /** data ISO -> nome do feriado, para destacar no calendário. */
  feriados?: Record<string, string>;
  /** Chamado ao navegar de mês, para o pai carregar os feriados do ano exibido. */
  onMesVisivel?: (ano: number, mes0: number) => void;
}

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

interface PainelProps {
  ano: number;
  mes0: number;
  valor: Intervalo;
  minimo: string;
  feriados: Record<string, string>;
  hover: string | null;
  onEscolher: (iso: string) => void;
  onHover: (iso: string | null) => void;
}

function Painel({ ano, mes0, valor, minimo, feriados, hover, onEscolher, onHover }: PainelProps) {
  const offset = diaDaSemana(montarISO(ano, mes0, 1));
  const total = ultimoDiaDoMes(ano, mes0);
  const { inicio, fim } = valor;
  const limiteFim = fim ?? (inicio && hover && hover >= inicio ? hover : null);

  return (
    <div className="min-w-0">
      <p className="mb-2 text-center text-sm font-semibold capitalize">{tituloDoMes(ano, mes0)}</p>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs text-muted" aria-hidden>
        {SEMANA.map((d, i) => (
          <span key={i} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {Array.from({ length: total }, (_, i) => {
          const dia = i + 1;
          const iso = montarISO(ano, mes0, dia);
          const desabilitado = iso < minimo;
          const ehInicio = iso === inicio;
          const ehFim = iso === fim;
          const dentro = inicio !== null && limiteFim !== null && iso > inicio && iso < limiteFim;
          const ehPreviaFim = !fim && limiteFim === iso && iso !== inicio;
          const feriado = feriados[iso];
          const fimDeSemana = (offset + i) % 7 === 0 || (offset + i) % 7 === 6;
          const selecionado = ehInicio || ehFim;

          return (
            <button
              key={iso}
              type="button"
              disabled={desabilitado}
              aria-label={`${dataPorExtenso(iso)}${feriado ? `, feriado: ${feriado}` : ''}`}
              aria-pressed={selecionado}
              title={feriado}
              onClick={() => onEscolher(iso)}
              onMouseEnter={() => onHover(iso)}
              onMouseLeave={() => onHover(null)}
              className={cn(
                'relative mx-auto flex size-9 items-center justify-center text-sm transition-colors',
                selecionado
                  ? 'z-10 rounded-full bg-brand font-semibold text-brand-fg'
                  : dentro || ehPreviaFim
                    ? 'rounded-none bg-brand-soft text-brand-strong'
                    : 'rounded-full hover:bg-surface',
                desabilitado && 'cursor-not-allowed text-muted/40 hover:bg-transparent',
                !selecionado && !dentro && fimDeSemana && !desabilitado && 'text-muted',
              )}
            >
              {dia}
              {feriado && (
                <span
                  aria-hidden
                  className={cn('absolute bottom-1 size-1 rounded-full', selecionado ? 'bg-brand-fg' : 'bg-brand')}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SeletorDeIntervalo({ valor, onMudar, minimo, feriados = {}, onMesVisivel }: Props) {
  const piso = minimo ?? hojeISO();
  const referencia = valor.inicio ?? piso;
  const [mesBase, setMesBase] = useState(() => {
    const [a, m] = referencia.split('-').map(Number);
    return { ano: a ?? new Date().getFullYear(), mes0: (m ?? 1) - 1 };
  });
  const [hover, setHover] = useState<string | null>(null);

  const proximo = useMemo(() => deslocarMes(mesBase.ano, mesBase.mes0, 1), [mesBase]);

  const navegar = (delta: number) => {
    const novo = deslocarMes(mesBase.ano, mesBase.mes0, delta);
    setMesBase(novo);
    onMesVisivel?.(novo.ano, novo.mes0);
  };

  const escolher = (iso: string) => {
    if (iso < piso) return;
    if (!valor.inicio || valor.fim || iso < valor.inicio) {
      onMudar({ inicio: iso, fim: null });
    } else {
      onMudar({ inicio: valor.inicio, fim: iso });
    }
  };

  const dias = valor.inicio && valor.fim ? diasEntre(valor.inicio, valor.fim) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variante="fantasma" tamanho="sm" onClick={() => navegar(-1)} aria-label="Mês anterior">
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <Button variante="fantasma" tamanho="sm" onClick={() => navegar(1)} aria-label="Próximo mês">
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>

      <div className="-mt-11 grid gap-6 sm:grid-cols-2">
        <Painel {...mesBase} valor={valor} minimo={piso} feriados={feriados} hover={hover} onEscolher={escolher} onHover={setHover} />
        <div className="hidden sm:block">
          <Painel {...proximo} valor={valor} minimo={piso} feriados={feriados} hover={hover} onEscolher={escolher} onHover={setHover} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-4 py-3" aria-live="polite">
        <p className="text-sm" data-testid="resumo-intervalo">
          {dias !== null && valor.inicio && valor.fim ? (
            <>
              <strong className="text-base">{plural(dias, 'dia selecionado', 'dias selecionados')}</strong>
              <span className="text-muted">
                {' '}
                · {formatarData(valor.inicio)} a {formatarData(valor.fim)}
              </span>
            </>
          ) : valor.inicio ? (
            <span className="text-muted">Início em {formatarData(valor.inicio)}. Agora escolha o último dia.</span>
          ) : (
            <span className="text-muted">Escolha o primeiro dia das férias.</span>
          )}
        </p>
        {valor.inicio && (
          <Button variante="fantasma" tamanho="sm" onClick={() => onMudar({ inicio: null, fim: null })}>
            Limpar
          </Button>
        )}
      </div>
    </div>
  );
}