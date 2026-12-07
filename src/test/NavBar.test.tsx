import { Route, Routes } from 'react-router-dom';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BarraDeNavegacao } from '../components/NavBar';
import type { Ferias } from '../types';
import { renderizarRotas, setorDe, usuarioDe } from './utils';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.atual }));
const ferias = vi.hoisted(() => ({ pendentes: vi.fn() }));
vi.mock('../services/ferias', () => ({ feriasService: ferias }));

const logout = vi.fn();

function sessao(perfil: 'ADMIN' | 'GESTOR' | 'COLABORADOR', extra: Record<string, unknown> = {}, usuarioExtra = {}) {
  auth.atual = {
    usuario: usuarioDe(perfil, usuarioExtra),
    geridos: [],
    ehAdmin: perfil === 'ADMIN',
    podeGerir: false,
    logout,
    ...extra,
  };
}

const montar = () =>
  renderizarRotas(
    <Routes>
      <Route path="/login" element={<p>tela login</p>} />
      <Route path="*" element={<BarraDeNavegacao />} />
    </Routes>,
    '/inicio',
  );

describe('BarraDeNavegacao (menu por perfil)', () => {
  beforeEach(() => {
    logout.mockReset();
    ferias.pendentes.mockReset().mockResolvedValue([]);
    document.documentElement.classList.remove('dark');
  });

  it('colaborador vê só as suas funções', () => {
    sessao('COLABORADOR');
    montar();

    expect(screen.getByRole('link', { name: 'Início' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Meus pedidos' })).toHaveAttribute('href', '/minhas-ferias');
    expect(screen.getByRole('link', { name: 'Solicitar férias' })).toHaveAttribute('href', '/solicitar');
    expect(screen.queryByRole('button', { name: /Gestão/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Administração/ })).not.toBeInTheDocument();
  });

  it('quem ainda não tem setor não vê pedir férias', () => {
    sessao('COLABORADOR', {}, { setorId: null, setorNome: null });
    montar();

    expect(screen.queryByRole('link', { name: 'Meus pedidos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Solicitar férias' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Início' })).toBeInTheDocument();
  });

  it('gestor ganha o menu de gestão com o número de pedidos pendentes', async () => {
    sessao('GESTOR', { podeGerir: true, geridos: [setorDe(10, 'TI')] });
    ferias.pendentes.mockResolvedValue([{ id: 1 }, { id: 2 }, { id: 3 }] as Ferias[]);
    const u = userEvent.setup();
    montar();

    const menu = await screen.findByRole('button', { name: /Gestão da equipe/ });
    expect(menu).toHaveTextContent('3 pendentes');
    expect(screen.queryByRole('button', { name: /Administração/ })).not.toBeInTheDocument();

    await u.click(menu);
    expect(screen.getByRole('menuitem', { name: /Calendário da equipe/ })).toHaveAttribute('href', '/gestor/calendario');
    expect(screen.getByRole('menuitem', { name: /Fila de aprovações/ })).toHaveAttribute('href', '/gestor/aprovacoes');
    expect(screen.getByRole('menuitem', { name: /Configuração do setor/ })).toHaveAttribute('href', '/gestor/setor');
  });

  it('gestor de vários setores vê o rótulo "Gestão"', async () => {
    sessao('GESTOR', { podeGerir: true, geridos: [setorDe(10, 'TI'), setorDe(11, 'RH')] });
    montar();
    expect(await screen.findByRole('button', { name: /^Gestão/ })).toBeInTheDocument();
  });

  it('RH vê a administração completa', async () => {
    sessao('ADMIN', { podeGerir: true, geridos: [setorDe(10, 'TI')] });
    const u = userEvent.setup();
    montar();

    await u.click(await screen.findByRole('button', { name: 'Administração' }));
    const itens = screen.getAllByRole('menuitem').map((i) => i.textContent);
    expect(itens).toEqual(['Setores', 'Colaboradores', 'Feriados', 'Relatórios', 'Auditoria']);
  });

  it('o menu suspenso fecha com Esc', async () => {
    sessao('ADMIN', { podeGerir: true, geridos: [setorDe(10, 'TI')] });
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByRole('button', { name: 'Administração' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await u.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('mostra nome, e-mail e perfil do usuário no menu da conta', async () => {
    sessao('COLABORADOR');
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole('button', { name: /Ana Souza/ }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByText('ana@empresa.com')).toBeInTheDocument();
    expect(within(menu).getByText('Colaborador')).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Meu perfil/ })).toHaveAttribute('href', '/perfil');
  });

  it('exibe a foto de perfil quando existe e as iniciais quando não existe', () => {
    sessao('COLABORADOR', {}, { foto: 'data:image/png;base64,iVBORw0KGgo=' });
    const { unmount } = montar();
    expect(screen.getByRole('img', { name: 'Foto de Ana Souza' })).toBeInTheDocument();
    unmount();

    sessao('COLABORADOR');
    montar();
    expect(screen.getByRole('img', { name: 'Iniciais de Ana Souza' })).toHaveTextContent('AS');
  });

  it('"Sair" encerra a sessão e vai para o login', async () => {
    sessao('COLABORADOR');
    const u = userEvent.setup();
    montar();
    await u.click(screen.getByRole('button', { name: /Ana Souza/ }));
    await u.click(screen.getByRole('menuitem', { name: /Sair/ }));

    expect(logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('tela login')).toBeInTheDocument();
  });

  it('alterna entre tema claro e escuro (branco/preto) e guarda a escolha', async () => {
    sessao('COLABORADOR');
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole('button', { name: 'Usar tema escuro' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('feriaflow.tema')).toBe('escuro');

    await u.click(screen.getByRole('button', { name: 'Usar tema claro' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('feriaflow.tema')).toBe('claro');
  });

  it('no celular o menu abre e lista as mesmas funções', async () => {
    sessao('ADMIN', { podeGerir: true, geridos: [setorDe(10, 'TI')] });
    const u = userEvent.setup();
    montar();

    await u.click(screen.getByRole('button', { name: 'Abrir menu' }));
    const movel = screen.getByRole('navigation', { name: 'Principal (celular)' });
    expect(within(movel).getByRole('link', { name: 'Meus pedidos' })).toBeInTheDocument();
    expect(within(movel).getByRole('link', { name: /Fila de aprovações/ })).toBeInTheDocument();
    expect(within(movel).getByRole('link', { name: 'Auditoria' })).toBeInTheDocument();
  });
});