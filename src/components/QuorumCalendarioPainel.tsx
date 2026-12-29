import { useState } from 'react';
import { AlertTriangle, Clock, ShieldCheck, Users } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { Select } from './ui/Field';
import { Alerta, Carregando, EstadoVazio } from './ui/feedback';
import { useAsync } from '../hooks/useAsync';
import { formatarData } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { plural } from '../lib/format';
import { feriasService } from '../services/ferias';
import type { QuorumDiaCalendario } from '../types';

export interface QuorumCalendarioPainelProps {
  setorId: number;
  inicio: string;
  fim: string;
  versao?: number;
}

function diaMesCurto(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export function QuorumCalendarioPainel({ setorId, inicio, fim, versao = 0 }: QuorumCalendarioPainelProps) {
  const [cargoFiltro, setCargoFiltro] = useState<string>('');
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);

  const consulta = useAsync(
    () => feriasService.calendarioQuorum(setorId, inicio, fim),
    [setorId, inicio, fim, versao],
  );

  if (consulta.carregando && !consulta.data) {
    return (
      <Card className="p-4">
        <Carregando texto="Calculando quórum por classe no período…" />
      </Card>
    );
  }

  if (consulta.erro) {
    return <Alerta tom="erro">{mensagemDeErro(consulta.erro)}</Alerta>;
  }

  const dados = consulta.data;
  if (!dados || dados.cargos.length === 0) {
    return (
      <Card className="p-4">
        <EstadoVazio
          titulo="Nenhum quórum mínimo configurado neste setor"
          descricao="Configure o quórum por classe em Escala Rodízio para acompanhar gargalos por cargo diretamente no calendário."
        />
      </Card>
    );
  }

  const cargoIdSelecionado =
    cargoFiltro !== '' && dados.cargos.some((c) => String(c.cargoId) === cargoFiltro)
      ? Number(cargoFiltro)
      : null;

  const cargosResumo =
    cargoIdSelecionado !== null
      ? dados.cargos.filter((c) => c.cargoId === cargoIdSelecionado)
      : dados.cargos;

  const diasFiltrados: QuorumDiaCalendario[] = dados.dias.flatMap((d) => {
    if (cargoIdSelecionado === null) {
      return [d];
    }
    const cargoDia = d.cargos.find((c) => c.cargoId === cargoIdSelecionado);
    if (!cargoDia) {
      return [];
    }
    const temAtividade =
      cargoDia.emFeriasAprovadas > 0 ||
      cargoDia.pendentes > 0 ||
      cargoDia.abaixoQuorum ||
      cargoDia.riscoPendente;
    if (!temAtividade) {
      return [];
    }
    return [
      {
        data: d.data,
        possuiViolacao: cargoDia.abaixoQuorum,
        possuiRiscoPendente: cargoDia.riscoPendente,
        cargos: [cargoDia],
      },
    ];
  });

  const diaAtivo =
    diasFiltrados.find((d) => d.data === diaSelecionado) ??
    diasFiltrados.find((d) => d.possuiViolacao) ??
    diasFiltrados.find((d) => d.possuiRiscoPendente) ??
    diasFiltrados[0] ??
    null;

  return (
    <section aria-labelledby="titulo-quorum-calendario" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="titulo-quorum-calendario" className="text-base font-semibold">
            Quórum por classe no período
          </h2>
          <p className="text-xs text-muted">
            {formatarData(dados.inicio)} a {formatarData(dados.fim)} · visualize dias abaixo do mínimo ou com risco por solicitações pendentes.
          </p>
        </div>

        {dados.cargos.length > 1 && (
          <div className="w-full sm:w-64">
            <Select
              rotulo="Filtrar por classe"
              value={cargoIdSelecionado !== null ? String(cargoIdSelecionado) : ''}
              onChange={(e) => {
                setCargoFiltro(e.target.value);
                setDiaSelecionado(null);
              }}
            >
              <option value="">Todas as classes configuradas</option>
              {dados.cargos.map((c) => (
                <option key={c.cargoId} value={c.cargoId}>
                  {c.cargoNome} (mín. {c.quorumMinimo})
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {/* Resumo por classe */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cargosResumo.map((c) => (
          <Card key={c.cargoId} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{c.cargoNome}</p>
                <p className="text-xs text-muted">
                  Nível {c.nivelHierarquico} · efetivo ativo: {c.totalAtivos}
                </p>
              </div>
              {c.diasAbaixoQuorum > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
                  <AlertTriangle className="size-3" aria-hidden />
                  {plural(c.diasAbaixoQuorum, 'dia crítico', 'dias críticos')}
                </span>
              ) : c.diasRiscoPendente > 0 ? (
                <Badge tom="aviso">
                  <Clock className="mr-1 inline size-3" aria-hidden />
                  {plural(c.diasRiscoPendente, 'dia em risco', 'dias em risco')}
                </Badge>
              ) : (
                <Badge tom="ok">
                  <ShieldCheck className="mr-1 inline size-3" aria-hidden />
                  Coberto
                </Badge>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-surface p-2.5 text-center text-xs">
              <div>
                <p className="text-muted">Mínimo</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">{c.quorumMinimo}</p>
              </div>
              <div>
                <p className="text-muted">Abaixo</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">{c.diasAbaixoQuorum}</p>
              </div>
              <div>
                <p className="text-muted">Risco pend.</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">{c.diasRiscoPendente}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Dias com movimentação / alerta */}
      {diasFiltrados.length === 0 ? (
        <Card className="p-4">
          <EstadoVazio
            titulo="Sem ausências ou riscos no período"
            descricao="Nenhuma férias aprovada, pendente ou violação de quórum foi encontrada para a classe selecionada neste intervalo."
          />
        </Card>
      ) : (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Dias com ausências ou risco ({diasFiltrados.length})
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-red-500" aria-hidden /> Abaixo do mínimo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-amber-500" aria-hidden /> Risco se pendentes aprovadas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-500" aria-hidden /> Dentro do quórum
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {diasFiltrados.map((d) => {
              const selecionado = diaAtivo?.data === d.data;
              const statusRotulo = d.possuiViolacao
                ? 'Abaixo do mínimo'
                : d.possuiRiscoPendente
                  ? 'Risco pendente'
                  : 'Dentro do quórum';
              const estiloCor = d.possuiViolacao
                ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                : d.possuiRiscoPendente
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300';

              return (
                <button
                  key={d.data}
                  type="button"
                  aria-pressed={selecionado}
                  aria-label={`${formatarData(d.data)} — ${statusRotulo}`}
                  onClick={() => setDiaSelecionado(d.data)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums transition ${estiloCor} ${
                    selecionado ? 'ring-2 ring-brand ring-offset-1' : 'hover:opacity-85'
                  }`}
                >
                  {diaMesCurto(d.data)}
                </button>
              );
            })}
          </div>

          {diaAtivo && (
            <div className="rounded-lg border border-border bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Detalhe de {formatarData(diaAtivo.data)}</p>
                {diaAtivo.possuiViolacao ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
                    <AlertTriangle className="size-3" aria-hidden /> Abaixo do mínimo
                  </span>
                ) : diaAtivo.possuiRiscoPendente ? (
                  <Badge tom="aviso">Risco com pendentes</Badge>
                ) : (
                  <Badge tom="ok">Quórum atendido</Badge>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {diaAtivo.cargos.map((c) => (
                  <div key={c.cargoId} className="rounded-lg border border-border bg-bg p-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{c.cargoNome}</p>
                        <p className="text-xs text-muted">
                          Mínimo exigido: {c.quorumMinimo} · ativos restantes: {c.ativosRestantes}/{c.totalAtivos}
                        </p>
                      </div>
                      {c.abaixoQuorum ? (
                        <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
                          Abaixo
                        </span>
                      ) : c.riscoPendente ? (
                        <Badge tom="aviso">Risco</Badge>
                      ) : (
                        <Badge tom="ok">OK</Badge>
                      )}
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-muted">
                      <p className="flex items-center gap-1.5">
                        <Users className="size-3.5 shrink-0" aria-hidden />
                        <span>
                          Aprovadas ({c.emFeriasAprovadas}):{' '}
                          <strong className="font-medium text-fg">
                            {c.ausentesAprovados.length > 0 ? c.ausentesAprovados.join(', ') : 'nenhuma'}
                          </strong>
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="size-3.5 shrink-0" aria-hidden />
                        <span>
                          Pendentes ({c.pendentes}):{' '}
                          <strong className="font-medium text-fg">
                            {c.ausentesPendentes.length > 0 ? c.ausentesPendentes.join(', ') : 'nenhuma'}
                          </strong>
                        </span>
                      </p>
                      {c.pendentes > 0 && (
                        <p>
                          Se todas pendentes forem aprovadas: <strong className="text-fg">{c.ativosSeTodasAprovadas}</strong> ativo(s).
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}
    </section>
  );
}