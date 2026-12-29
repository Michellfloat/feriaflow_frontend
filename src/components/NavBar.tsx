import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu as IconeMenu, Moon, Sun, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTema } from '../context/ThemeContext';
import { useAsync } from '../hooks/useAsync';
import { PERFIL_ROTULO } from '../lib/format';
import { feriasService } from '../services/ferias';
import { Avatar } from './ui/Avatar';
import { cn } from './ui/cn';

interface Item {
  para: string;
  rotulo: string;
  /** Contador exibido ao lado (ex.: pedidos pendentes). */
  contador?: number;
}

const estiloLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-brand-soft text-brand-strong' : 'text-muted hover:bg-surface hover:text-fg',
  );

function Contador({ n }: { n?: number | undefined }) {
  if (!n) return null;
  return (
    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-brand-fg">
      {n}
      <span className="sr-only"> pendentes</span>
    </span>
  );
}

/** Menu suspenso: fecha ao clicar fora, com Esc ou ao escolher um item. */
function Suspenso({ rotulo, ativo, children, alinhar = 'esquerda' }: { rotulo: ReactNode; ativo?: boolean; children: (fechar: () => void) => ReactNode; alinhar?: 'esquerda' | 'direita' }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-haspopup="menu"
        onClick={() => setAberto((a) => !a)}
        className={cn(
          'flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          ativo ? 'bg-brand-soft text-brand-strong' : 'text-muted hover:bg-surface hover:text-fg',
        )}
      >
        {rotulo}
        <ChevronDown className={cn('size-4 transition-transform', aberto && 'rotate-180')} aria-hidden />
      </button>
      {aberto && (
        <div
          role="menu"
          className={cn('absolute top-full z-40 mt-2 w-60 rounded-xl border border-border bg-raised p-1.5 shadow-xl', alinhar === 'direita' ? 'right-0' : 'left-0')}
        >
          {children(() => setAberto(false))}
        </div>
      )}
    </div>
  );
}

