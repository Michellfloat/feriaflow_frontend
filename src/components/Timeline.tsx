import { useMemo } from 'react';
import { addDias, diffDias, diaDaSemana, ehFimDeSemana, formatarData } from '../lib/dates';
import { STATUS_ROTULO } from '../lib/format';
import type { Feriado, Ferias, Membro, OcupacaoDia } from '../types';
import { cn } from './ui/cn';

interface Props {
  inicio: string;
  fim: string;
  ferias: Ferias[];
  ocupacao: OcupacaoDia[];
  feriados: Feriado[];
  limite: number;
  membros: Membro[];
}

/**
- Colunas da grade ocupadas por uma barra de fÃ©rias, recortada Ã  janela do mÃªs.
- A coluna 1 Ã© a dos nomes; o dia 1 da janela ocupa a coluna 2. im Ã© exclusivo (formato do CSS grid).
 */
export function colunasDaBarra(inicioJanela: string, fimJanela: string, dataInicio: string, dataFim: string) {
  const de = dataInicio < inicioJanela ? inicioJanela : dataInicio;
  const ate = dataFim > fimJanela ? fimJanela : dataFim;
  return { inicio: diffDias(inicioJanela, de) + 2, fim: diffDias(inicioJanela, ate) + 3 };
}

const INICIAL_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const COLUNA_NOMES = '11rem';

/** Visão timeline (Gantt) do mês: quem está fora, quando, e onde o limite do setor é atingido. */
export function Timeline({ inicio, fim, ferias, ocupacao, feriados, limite, membros }: Props) {
  const dias = useMemo(() => {
    const total = diffDias(inicio, fim) + 1;
    return Array.from({ length: total }, (_, i) => addDias(inicio, i));
  }, [inicio, fim]);

  const feriadoPorData = useMemo(() => new Map(feriados.map((f) => [f.data, f.nome])), [feriados]);
  const ocupacaoPorData = useMemo(() => new Map(ocupacao.map((o) => [o.data, o])), [ocupacao]);

  const pessoas = useMemo(() => {
    const mapa = new Map<number, string>();
    membros.forEach((m) => mapa.set(m.id, m.nome));
    ferias.forEach((f) => mapa.set(f.usuarioId, mapa.get(f.usuarioId) ?? f.usuarioNome));
    return [...mapa.entries()].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [membros, ferias]);

  const colunas = `${COLUNA_NOMES} repeat(${dias.length}, minmax(1.75rem, 1fr))`;

  const sombra = (iso: string) =>
    feriadoPorData.has(iso) ? 'bg-brand-soft/60' : ehFimDeSemana(iso) ? 'bg-surface' : '';

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-raised" role="group" aria-label="Linha do tempo de férias da equipe">
      <div className="min-w-max">
        {/* Cabeçalho: dias */}
        <div className="grid border-b border-border text-center text-xs" style={{ gridTemplateColumns: colunas }}>
          <div className="sticky left-0 z-20 flex items-center bg-raised px-3 py-2 text-left font-medium text-muted">Equipe</div>
          {dias.map((iso) => (
            <div
              key={iso}
              title={feriadoPorData.get(iso) ?? formatarData(iso)}
              className={cn('flex flex-col items-center justify-center py-1.5', sombra(iso))}
            >
              <span className="text-[10px] text-muted">{INICIAL_SEMANA[diaDaSemana(iso)]}</span>
              <span className={cn('font-medium', feriadoPorData.has(iso) && 'text-brand-strong')}>{Number(iso.slice(8))}</span>
            </div>
          ))}
        </div>

        {/* Ocupação por dia */}
        <div className="grid border-b border-border text-center text-xs" style={{ gridTemplateColumns: colunas }}>
          <div className="sticky left-0 z-20 bg-raised px-3 py-2 text-left font-medium">
            Fora de férias
            <span className="block text-[11px] font-normal text-muted">limite: {limite}</span>
          </div>
          {dias.map((iso) => {
            const o = ocupacaoPorData.get(iso);
            const texto = o ? `${o.aprovadas} aprovada(s), ${o.pendentes} pendente(s)` : 'Ninguém fora';
            return (
              <div
                key={iso}
                title={texto}
                className={cn(
                  'flex items-center justify-center font-semibold',
                  o?.limiteAtingido ? 'bg-bad-soft text-bad' : o?.conflitoPotencial ? 'bg-warn-soft text-warn' : sombra(iso),
                )}
              >
                {o ? o.aprovadas + o.pendentes : ''}
              </div>
            );
          })}
        </div>

        {/* Uma linha por pessoa */}
        {pessoas.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">Nenhum integrante neste setor.</p>}
        {pessoas.map((pessoa) => (
          <div key={pessoa.id} className="grid border-b border-border last:border-b-0" style={{ gridTemplateColumns: colunas }}>
            <div className="sticky left-0 z-20 truncate bg-raised px-3 py-2.5 text-sm" title={pessoa.nome}>
              {pessoa.nome}
            </div>
            {dias.map((iso, i) => (
              <div key={iso} className={cn('h-10', sombra(iso))} style={{ gridRow: 1, gridColumn: i + 2 }} />
            ))}
            {ferias
              .filter((f) => f.usuarioId === pessoa.id && (f.status === 'APROVADA' || f.status === 'PENDENTE'))
              .map((f) => {
                const de = f.dataInicio < inicio ? inicio : f.dataInicio;
                const ate = f.dataFim > fim ? fim : f.dataFim;
                const colInicio = diffDias(inicio, de) + 2;
                const colFim = diffDias(inicio, ate) + 3;
                const rotulo = `${pessoa.nome}: ${formatarData(f.dataInicio)} a ${formatarData(f.dataFim)}, ${f.dias} dias, ${STATUS_ROTULO[f.status]}`;
                return (
                  <div
                    key={f.id}
                    role="img"
                    aria-label={rotulo}
                    title={rotulo}
                    style={{ gridRow: 1, gridColumn: `${colInicio} / ${colFim}` }}
                    className={cn(
                      'z-10 my-1.5 flex items-center overflow-hidden rounded-md px-2 text-xs font-medium',
                      f.status === 'APROVADA' ? 'bg-brand text-brand-fg' : 'listras border-2 border-brand text-brand-strong',
                    )}
                  >
                    <span className="truncate">{f.dias}d</span>
                  </div>
                );
              })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-surface px-4 py-2.5 text-xs text-muted">
        <span className="flex items-center gap-2">
          <span className="h-3 w-6 rounded bg-brand" aria-hidden /> Aprovada
        </span>
        <span className="flex items-center gap-2">
          <span className="listras h-3 w-6 rounded border-2 border-brand" aria-hidden /> Pendente
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-6 rounded bg-bad-soft" aria-hidden /> Limite do setor atingido
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-6 rounded bg-warn-soft" aria-hidden /> Aprovar os pendentes ultrapassaria o limite
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-6 rounded bg-brand-soft" aria-hidden /> Feriado
        </span>
      </div>
    </div>
  );
}