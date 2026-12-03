import { useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Checkbox, Input } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { dataPorExtenso, formatarData } from '../lib/dates';
import { errosDeCampo, mensagemDeErro } from '../lib/errors';
import { feriadosService } from '../services/feriados';
import type { Feriado } from '../types';

export default function AdminFeriadosPage() {
  const toast = useToast();
  const [ano, setAno] = useState(new Date().getFullYear());
  const lista = useAsync(() => feriadosService.listar(ano), [ano]);

  const [data, setData] = useState('');
  const [nome, setNome] = useState('');
  const [recorrente, setRecorrente] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({});
  const [aRemover, setARemover] = useState<Feriado | null>(null);
  const [removendo, setRemovendo] = useState(false);

  async function criar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setErrosCampo({});
    try {
      await feriadosService.criar({ data, nome: nome.trim(), recorrente });
      toast.sucesso('Feriado cadastrado.');
      setData('');
      setNome('');
      setRecorrente(false);
      lista.recarregar();
    } catch (err) {
      setErro(mensagemDeErro(err));
      setErrosCampo(errosDeCampo(err));
    } finally {
      setSalvando(false);
    }
  }

  async function remover() {
    if (!aRemover?.id) return;
    setRemovendo(true);
    try {
      await feriadosService.remover(aRemover.id);
      toast.sucesso('Feriado removido.');
      setARemover(null);
      lista.recarregar();
    } catch (err) {
      toast.erro(mensagemDeErro(err));
      setARemover(null);
    } finally {
      setRemovendo(false);
    }
  }

  return (
    <>
      <PageHeader
        titulo="Feriados"
        descricao="Os feriados nacionais vêm da BrasilAPI. Cadastre aqui os municipais e estaduais: eles passam a bloquear início de férias nos 2 dias anteriores e aparecem no calendário."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          <div className="flex items-center gap-1">
            <Button variante="secundario" onClick={() => setAno((a) => a - 1)} aria-label="Ano anterior">
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
            <h2 className="min-w-20 text-center text-lg font-semibold tabular-nums" aria-live="polite">
              {ano}
            </h2>
            <Button variante="secundario" onClick={() => setAno((a) => a + 1)} aria-label="Próximo ano">
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>

          {lista.erro ? (
            <Alerta tom="erro">{mensagemDeErro(lista.erro)}</Alerta>
          ) : lista.carregando && !lista.data ? (
            <Carregando />
          ) : (lista.data ?? []).length === 0 ? (
            <Card>
              <EstadoVazio titulo="Nenhum feriado neste ano" />
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <ul className="divide-y divide-border">
                {(lista.data ?? []).map((f) => (
                  <li key={`${f.data}-${f.nome}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <span className="w-24 shrink-0 font-medium tabular-nums" title={dataPorExtenso(f.data)}>
                      {formatarData(f.data).slice(0, 5)}
                    </span>
                    <span className="min-w-0 flex-1">{f.nome}</span>
                    {f.origem === 'LOCAL' ? <Badge tom="marca">Local{f.recorrente ? ' · todo ano' : ''}</Badge> : <Badge>Nacional</Badge>}
                    {f.origem === 'LOCAL' && f.id !== null && (
                      <Button variante="fantasma" tamanho="sm" onClick={() => setARemover(f)} aria-label={`Remover ${f.nome}`}>
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card className="h-fit p-5">
          <h2 className="mb-4 font-semibold">Novo feriado local</h2>
          <form onSubmit={criar} className="space-y-4" noValidate>
            {erro && <Alerta tom="erro">{erro}</Alerta>}
            <Input rotulo="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} erro={errosCampo.data} />
            <Input rotulo="Nome" value={nome} maxLength={150} placeholder="Ex.: Aniversário da cidade" onChange={(e) => setNome(e.target.value)} erro={errosCampo.nome} />
            <Checkbox rotulo="Repete todo ano na mesma data" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} />
            <Button type="submit" className="w-full" carregando={salvando} disabled={!data || nome.trim().length === 0}>
              Cadastrar feriado
            </Button>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        aberto={aRemover !== null}
        titulo="Remover feriado?"
        mensagem={aRemover ? `${aRemover.nome} (${formatarData(aRemover.data)}) deixa de ser considerado nas regras de férias.` : ''}
        confirmar="Remover"
        perigo
        carregando={removendo}
        onConfirmar={remover}
        onCancelar={() => setARemover(null)}
      />
    </>
  );
}