export function BarraDeNavegacao() {
  const { usuario, geridos, ehAdmin, podeGerir, logout } = useAuth();
  const { tema, alternar } = useTema();
  const navegar = useNavigate();
  const local = useLocation();
  const [mobileAberto, setMobileAberto] = useState(false);

  useEffect(() => setMobileAberto(false), [local.pathname]);

  const pendentes = useAsync(
    () => (podeGerir ? feriasService.pendentes().then((l) => l.length) : Promise.resolve(0)),
    [podeGerir, local.pathname],
  );

  if (!usuario) return null;

  const temSetor = usuario.setorId !== null;
  const podeVerRodizio = temSetor || podeGerir;
  const minhas: Item[] = temSetor
    ? [
        { para: '/minhas-ferias', rotulo: 'Meus pedidos' },
        { para: '/solicitar', rotulo: 'Solicitar férias' },
      ]
    : [];
  const gestao: Item[] = podeGerir
    ? [
        { para: '/gestor/calendario', rotulo: 'Calendário da equipe' },
        { para: '/gestor/aprovacoes', rotulo: 'Fila de aprovações', contador: pendentes.data ?? 0 },
        { para: '/gestor/setor', rotulo: 'Configuração do setor' },
        { para: '/gestor/risco-ferias', rotulo: 'Risco de férias' },
      ]
    : [];
  const admin: Item[] = ehAdmin
    ? [
        { para: '/admin/setores', rotulo: 'Setores' },
        { para: '/admin/usuarios', rotulo: 'Colaboradores' },
        { para: '/admin/feriados', rotulo: 'Feriados' },
        { para: '/admin/relatorios', rotulo: 'Relatórios' },
        { para: '/admin/auditoria', rotulo: 'Auditoria' },
      ]
    : [];

  const sair = () => {
    logout();
    navegar('/login', { replace: true });
  };
  const noGrupo = (itens: Item[]) => itens.some((i) => local.pathname.startsWith(i.para));
  const tituloGestao = geridos.length > 1 ? 'Gestão' : 'Gestão da equipe';

  const itemMenu = (i: Item, fechar: () => void) => (
    <NavLink key={i.para} to={i.para} role="menuitem" onClick={fechar} className={estiloLink}>
      <span className="flex-1">{i.rotulo}</span>
      <Contador n={i.contador} />
    </NavLink>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link to="/inicio" className="mr-2 flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-brand-fg" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M3 15c2.2-3.2 4.4-3.2 6.6 0s4.4 3.2 6.6 0 3.4-2.4 4.8-1" />
              <circle cx="16.5" cy="7" r="2.3" fill="currentColor" stroke="none" />
            </svg>
          </span>
          FeriaFlow
        </Link>

        {/* Navegação (telas grandes) */}
        <nav aria-label="Principal" className="hidden flex-1 items-center gap-1 lg:flex">
          <NavLink to="/inicio" className={estiloLink}>
            Início
          </NavLink>
          {minhas.map((i) => (
            <NavLink key={i.para} to={i.para} className={estiloLink}>
              {i.rotulo}
            </NavLink>
          ))}
          {podeVerRodizio && (
            <NavLink to="/rodizio" className={estiloLink}>
              Escala Rodízio
            </NavLink>
          )}
          {gestao.length > 0 && (
            <Suspenso
              ativo={noGrupo(gestao)}
              rotulo={
                <>
                  {tituloGestao}
                  <Contador n={pendentes.data} />
                </>
              }
            >
              {(fechar) => gestao.map((i) => itemMenu(i, fechar))}
            </Suspenso>
          )}
          {admin.length > 0 && (
            <Suspenso ativo={noGrupo(admin)} rotulo="Administração">
              {(fechar) => admin.map((i) => itemMenu(i, fechar))}
            </Suspenso>
          )}
        </nav>
        <div className="flex-1 lg:hidden" />

        <button
          type="button"
          onClick={alternar}
          aria-label={tema === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-fg"
        >
          {tema === 'escuro' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
        </button>

        <Suspenso
          alinhar="direita"
          rotulo={
            <span className="flex items-center gap-2">
              <Avatar nome={usuario.nome} foto={usuario.foto} tamanho="sm" />
              <span className="hidden max-w-32 truncate sm:inline">{usuario.nome}</span>
            </span>
          }
        >
          {(fechar) => (
            <>
              <div className="border-b border-border px-3 py-2">
                <p className="truncate text-sm font-medium">{usuario.nome}</p>
                <p className="truncate text-xs text-muted">{usuario.email}</p>
                <p className="mt-1 text-xs text-muted">{PERFIL_ROTULO[usuario.perfil]}</p>
              </div>
              <NavLink to="/perfil" role="menuitem" onClick={fechar} className={estiloLink}>
                <User className="size-4" aria-hidden /> Meu perfil
              </NavLink>
              <button type="button" role="menuitem" onClick={sair} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-fg">
                <LogOut className="size-4" aria-hidden /> Sair
              </button>
            </>
          )}
        </Suspenso>

        <button
          type="button"
          onClick={() => setMobileAberto((a) => !a)}
          aria-expanded={mobileAberto}
          aria-controls="menu-mobile"
          aria-label={mobileAberto ? 'Fechar menu' : 'Abrir menu'}
          className="rounded-lg p-2 text-muted hover:bg-surface hover:text-fg lg:hidden"
        >
          {mobileAberto ? <X className="size-5" aria-hidden /> : <IconeMenu className="size-5" aria-hidden />}
        </button>
      </div>

      {/* Navegação (celular) */}
      {mobileAberto && (
        <nav id="menu-mobile" aria-label="Principal (celular)" className="max-h-[75dvh] overflow-y-auto border-t border-border bg-bg px-4 py-3 lg:hidden">
          <NavLink to="/inicio" className={estiloLink}>
            Início
          </NavLink>
          {podeVerRodizio && (
            <NavLink to="/rodizio" className={estiloLink}>
              Escala Rodízio
            </NavLink>
          )}
          {[
            { titulo: 'Minhas férias', itens: minhas },
            { titulo: tituloGestao, itens: gestao },
            { titulo: 'Administração', itens: admin },
          ]
            .filter((g) => g.itens.length > 0)
            .map((g) => (
              <div key={g.titulo} className="mt-3">
                <p className="px-3 pb-1 text-xs font-medium text-muted">{g.titulo}</p>
                {g.itens.map((i) => (
                  <NavLink key={i.para} to={i.para} className={estiloLink}>
                    <span className="flex-1">{i.rotulo}</span>
                    <Contador n={i.contador} />
                  </NavLink>
                ))}
              </div>
            ))}
        </nav>
      )}
    </header>
  );
}