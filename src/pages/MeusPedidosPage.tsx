import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Download, Plus } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData, formatarDataHora } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { plural, STATUS_ROTULO } from '../lib/format';
import { feriasService } from '../services/ferias';
import type { Ferias, StatusFerias } from '../types';

export default function MeusPedidosPage() {
  const toast = useToast();
  const [filtro, setFiltro] = useState<StatusFerias | ''>('');
  const lista = useAsync(() => feriasService.minhas(filtro || undefined), [filtro]);
  const [aCancelar, setACancelar] = useState<Ferias | null>(null);
  const [cancelando, setCancelando] = useState(false);

  async function cancelar() {
    if (!aCancelar) return;
    setCancelando(true);
    try {
      await feriasService.cancelar(aCancelar.id);
      toast.sucesso('Solicitação cancelada.');
      setACancelar(null);
      lista.recarregar();
    } catch (e) {
      toast.erro(mensagemDeErro(e));
    } finally {
      setCancelando(false);
    }
  }

  async function agenda(id?: number) {
    try {
      await (id ? feriasService.baixarIcsDoPedido(id) : feriasService.baixarIcsMinhas());
    } catch (e) {
      toast.erro(mensagemDeErro(e));
    }
  }

  const acoes = (f: Ferias) => (
    <div className="flex flex-wrap gap-2">
      {f.status === 'PENDENTE' && (
        <Button variante="secundario" tamanho="sm" onClick={() => setACancelar(f)}>
          Cancelar pedido
        </Button>
      )}
      {f.status === 'APROVADA' && (
        <Button variante="fantasma" tamanho="sm" onClick={() => agenda(f.id)}>
          <CalendarPlus className="size-4" aria-hidden /> Adicionar à agenda
        </Button>
      )}
    </div>
  );

  const detalhe = (f: Ferias) =>
    f.status === 'REJEITADA' ? (
      <span>
        Motivo: <span className="text-fg">{f.motivoRejeicao ?? '—'}</span>
        {f.decididoPorNome && <> · por {f.decididoPorNome}</>}
      </span>
    ) : f.status === 'APROVADA' ? (
      <span>Aprovada por {f.decididoPorNome ?? '—'} em {formatarDataHora(f.decididoEm)}</span>
    ) : (
      <span>Solicitada em {formatarDataHora(f.criadoEm)}</span>
    );

  return (
    <>
      <PageHeader
        titulo="Meus pedidos"
        descricao="Acompanhe o andamento das suas solicitações de férias."
        acoes={
          <>
            <Button variante="secundario" onClick={() => agenda()}>
              <Download className="size-4" aria-hidden /> Exportar agenda (.ics)
            </Button>
            <Link to="/solicitar" className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-brand-fg hover:bg-brand-strong">
              <Plus className="size-4" aria-hidden /> Solicitar férias
            </Link>
          </>
        }
      />

      <div className="mb-4 max-w-48">
        <Select rotulo="Status" value={filtro} onChange={(e) => setFiltro(e.target.value as StatusFerias | '')}>
          <option value="">Todos</option>
          {(Object.keys(STATUS_ROTULO) as StatusFerias[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_ROTULO[s]}
            </option>
          ))}
        </Select>
      </div>

      {lista.carregando && !lista.data ? (
        <Carregando />
      ) : lista.erro ? (
        <Alerta tom="erro">{mensagemDeErro(lista.erro)}</Alerta>
      ) : (lista.data ?? []).length === 0 ? (
        <Card>
          <EstadoVazio
            titulo="Nenhum pedido por aqui"
            descricao={filtro ? 'Não há pedidos com esse status.' : 'Quando você solicitar férias, elas aparecem nesta lista.'}
            acao={
              !filtro && (
                <Link to="/solicitar" className="font-medium text-brand hover:underline">
                  Solicitar férias
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Tabela (telas médias e grandes) */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Período</th>
                  <th className="px-4 py-3 font-medium">Dias</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Detalhes</th>
                  <th className="px-4 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(lista.data ?? []).map((f) => (
                  <tr key={f.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {formatarData(f.dataInicio)} a {formatarData(f.dataFim)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{f.dias}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="max-w-xs px-4 py-3 text-muted">{detalhe(f)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">{acoes(f)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Cartões (celular) */}
          <ul className="space-y-3 md:hidden">
            {(lista.data ?? []).map((f) => (
              <li key={f.id}>
                <Card className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">
                      {formatarData(f.dataInicio)} a {formatarData(f.dataFim)}
                    </p>
                    <StatusBadge status={f.status} />
                  </div>
                  <p className="text-sm text-muted">{plural(f.dias, 'dia', 'dias')}</p>
                  <p className="text-sm text-muted">{detalhe(f)}</p>
                  {acoes(f)}
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        aberto={aCancelar !== null}
        titulo="Cancelar este pedido?"
        mensagem={aCancelar ? `O pedido de ${formatarData(aCancelar.dataInicio)} a ${formatarData(aCancelar.dataFim)} será cancelado. Você poderá fazer um novo pedido depois.` : ''}
        confirmar="Cancelar pedido"
        perigo
        carregando={cancelando}
        onConfirmar={cancelar}
        onCancelar={() => setACancelar(null)}
      />
    </>
  );
}