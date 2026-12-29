import { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Download, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { plural } from '../lib/format';
import { riscoFeriasService } from '../services/riscoFerias';
import type { ItemRiscoFerias, NivelRiscoFerias } from '../types';

const NIVEL_ROTULO: Record<NivelRiscoFerias, string> = {
  VENCIDO: 'Vencido',
  CRITICO: 'Crítico (≤ 30d)',
  ALERTA: 'Alerta (31–60d)',
  ATENCAO: 'Atenção',
};

const JANELAS_DIAS = [30, 60, 90, 120, 180];

function escaparCsv(valor: string | number | null | undefined, texto = false): string {
  if (valor === null || valor === undefined) return '""';
  let str = String(valor);
  if (texto && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function exportarCsv(itens: ItemRiscoFerias[], referencia: string) {
  const cabecalho = [
    'Colaborador',
    'E-mail',
    'Setor',
    'Cargo',
    'Nível',
    'Aquisitivo Início',
    'Aquisitivo Fim',
    'Concessivo Fim',
    'Dias para Vencer',
    'Saldo (dias)',
    'Pendentes (dias)',
    'Aprovados (dias)',
    'Cobertura Pendente',
  ];

  const linhas = itens.map((i) =>
    [
      escaparCsv(i.usuarioNome, true),
      escaparCsv(i.usuarioEmail, true),
      escaparCsv(i.setorNome ?? '', true),
      escaparCsv(i.cargoNome ?? '', true),
      escaparCsv(NIVEL_ROTULO[i.nivel], true),
      escaparCsv(formatarData(i.aquisitivoInicio), true),
      escaparCsv(formatarData(i.aquisitivoFim), true),
      escaparCsv(formatarData(i.concessivoFim), true),
      escaparCsv(i.diasParaVencer),
      escaparCsv(i.saldo),
      escaparCsv(i.pendentes),
      escaparCsv(i.aprovados),
      escaparCsv(i.coberturaPendente ? 'Sim' : 'Não', true),
    ].join(';'),
  );

  const csv = `\uFEFF${[cabecalho.map((c) => escaparCsv(c, true)).join(';'), ...linhas].join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `risco-ferias-${referencia}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function prazoTexto(dias: number): string {
  if (dias < 0) return `Vencido há ${plural(Math.abs(dias), 'dia', 'dias')}`;
  if (dias === 0) return 'Vence hoje';
  return `Vence em ${plural(dias, 'dia', 'dias')}`;
}

export default function RiscoFeriasPage() {
  const { geridos } = useAuth();
  const [setorId, setSetorId] = useState<number | ''>('');
  const [diasLimite, setDiasLimite] = useState(90);
  const [nivelFiltro, setNivelFiltro] = useState<NivelRiscoFerias | ''>('');
  const [busca, setBusca] = useState('');
  const [apenasSemCobertura, setApenasSemCobertura] = useState(false);

  const painel = useAsync(
    () =>
      riscoFeriasService.consultar({
        setorId: setorId === '' ? undefined : setorId,
        diasLimite,
      }),
    [setorId, diasLimite],
  );

  const dados = painel.data;

  const itensFiltrados = useMemo(() => {
    const lista = dados?.itens ?? [];
    const termo = busca.trim().toLowerCase();
    return lista.filter((item) => {
      if (nivelFiltro !== '' && item.nivel !== nivelFiltro) return false;
      if (apenasSemCobertura && item.coberturaPendente) return false;
      if (!termo) return true;
      return (
        item.usuarioNome.toLowerCase().includes(termo) ||
        item.usuarioEmail.toLowerCase().includes(termo) ||
        (item.cargoNome ?? '').toLowerCase().includes(termo) ||
        (item.setorNome ?? '').toLowerCase().includes(termo)
      );
    });
  }, [dados?.itens, nivelFiltro, apenasSemCobertura, busca]);

  return (
    <>
      <PageHeader
        titulo="Risco de vencimento de férias"
        descricao="Acompanhe períodos concessivos vencidos ou próximos do limite para evitar férias em dobro."
      />

      <div className="space-y-6">
        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {geridos.length > 1 && (
              <Select
                rotulo="Setor"
                value={setorId}
                onChange={(e) => setSetorId(e.target.value === '' ? '' : Number(e.target.value))}
              >
                <option value="">Todos os meus setores</option>
                {geridos.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </Select>
            )}

            <Select
              rotulo="Janela de vencimento"
              value={String(diasLimite)}
              onChange={(e) => setDiasLimite(Number(e.target.value))}
            >
              {JANELAS_DIAS.map((d) => (
                <option key={d} value={d}>
                  Até {d} dias
                </option>
              ))}
            </Select>

            <Select
              rotulo="Nível de risco"
              value={nivelFiltro}
              onChange={(e) => setNivelFiltro(e.target.value as NivelRiscoFerias | '')}
            >
              <option value="">Todos os níveis</option>
              <option value="VENCIDO">Vencido</option>
              <option value="CRITICO">Crítico (≤ 30d)</option>
              <option value="ALERTA">Alerta (31–60d)</option>
              <option value="ATENCAO">Atenção</option>
            </Select>

            <Input
              rotulo="Buscar"
              placeholder="Nome, e-mail ou cargo"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={apenasSemCobertura}
                onChange={(e) => setApenasSemCobertura(e.target.checked)}
                className="size-4 rounded border-border accent-brand"
              />
              Apenas sem pedido pendente cobrindo o saldo
            </label>

            <div className="flex flex-wrap gap-2">
              <Button variante="secundario" tamanho="sm" onClick={painel.recarregar} disabled={painel.carregando}>
                <RefreshCw className="size-4" aria-hidden /> Atualizar
              </Button>
              <Button
                variante="secundario"
                tamanho="sm"
                disabled={itensFiltrados.length === 0 || !dados}
                onClick={() => dados && exportarCsv(itensFiltrados, dados.referencia)}
              >
                <Download className="size-4" aria-hidden /> Exportar CSV
              </Button>
            </div>
          </div>
        </Card>

        {painel.carregando && !dados ? (
          <Carregando texto="Analisando períodos concessivos…" />
        ) : painel.erro ? (
          <Alerta tom="erro">{mensagemDeErro(painel.erro)}</Alerta>
        ) : !dados || !dados.cltHabilitada ? (
          <Card>
            <EstadoVazio
              titulo="Controle CLT desabilitado"
              descricao="Ative a validação de períodos aquisitivos/concessivos no Back-End para monitorar vencimentos."
            />
          </Card>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Vencidos</span>
                  <ShieldAlert className="size-4 text-red-600 dark:text-red-400" aria-hidden />
                </div>
                <p className="mt-1 text-2xl font-bold tabular-nums text-red-700 dark:text-red-300">
                  {dados.totalVencidos}
                </p>
                <p className="mt-0.5 text-xs text-muted">Risco imediato de dobra</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Críticos (≤ 30d)</span>
                  <AlertTriangle className="size-4 text-orange-600 dark:text-orange-400" aria-hidden />
                </div>
                <p className="mt-1 text-2xl font-bold tabular-nums">{dados.totalCriticos}</p>
                <p className="mt-0.5 text-xs text-muted">Agendar imediatamente</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Alerta (31–60d)</span>
                  <Clock className="size-4 text-amber-600 dark:text-amber-400" aria-hidden />
                </div>
                <p className="mt-1 text-2xl font-bold tabular-nums">{dados.totalAlerta}</p>
                <p className="mt-0.5 text-xs text-muted">Priorizar no planejamento</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Atenção (61+ dias)</span>
                  <ShieldCheck className="size-4 text-brand" aria-hidden />
                </div>
                <p className="mt-1 text-2xl font-bold tabular-nums">{dados.totalAtencao}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Janela de {dados.diasLimite} dias · {dados.totalComPendente} com pendência
                </p>
              </Card>
            </div>

            {dados.totalSemDataAdmissao > 0 && (
              <Alerta tom="aviso" titulo="Colaboradores fora do cálculo CLT">
                {plural(dados.totalSemDataAdmissao, 'colaborador ativo está', 'colaboradores ativos estão')} sem data de admissão cadastrada e não entra(m) na análise de vencimento.
              </Alerta>
            )}

            {itensFiltrados.length === 0 ? (
              <Card>
                <EstadoVazio
                  titulo="Nenhum período em risco para os filtros selecionados"
                  descricao={`Referência ${formatarData(dados.referencia)} · ${plural(dados.totalColaboradoresAvaliados, 'colaborador avaliado', 'colaboradores avaliados')}.`}
                />
              </Card>
            ) : (
              <Card className="overflow-x-auto">
                <table className="w-full min-w-[56rem] text-left text-sm">
                  <thead className="border-b border-border bg-surface text-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">Colaborador</th>
                      <th className="px-4 py-3 font-medium">Setor / Classe</th>
                      <th className="px-4 py-3 font-medium">Período aquisitivo</th>
                      <th className="px-4 py-3 font-medium">Limite concessivo</th>
                      <th className="px-4 py-3 font-medium">Saldo</th>
                      <th className="px-4 py-3 font-medium">Situação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {itensFiltrados.map((item) => (
                      <tr key={`${item.usuarioId}-${item.aquisitivoInicio}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar nome={item.usuarioNome} tamanho="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-medium">{item.usuarioNome}</p>
                              <p className="truncate text-xs text-muted">{item.usuarioEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.setorNome ?? '—'}</p>
                          <p className="text-xs text-muted">{item.cargoNome ?? 'Sem classe'}</p>
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums text-muted">
                          {formatarData(item.aquisitivoInicio)} a {formatarData(item.aquisitivoFim)}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <p className="font-medium">{formatarData(item.concessivoFim)}</p>
                          <p className="text-xs text-muted">{prazoTexto(item.diasParaVencer)}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <p className="font-semibold">{plural(item.saldo, 'dia', 'dias')}</p>
                          <p className="text-xs text-muted">
                            {item.pendentes > 0 ? `${item.pendentes} pendente(s)` : `${item.aprovados}/${item.direitoDias} aprovados`}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            {item.nivel === 'VENCIDO' ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
                                <ShieldAlert className="size-3" aria-hidden /> {NIVEL_ROTULO[item.nivel]}
                              </span>
                            ) : item.nivel === 'CRITICO' ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/10 px-2.5 py-0.5 text-xs font-medium text-orange-800 dark:text-orange-300">
                                <AlertTriangle className="size-3" aria-hidden /> {NIVEL_ROTULO[item.nivel]}
                              </span>
                            ) : item.nivel === 'ALERTA' ? (
                              <Badge tom="aviso">{NIVEL_ROTULO[item.nivel]}</Badge>
                            ) : (
                              <Badge>{NIVEL_ROTULO[item.nivel]}</Badge>
                            )}
                            {item.coberturaPendente && <Badge tom="ok">Pedido pendente cobre saldo</Badge>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </>
        )}
      </div>
    </>
  );
}