import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, KeyRound, Pencil, Plus, Search } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { CampoSenha } from '../components/PasswordField';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Checkbox, Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { Modal } from '../components/ui/Modal';
import { Paginacao } from '../components/ui/Pagination';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData, hojeISO } from '../lib/dates';
import { errosDeCampo, mensagemDeErro } from '../lib/errors';
import { PERFIL_ROTULO, plural } from '../lib/format';
import { avaliarSenha } from '../lib/password';
import { cargosService } from '../services/cargos';
import { setoresService } from '../services/setores';
import { usuariosService } from '../services/usuarios';
import type { Perfil, Usuario } from '../types';

const TAMANHO_PAGINA = 15;
const PERFIS: Perfil[] = ['COLABORADOR', 'GESTOR', 'ADMIN'];

interface Formulario {
  nome: string;
  email: string;
  senha: string;
  perfil: Perfil;
  setorId: string;
  cargoId: string;
  dataAdmissao: string;
  ativo: boolean;
}

const VAZIO: Formulario = {
  nome: '',
  email: '',
  senha: '',
  perfil: 'COLABORADOR',
  setorId: '',
  cargoId: '',
  dataAdmissao: '',
  ativo: true,
};

export default function AdminUsuariosPage() {
  const toast = useToast();
  const setores = useAsync(() => setoresService.listar(), []);
  const cargos = useAsync(() => cargosService.listarAtivos(), []);

  // filtros
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [setorFiltro, setSetorFiltro] = useState('');
  const [perfilFiltro, setPerfilFiltro] = useState<Perfil | ''>('');
  const [statusFiltro, setStatusFiltro] = useState<'' | 'ativos' | 'inativos'>('');
  const [pagina, setPagina] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setBuscaAplicada(busca.trim());
      setPagina(0);
    }, 300);
    return () => window.clearTimeout(t);
  }, [busca]);

  const lista = useAsync(
    () =>
      usuariosService.listar({
        ...(buscaAplicada && { busca: buscaAplicada }),
        ...(setorFiltro && { setorId: Number(setorFiltro) }),
        ...(perfilFiltro && { perfil: perfilFiltro }),
        ...(statusFiltro && { ativo: statusFiltro === 'ativos' }),
        page: pagina,
        size: TAMANHO_PAGINA,
      }),
    [buscaAplicada, setorFiltro, perfilFiltro, statusFiltro, pagina],
  );

  // criar / editar
  const [editando, setEditando] = useState<Usuario | 'novo' | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({});

  // redefinir senha
  const [redefinindo, setRedefinindo] = useState<Usuario | null>(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  // saldo
  const [verSaldo, setVerSaldo] = useState<Usuario | null>(null);
  const saldo = useAsync(() => (verSaldo ? usuariosService.saldo(verSaldo.id) : Promise.resolve(null)), [verSaldo?.id]);

  function abrir(alvo: Usuario | 'novo') {
    setEditando(alvo);
    setForm(
      alvo === 'novo'
        ? VAZIO
        : {
            nome: alvo.nome,
            email: alvo.email,
            senha: '',
            perfil: alvo.perfil,
            setorId: alvo.setorId ? String(alvo.setorId) : '',
            cargoId: alvo.cargoId ? String(alvo.cargoId) : '',
            dataAdmissao: alvo.dataAdmissao ?? '',
            ativo: alvo.ativo,
          },
    );
    setErroForm(null);
    setErrosCampo({});
  }

  const campo = <K extends keyof Formulario>(k: K, v: Formulario[K]) => setForm((f) => ({ ...f, [k]: v }));
  const novo = editando === 'novo';
  const formValido =
    form.nome.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && (!novo || avaliarSenha(form.senha).valida);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!editando || !formValido) return;
    setSalvando(true);
    setErroForm(null);
    setErrosCampo({});
    const base = {
      nome: form.nome.trim(),
      email: form.email.trim(),
      perfil: form.perfil,
      setorId: form.setorId ? Number(form.setorId) : null,
      cargoId: form.cargoId ? Number(form.cargoId) : null,
      dataAdmissao: form.dataAdmissao || null,
    };
    try {
      if (editando === 'novo') {
        await usuariosService.criar({ ...base, senha: form.senha });
        toast.sucesso('Colaborador cadastrado.');
      } else {
        await usuariosService.atualizar(editando.id, { ...base, ativo: form.ativo });
        toast.sucesso('Dados atualizados.');
      }
      setEditando(null);
      lista.recarregar();
    } catch (err) {
      setErroForm(mensagemDeErro(err));
      setErrosCampo(errosDeCampo(err));
    } finally {
      setSalvando(false);
    }
  }

  async function redefinirSenha() {
    if (!redefinindo) return;
    setSalvandoSenha(true);
    try {
      await usuariosService.redefinirSenha(redefinindo.id, novaSenha);
      toast.sucesso(`Senha de ${redefinindo.nome} redefinida.`);
      setRedefinindo(null);
      setNovaSenha('');
    } catch (err) {
      toast.erro(mensagemDeErro(err));
    } finally {
      setSalvandoSenha(false);
    }
  }

  const pagina_ = lista.data;
  const filtrando = Boolean(buscaAplicada || setorFiltro || perfilFiltro || statusFiltro);

  return (
    <>
      <PageHeader
        titulo="Colaboradores"
        descricao="Cadastre pessoas, vincule cada uma ao seu setor, defina o cargo/classe hierárquica e informe a data de admissão."
        acoes={
          <Button onClick={() => abrir('novo')}>
            <Plus className="size-4" aria-hidden /> Novo colaborador
          </Button>
        }
      />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Input rotulo="Buscar" placeholder="Nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-9" />
            <Search className="pointer-events-none absolute bottom-3 left-3 size-4 text-muted" aria-hidden />
          </div>
          <Select rotulo="Setor" value={setorFiltro} onChange={(e) => { setSetorFiltro(e.target.value); setPagina(0); }}>
            <option value="">Todos</option>
            {(setores.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </Select>
          <Select rotulo="Perfil" value={perfilFiltro} onChange={(e) => { setPerfilFiltro(e.target.value as Perfil | ''); setPagina(0); }}>
            <option value="">Todos</option>
            {PERFIS.map((p) => (
              <option key={p} value={p}>
                {PERFIL_ROTULO[p]}
              </option>
            ))}
          </Select>
          <Select rotulo="Situação" value={statusFiltro} onChange={(e) => { setStatusFiltro(e.target.value as '' | 'ativos' | 'inativos'); setPagina(0); }}>
            <option value="">Todas</option>
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
          </Select>
        </div>
      </Card>

      {lista.erro ? (
        <Alerta tom="erro">{mensagemDeErro(lista.erro)}</Alerta>
      ) : !pagina_ ? (
        <Carregando />
      ) : pagina_.content.length === 0 ? (
        <Card>
          <EstadoVazio titulo={filtrando ? 'Nenhum resultado' : 'Nenhum colaborador'} descricao={filtrando ? 'Tente limpar os filtros.' : 'Cadastre o primeiro colaborador.'} />
        </Card>
      ) : (
        <div className="space-y-3">
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[58rem] text-left text-sm">
              <thead className="border-b border-border bg-surface text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Pessoa</th>
                  <th className="px-4 py-3 font-medium">Perfil</th>
                  <th className="px-4 py-3 font-medium">Setor</th>
                  <th className="px-4 py-3 font-medium">Cargo / Classe</th>
                  <th className="px-4 py-3 font-medium">Admissão</th>
                  <th className="px-4 py-3 font-medium">Situação</th>
                  <th className="px-4 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagina_.content.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar nome={u.nome} tamanho="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{u.nome}</p>
                          <p className="truncate text-xs text-muted">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{PERFIL_ROTULO[u.perfil]}</td>
                    <td className="px-4 py-3">{u.setorNome ?? <Badge tom="aviso">Sem setor</Badge>}</td>
                    <td className="px-4 py-3">
                      {u.cargoNome ? <Badge>{u.cargoNome}</Badge> : <span className="text-xs text-muted">—</span>}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatarData(u.dataAdmissao)}</td>
                    <td className="px-4 py-3">{u.ativo ? <Badge tom="ok">Ativo</Badge> : <Badge>Inativo</Badge>}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variante="fantasma" tamanho="sm" onClick={() => abrir(u)} aria-label={`Editar ${u.nome}`}>
                          <Pencil className="size-4" aria-hidden /> Editar
                        </Button>
                        <Button variante="fantasma" tamanho="sm" onClick={() => setVerSaldo(u)} aria-label={`Ver saldo de férias de ${u.nome}`}>
                          <CalendarDays className="size-4" aria-hidden />
                        </Button>
                        <Button variante="fantasma" tamanho="sm" onClick={() => { setRedefinindo(u); setNovaSenha(''); }} aria-label={`Redefinir senha de ${u.nome}`}>
                          <KeyRound className="size-4" aria-hidden />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Paginacao pagina={pagina_.page} totalPaginas={pagina_.totalPages} total={pagina_.totalElements} onMudar={setPagina} />
        </div>
      )}

      {/* Criar / editar */}
      <Modal
        aberto={editando !== null}
        titulo={novo ? 'Novo colaborador' : 'Editar colaborador'}
        onFechar={() => setEditando(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-usuario" carregando={salvando} disabled={!formValido}>
              Salvar
            </Button>
          </>
        }
      >
        <form id="form-usuario" onSubmit={salvar} className="space-y-4" noValidate>
          {erroForm && <Alerta tom="erro">{erroForm}</Alerta>}
          <Input rotulo="Nome" value={form.nome} maxLength={150} onChange={(e) => campo('nome', e.target.value)} erro={errosCampo.nome} />
          <Input rotulo="E-mail" type="email" value={form.email} maxLength={150} onChange={(e) => campo('email', e.target.value)} erro={errosCampo.email} />
          {novo && <CampoSenha rotulo="Senha inicial" autoComplete="new-password" mostrarForca valor={form.senha} onMudar={(v) => campo('senha', v)} erro={errosCampo.senha} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Select rotulo="Perfil" value={form.perfil} onChange={(e) => campo('perfil', e.target.value as Perfil)} erro={errosCampo.perfil}>
              {PERFIS.map((p) => (
                <option key={p} value={p}>
                  {PERFIL_ROTULO[p]}
                </option>
              ))}
            </Select>
            <Select rotulo="Setor" value={form.setorId} onChange={(e) => campo('setorId', e.target.value)}>
              <option value="">Sem setor</option>
              {(setores.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </Select>
          </div>
          <Select
            rotulo="Cargo / Classe (Escala Rodízio)"
            value={form.cargoId}
            onChange={(e) => campo('cargoId', e.target.value)}
            dica="Define a hierarquia para substituições temporárias em férias (ex.: Classe II/III assumem Classe I)."
          >
            <option value="">Sem cargo hierárquico</option>
            {(cargos.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome} (Nível {c.nivelHierarquico})
              </option>
            ))}
          </Select>
          <Input
            rotulo="Data de admissão"
            type="date"
            max={hojeISO()}
            dica="Sem ela a pessoa não consegue solicitar férias (a CLT conta 12 meses a partir daqui)."
            value={form.dataAdmissao}
            onChange={(e) => campo('dataAdmissao', e.target.value)}
            erro={errosCampo.dataAdmissao}
          />
          {!novo && <Checkbox rotulo="Usuário ativo" checked={form.ativo} onChange={(e) => campo('ativo', e.target.checked)} />}
        </form>
      </Modal>

      {/* Redefinir senha */}
      <Modal
        aberto={redefinindo !== null}
        titulo={`Redefinir senha de ${redefinindo?.nome ?? ''}`}
        onFechar={() => setRedefinindo(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setRedefinindo(null)}>
              Cancelar
            </Button>
            <Button onClick={redefinirSenha} carregando={salvandoSenha} disabled={!avaliarSenha(novaSenha).valida}>
              Redefinir senha
            </Button>
          </>
        }
      >
        <CampoSenha rotulo="Nova senha" autoComplete="new-password" mostrarForca valor={novaSenha} onMudar={setNovaSenha} />
      </Modal>

      {/* Saldo CLT */}
      <Modal aberto={verSaldo !== null} titulo={`Saldo de férias de ${verSaldo?.nome ?? ''}`} onFechar={() => setVerSaldo(null)} largura="md">
        {saldo.carregando ? (
          <Carregando />
        ) : saldo.erro ? (
          <Alerta tom="erro">{mensagemDeErro(saldo.erro)}</Alerta>
        ) : !saldo.data?.cltHabilitada ? (
          <p className="text-sm text-muted">O controle por período aquisitivo está desligado.</p>
        ) : !saldo.data.dataAdmissao ? (
          <Alerta tom="aviso">Esta pessoa não tem data de admissão cadastrada.</Alerta>
        ) : saldo.data.periodos.length === 0 ? (
          <p className="text-sm text-muted">
            Ainda não completou o primeiro período aquisitivo. Poderá iniciar férias a partir de <strong className="text-fg">{formatarData(saldo.data.primeiraDataPermitida)}</strong>.
          </p>
        ) : (
          <ul className="space-y-3 text-sm">
            {saldo.data.periodos.map((p) => (
              <li key={p.inicio} className="rounded-lg bg-surface p-3">
                <p className="font-medium">
                  Período {formatarData(p.inicio)} a {formatarData(p.fim)}
                </p>
                <p className="mt-0.5 text-muted">
                  Saldo: <strong className="text-fg">{plural(p.saldo, 'dia', 'dias')}</strong> · aprovados {p.aprovados} · pendentes {p.pendentes} · {plural(p.fracoes, 'fração', 'frações')}
                </p>
                <p className="text-muted">Prazo para tirar até {formatarData(p.concessivoFim)}</p>
                {p.vencido && <p className="mt-1 text-warn">Prazo concessivo vencido com saldo disponível.</p>}
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}