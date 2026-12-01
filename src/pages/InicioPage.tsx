import { Link } from 'react-router-dom';
import { CalendarCheck, ClipboardCheck, FileBarChart, Users } from 'lucide-react';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Alerta, Carregando } from '../components/ui/feedback';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData, hojeISO } from '../lib/dates';
import { PERFIL_ROTULO, plural } from '../lib/format';
import { feriasService } from '../services/ferias';

export default function InicioPage() {
  const { usuario, podeGerir, ehAdmin } = useAuth();
  const temSetor = usuario?.setorId != null;

  const saldo = useAsync(() => (temSetor ? feriasService.saldo() : Promise.resolve(null)), [temSetor]);
  const minhas = useAsync(() => (temSetor ? feriasService.minhas() : Promise.resolve([])), [temSetor]);
  const pendentes = useAsync(() => (podeGerir ? feriasService.pendentes() : Promise.resolve([])), [podeGerir]);

  if (!usuario) return null;

  const hoje = hojeISO();
  const proxima = (minhas.data ?? [])
    .filter((f) => (f.status === 'APROVADA' || f.status === 'PENDENTE') && f.dataFim >= hoje)
    .sort((a, b) => a.dataInicio.localeCompare(b.dataInicio))[0];
  const totalSaldo = saldo.data?.periodos.reduce((soma, p) => soma + p.saldo, 0);

  return (
    <div className="space-y-6">
      {/* Cabeçalho do usuário */}
      <Card className="flex flex-wrap items-center gap-5 p-6">
        <Avatar nome={usuario.nome} foto={usuario.foto} tamanho="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">Olá, {usuario.nome}</h1>
          <p className="truncate text-muted">{usuario.email}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tom="marca">{PERFIL_ROTULO[usuario.perfil]}</Badge>
            {usuario.setorNome ? <Badge>Setor: {usuario.setorNome}</Badge> : <Badge tom="aviso">Sem setor</Badge>}
            {usuario.dataAdmissao && <Badge>Admissão: {formatarData(usuario.dataAdmissao)}</Badge>}
          </div>
        </div>
        <Link to="/perfil" className="text-sm font-medium text-brand hover:underline">
          Editar perfil
        </Link>
      </Card>

      {!temSetor && (
        <Alerta tom="aviso" titulo="Seu acesso ainda não está vinculado a um setor">
          {ehAdmin
            ? 'Como RH, você administra o sistema pelo menu Administração. Para pedir férias, vincule o seu usuário a um setor.'
            : 'Peça ao RH para vincular você a um setor. Depois disso você poderá solicitar férias.'}
        </Alerta>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {temSetor && (
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <CalendarCheck className="size-4 text-brand" aria-hidden /> Meu saldo de férias
            </h2>
            {saldo.carregando ? (
              <Carregando />
            ) : !saldo.data?.cltHabilitada ? (
              <p className="text-sm text-muted">O controle de saldo por período aquisitivo está desligado nesta empresa.</p>
            ) : !saldo.data.dataAdmissao ? (
              <p className="text-sm text-muted">Sua data de admissão ainda não foi cadastrada. Peça ao RH para poder solicitar férias.</p>
            ) : saldo.data.periodos.length === 0 ? (
              <p className="text-sm text-muted">
                Você completa o primeiro período aquisitivo em <strong className="text-fg">{formatarData(saldo.data.primeiraDataPermitida)}</strong>. A partir daí poderá pedir férias.
              </p>
            ) : (
              <>
                <p className="text-3xl font-semibold tabular-nums">{plural(totalSaldo ?? 0, 'dia', 'dias')}</p>
                <p className="mt-1 text-sm text-muted">disponíveis em {plural(saldo.data.periodos.length, 'período aquisitivo', 'períodos aquisitivos')}.</p>
              </>
            )}
            <Link to="/solicitar" className="mt-4 inline-block text-sm font-medium text-brand hover:underline">
              Solicitar férias
            </Link>
          </Card>
        )}

        {temSetor && (
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Próximas férias</h2>
            {minhas.carregando ? (
              <Carregando />
            ) : proxima ? (
              <div className="space-y-2">
                <p className="text-lg font-semibold">
                  {formatarData(proxima.dataInicio)} a {formatarData(proxima.dataFim)}
                </p>
                <div className="flex items-center gap-2 text-sm text-muted">
                  <StatusBadge status={proxima.status} /> {plural(proxima.dias, 'dia', 'dias')}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">Você não tem férias marcadas.</p>
            )}
            <Link to="/minhas-ferias" className="mt-4 inline-block text-sm font-medium text-brand hover:underline">
              Ver meus pedidos
            </Link>
          </Card>
        )}

        {podeGerir && (
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <ClipboardCheck className="size-4 text-brand" aria-hidden /> Aguardando sua decisão
            </h2>
            {pendentes.carregando ? (
              <Carregando />
            ) : (
              <p className="text-3xl font-semibold tabular-nums">{pendentes.data?.length ?? 0}</p>
            )}
            <p className="mt-1 text-sm text-muted">pedidos pendentes na sua equipe.</p>
            <div className="mt-4 flex gap-4 text-sm font-medium">
              <Link to="/gestor/aprovacoes" className="text-brand hover:underline">
                Abrir fila
              </Link>
              <Link to="/gestor/calendario" className="text-brand hover:underline">
                Calendário da equipe
              </Link>
            </div>
          </Card>
        )}

        {ehAdmin && (
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Users className="size-4 text-brand" aria-hidden /> Administração
            </h2>
            <ul className="space-y-2 text-sm font-medium">
              <li>
                <Link to="/admin/usuarios" className="text-brand hover:underline">
                  Cadastrar e vincular colaboradores
                </Link>
              </li>
              <li>
                <Link to="/admin/setores" className="text-brand hover:underline">
                  Setores e gestores
                </Link>
              </li>
              <li>
                <Link to="/admin/relatorios" className="inline-flex items-center gap-1.5 text-brand hover:underline">
                  <FileBarChart className="size-4" aria-hidden /> Relatório mensal para a contabilidade
                </Link>
              </li>
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}