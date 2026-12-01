import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Badge, type Tom } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { useSetorSelecionado } from '../hooks/useSetorSelecionado';
import { addDias, formatarData, hojeISO } from '../lib/dates';
import { errosDeCampo, mensagemDeErro } from '../lib/errors';
import { plural } from '../lib/format';
import { delegacoesService } from '../services/delegacoes';
import { setoresService } from '../services/setores';
import type { Delegacao } from '../types';

function situacao(d: Delegacao, hoje: string): { rotulo: string; tom: Tom } {
  if (!d.ativa) return { rotulo: 'Revogada', tom: 'neutro' };
  if (d.vigente) return { rotulo: 'Em vigor', tom: 'ok' };
  if (hoje > d.dataFim) return { rotulo: 'Encerrada', tom: 'neutro' };
  if (hoje < d.dataInicio) return { rotulo: 'Agendada', tom: 'marca' };
  return { rotulo: 'Sem efeito (o gestor do setor mudou)', tom: 'aviso' };
}

export default function GestorSetorPage() {
  const { usuario, ehAdmin, recarregarGeridos } = useAuth();
  const toast = useToast();
  const { setor, setores, selecionar } = useSetorSelecionado();
  const hoje = hojeISO();

  const [limite, setLimite] = useState('');
  const [salvandoLimite, setSalvandoLimite] = useState(false);
  const [erroLimite, setErroLimite] = useState<string | undefined>();

  const membros = useAsync(() => (setor ? setoresService.membros(setor.id) : Promise.resolve([])), [setor?.id]);
  const delegacoes = useAsync(() => delegacoesService.listar(), []);

  const [substituto, setSubstituto] = useState('');
  const [inicio, setInicio] = useState(hoje);
  const [fim, setFim] = useState(addDias(hoje, 14));
  const [criando, setCriando] = useState(false);
  const [errosForm, setErrosForm] = useState<Record<string, string>>({});
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [aRevogar, setARevogar] = useState<Delegacao | null>(null);
  const [revogando, setRevogando] = useState(false);

  useEffect(() => {
    if (setor) setLimite(String(setor.limiteSimultaneo));
    setSubstituto('');
    setErroForm(null);
  }, [setor?.id, setor?.limiteSimultaneo]);

  if (!setor || !usuario) {
    return <Alerta tom="aviso">Você não gere nenhum setor no momento.</Alerta>;
  }

  // Só o gestor titular (ou o RH) altera o limite e concede delegações. O substituto apenas decide pedidos.
  const titular = ehAdmin || setor.gestorId === usuario.id;
  const lista = (delegacoes.data ?? []).filter((d) => d.setorId === setor.id);
  const candidatos = (membros.data ?? []).filter((m) => m.id !== setor.gestorId);
  const limiteNumero = Number(limite);
  const limiteValido = Number.isInteger(limiteNumero) && limiteNumero >= 1 && limiteNumero <= 1000;

  async function salvarLimite(e: FormEvent) {
    e.preventDefault();
    if (!setor || !limiteValido) return;
    setSalvandoLimite(true);
    setErroLimite(undefined);
    try {
      await setoresService.alterarLimite(setor.id, limiteNumero);
      await recarregarGeridos();
      toast.sucesso(`Limite do setor ${setor.nome} atualizado para ${plural(limiteNumero, 'pessoa', 'pessoas')}.`);
    } catch (err) {
      setErroLimite(errosDeCampo(err).limiteSimultaneo ?? mensagemDeErro(err));
    } finally {
      setSalvandoLimite(false);
    }
  }

  async function criarDelegacao(e: FormEvent) {
    e.preventDefault();
    if (!setor) return;
    setCriando(true);
    setErroForm(null);
    setErrosForm({});
    try {
      await delegacoesService.criar({ setorId: setor.id, substitutoId: Number(substituto), dataInicio: inicio, dataFim: fim });
      toast.sucesso('Substituto definido.');
      setSubstituto('');
      delegacoes.recarregar();
    } catch (err) {
      setErroForm(mensagemDeErro(err));
      setErrosForm(errosDeCampo(err));
    } finally {
      setCriando(false);
    }
  }

  async function revogar() {
    if (!aRevogar) return;
    setRevogando(true);
    try {
      await delegacoesService.revogar(aRevogar.id);
      toast.sucesso('Delegação revogada.');
      setARevogar(null);
      delegacoes.recarregar();
    } catch (err) {
      toast.erro(mensagemDeErro(err));
    } finally {
      setRevogando(false);
    }
  }

  return (
    <>
      <PageHeader titulo="Configuração do setor" descricao="Defina quantas pessoas podem estar de férias ao mesmo tempo e quem decide pedidos quando você estiver ausente." />

      {setores.length > 1 && (
        <div className="mb-4 max-w-64">
          <Select rotulo="Setor" value={setor.id} onChange={(e) => selecionar(Number(e.target.value))}>
            {setores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </Select>
        </div>
      )}

      {!titular && (
        <Alerta tom="info" className="mb-4">
          Você decide pedidos deste setor por delegação. Só o gestor titular ({setor.gestorNome ?? '—'}) ou o RH altera o limite e define substitutos.
        </Alerta>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold">Limite de férias simultâneas</h2>
          <p className="mb-4 mt-1 text-sm text-muted">
            Hoje: <strong className="text-fg">{plural(setor.limiteSimultaneo, 'pessoa', 'pessoas')}</strong> do setor {setor.nome} podem estar fora ao mesmo tempo. A mudança vale para as próximas decisões; férias já aprovadas continuam valendo.
          </p>
          <form onSubmit={salvarLimite} className="flex items-start gap-3" noValidate>
            <div className="w-40">
              <Input
                rotulo="Número de pessoas"
                type="number"
                min={1}
                max={1000}
                inputMode="numeric"
                value={limite}
                disabled={!titular}
                onChange={(e) => setLimite(e.target.value)}
                erro={erroLimite ?? (!limiteValido && limite !== '' ? 'Use um número de 1 a 1000.' : undefined)}
              />
            </div>
            <Button type="submit" className="mt-[1.65rem]" carregando={salvandoLimite} disabled={!titular || !limiteValido || limiteNumero === setor.limiteSimultaneo}>
              Salvar limite
            </Button>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">Substituto para aprovações</h2>
          <p className="mb-4 mt-1 text-sm text-muted">
            Durante o período escolhido, o substituto vê a fila e o calendário e pode aprovar ou rejeitar pedidos deste setor (menos os dele mesmo).
          </p>
          {titular ? (
            <form onSubmit={criarDelegacao} className="space-y-3" noValidate>
              {erroForm && <Alerta tom="erro">{erroForm}</Alerta>}
              {membros.carregando ? (
                <Carregando />
              ) : (
                <Select rotulo="Quem substitui" value={substituto} onChange={(e) => setSubstituto(e.target.value)} erro={errosForm.substitutoId}>
                  <option value="">Escolha uma pessoa</option>
                  {candidatos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
                </Select>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Input rotulo="De" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} erro={errosForm.dataInicio} />
                <Input rotulo="Até" type="date" min={inicio} value={fim} onChange={(e) => setFim(e.target.value)} erro={errosForm.dataFim} />
              </div>
              <Button type="submit" carregando={criando} disabled={!substituto || !inicio || !fim || fim < inicio}>
                Definir substituto
              </Button>
            </form>
          ) : null}
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <h2 className="font-semibold">Delegações do setor {setor.nome}</h2>
        </div>
        {delegacoes.carregando && !delegacoes.data ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <EstadoVazio titulo="Nenhum substituto definido" descricao="Quando você definir um substituto, ele aparece aqui." />
        ) : (
          <ul className="divide-y divide-border">
            {lista.map((d) => {
              const s = situacao(d, hoje);
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{d.substitutoNome}</p>
                    <p className="text-muted">
                      {formatarData(d.dataInicio)} a {formatarData(d.dataFim)} · titular: {d.gestorNome}
                    </p>
                  </div>
                  <Badge tom={s.tom}>{s.rotulo}</Badge>
                  {titular && d.ativa && (
                    <Button variante="fantasma" tamanho="sm" onClick={() => setARevogar(d)} aria-label={`Revogar delegação de ${d.substitutoNome}`}>
                      <Trash2 className="size-4" aria-hidden /> Revogar
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        aberto={aRevogar !== null}
        titulo="Revogar delegação?"
        mensagem={aRevogar ? `${aRevogar.substitutoNome} perde imediatamente o poder de decidir pedidos deste setor.` : ''}
        confirmar="Revogar"
        perigo
        carregando={revogando}
        onConfirmar={revogar}
        onCancelar={() => setARevogar(null)}
      />
    </>
  );
}