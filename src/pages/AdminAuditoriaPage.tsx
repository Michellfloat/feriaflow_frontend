import { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { Paginacao } from '../components/ui/Pagination';
import { useAsync } from '../hooks/useAsync';
import { formatarDataHora } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { ACAO_ROTULO } from '../lib/format';
import { auditoriaService } from '../services/auditoria';
import { setoresService } from '../services/setores';
import type { AcaoAuditoria } from '../types';

const TAMANHO_PAGINA = 20;

export default function AdminAuditoriaPage() {
  const [acao, setAcao] = useState<AcaoAuditoria | ''>('');
  const [setorId, setSetorId] = useState('');
  const [busca, setBusca] = useState('');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [pagina, setPagina] = useState(0);

  const setores = useAsync(() => setoresService.listar(), []);
  const registros = useAsync(
    () =>
      auditoriaService.consultar({
        ...(acao && { acao }),
        ...(setorId && { setorId: Number(setorId) }),
        ...(busca.trim() && { busca: busca.trim() }),
        ...(de && { de }),
        ...(ate && { ate }),
        page: pagina,
        size: TAMANHO_PAGINA,
      }),
    [acao, setorId, busca, de, ate, pagina],
  );

  const mudar = (fn: () => void) => {
    fn();
    setPagina(0);
  };

  const dados = registros.data;

  return (
    <>
      <PageHeader
        titulo="Auditoria"
        descricao="Trilha completa de segurança e operação: logins, trocas de senha, aprovações, cancelamentos e alterações cadastrais."
      />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            rotulo="Buscar"
            type="search"
            placeholder="Nome, detalhe ou IP…"
            value={busca}
            onChange={(e) => mudar(() => setBusca(e.target.value))}
          />
          <Select rotulo="Ação" value={acao} onChange={(e) => mudar(() => setAcao(e.target.value as AcaoAuditoria | ''))}>
            <option value="">Todas</option>
            {(Object.keys(ACAO_ROTULO) as AcaoAuditoria[]).map((a) => (
              <option key={a} value={a}>
                {ACAO_ROTULO[a]}
              </option>
            ))}
          </Select>
          <Select rotulo="Setor" value={setorId} onChange={(e) => mudar(() => setSetorId(e.target.value))}>
            <option value="">Todos</option>
            {(setores.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </Select>
          <Input rotulo="De" type="date" value={de} max={ate || undefined} onChange={(e) => mudar(() => setDe(e.target.value))} />
          <Input rotulo="Até" type="date" value={ate} min={de || undefined} onChange={(e) => mudar(() => setAte(e.target.value))} />
        </div>
      </Card>

      {registros.erro ? (
        <Alerta tom="erro">{mensagemDeErro(registros.erro)}</Alerta>
      ) : !dados ? (
        <Carregando />
      ) : dados.content.length === 0 ? (
        <Card>
          <EstadoVazio titulo="Nenhum registro encontrado" descricao="Ajuste os filtros para ver outros eventos." />
        </Card>
      ) : (
        <div className="space-y-3">
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead className="border-b border-border bg-surface text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Quando</th>
                  <th className="px-4 py-3 font-medium">Quem</th>
                  <th className="px-4 py-3 font-medium">Ação</th>
                  <th className="px-4 py-3 font-medium">IP de origem</th>
                  <th className="px-4 py-3 font-medium">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dados.content.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted">{formatarDataHora(r.ocorridoEm)}</td>
                    <td className="px-4 py-3 font-medium">{r.atorNome}</td>
                    <td className="whitespace-nowrap px-4 py-3">{ACAO_ROTULO[r.acao] ?? r.acao}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{r.ipOrigem ?? '—'}</td>
                    <td className="px-4 py-3 text-muted">{r.detalhes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Paginacao pagina={dados.page} totalPaginas={dados.totalPages} total={dados.totalElements} onMudar={setPagina} />
        </div>
      )}
    </>
  );
}