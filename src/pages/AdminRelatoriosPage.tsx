import { useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData, nomeDoMes } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { relatoriosService, type FormatoRelatorio } from '../services/relatorios';
import { setoresService } from '../services/setores';

export default function AdminRelatoriosPage() {
  const toast = useToast();
  const agora = new Date();
  const [ano, setAno] = useState(String(agora.getFullYear()));
  const [mes, setMes] = useState(String(agora.getMonth() + 1));
  const [setorId, setSetorId] = useState('');
  const [exportando, setExportando] = useState<FormatoRelatorio | null>(null);

  const setores = useAsync(() => setoresService.listar(), []);
  const anoNumero = Number(ano);
  const periodoValido = Number.isInteger(anoNumero) && anoNumero >= 2000 && anoNumero <= 2100;

  const previa = useAsync(
    () => (periodoValido ? relatoriosService.previa(anoNumero, Number(mes), setorId ? Number(setorId) : undefined) : Promise.resolve(null)),
    [anoNumero, mes, setorId, periodoValido],
  );

  async function exportar(formato: FormatoRelatorio) {
    setExportando(formato);
    try {
      await relatoriosService.exportar(anoNumero, Number(mes), formato, setorId ? Number(setorId) : undefined);
    } catch (e) {
      toast.erro(mensagemDeErro(e));
    } finally {
      setExportando(null);
    }
  }

  const linhas = previa.data ?? [];
  const totalDiasNoMes = linhas.reduce((soma, l) => soma + l.diasNoMes, 0);

  return (
    <>
      <PageHeader titulo="Relatórios" descricao="Férias aprovadas do mês, prontas para enviar à contabilidade e ao RH." />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[8rem_12rem_1fr_auto]">
          <Input rotulo="Ano" type="number" min={2000} max={2100} value={ano} onChange={(e) => setAno(e.target.value)} erro={periodoValido ? undefined : 'Ano inválido'} />
          <Select rotulo="Mês" value={mes} onChange={(e) => setMes(e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {nomeDoMes(i).charAt(0).toUpperCase() + nomeDoMes(i).slice(1)}
              </option>
            ))}
          </Select>
          <Select rotulo="Setor" value={setorId} onChange={(e) => setSetorId(e.target.value)}>
            <option value="">Todos os setores</option>
            {(setores.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </Select>
          <div className="flex items-end gap-2">
            <Button variante="secundario" carregando={exportando === 'XLSX'} disabled={!periodoValido || exportando !== null} onClick={() => exportar('XLSX')}>
              <FileSpreadsheet className="size-4" aria-hidden /> Excel
            </Button>
            <Button variante="secundario" carregando={exportando === 'PDF'} disabled={!periodoValido || exportando !== null} onClick={() => exportar('PDF')}>
              <FileText className="size-4" aria-hidden /> PDF
            </Button>
          </div>
        </div>
      </Card>

      {previa.erro ? (
        <Alerta tom="erro">{mensagemDeErro(previa.erro)}</Alerta>
      ) : previa.carregando && !previa.data ? (
        <Carregando />
      ) : linhas.length === 0 ? (
        <Card>
          <EstadoVazio titulo="Sem férias aprovadas neste período" descricao="Escolha outro mês ou setor." />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-border bg-surface text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Colaborador</th>
                <th className="px-4 py-3 font-medium">Setor</th>
                <th className="px-4 py-3 font-medium">Período</th>
                <th className="px-4 py-3 text-right font-medium">Dias (total)</th>
                <th className="px-4 py-3 text-right font-medium">Dias no mês</th>
                <th className="px-4 py-3 font-medium">Aprovado por</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {linhas.map((l, i) => (
                <tr key={`${l.email}-${l.inicio}-${i}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{l.colaborador}</p>
                    <p className="text-xs text-muted">{l.email}</p>
                  </td>
                  <td className="px-4 py-3">{l.setor}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {formatarData(l.inicio)} a {formatarData(l.fim)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{l.diasTotais}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{l.diasNoMes}</td>
                  <td className="px-4 py-3">{l.aprovadoPor ?? '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-border bg-surface font-medium">
              <tr>
                <td className="px-4 py-3" colSpan={4}>
                  {linhas.length} {linhas.length === 1 ? 'registro' : 'registros'}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{totalDiasNoMes}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </Card>
      )}
    </>
  );
}
