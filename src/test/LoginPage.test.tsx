import { Route, Routes } from 'react-router-dom';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '../pages/LoginPage';
import { erroApi, renderizarRotas } from './utils';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.atual }));
const servico = vi.hoisted(() => ({ config: vi.fn() }));
vi.mock('../services/auth', () => ({ authService: servico }));

const rotas = (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/inicio" element={<p>tela inicio</p>} />
    <Route path="/solicitar" element={<p>tela solicitar</p>} />
  </Routes>
);

describe('LoginPage', () => {
  const login = vi.fn();

  beforeEach(() => {
    login.mockReset();
    servico.config.mockReset().mockResolvedValue({ registroPublico: true });
    auth.atual = { login };
  });

  it('só habilita "Entrar" com e-mail e senha preenchidos', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/login');
    const entrar = screen.getByRole('button', { name: 'Entrar' });
    expect(entrar).toBeDisabled();

    await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
    expect(entrar).toBeDisabled();
    await u.type(screen.getByLabelText('Senha'), 'Ferias@2026');
    expect(entrar).toBeEnabled();
  });

  it('envia as credenciais e vai para o início', async () => {
    login.mockResolvedValue(undefined);
    const u = userEvent.setup();
    renderizarRotas(rotas, '/login');

    await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
    await u.type(screen.getByLabelText('Senha'), 'Ferias@2026');
    await u.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(login).toHaveBeenCalledWith('ana@empresa.com', 'Ferias@2026', false);
    expect(await screen.findByText('tela inicio')).toBeInTheDocument();
  });

  it('"Manter conectado" é repassado ao login', async () => {
    login.mockResolvedValue(undefined);
    const u = userEvent.setup();
    renderizarRotas(rotas, '/login');

    await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
    await u.type(screen.getByLabelText('Senha'), 'Ferias@2026');
    await u.click(screen.getByLabelText('Manter conectado neste dispositivo'));
    await u.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(login).toHaveBeenCalledWith('ana@empresa.com', 'Ferias@2026', true);
  });

  it('volta para a página que o usuário tentava abrir antes do login', async () => {
    login.mockResolvedValue(undefined);
    const u = userEvent.setup();
    renderizarRotas(rotas, { pathname: '/login', state: { de: '/solicitar' } });

    await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
    await u.type(screen.getByLabelText('Senha'), 'Ferias@2026');
    await u.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('tela solicitar')).toBeInTheDocument();
  });

  it('mostra a mensagem do servidor quando as credenciais estão erradas', async () => {
    login.mockRejectedValue(erroApi(401, { detail: 'E-mail ou senha inválidos.' }));
    const u = userEvent.setup();
    renderizarRotas(rotas, '/login');

    await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
    await u.type(screen.getByLabelText('Senha'), 'errada');
    await u.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
    expect(screen.queryByText('tela inicio')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled());
  });

  it('avisa quando o servidor está inacessível', async () => {
    login.mockRejectedValue(new (await import('axios')).AxiosError('Network Error', 'ERR_NETWORK'));
    const u = userEvent.setup();
    renderizarRotas(rotas, '/login');

    await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
    await u.type(screen.getByLabelText('Senha'), 'Ferias@2026');
    await u.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/conectar ao servidor/);
  });

  it('oferece "Criar conta" só quando o cadastro público está ligado', async () => {
    renderizarRotas(rotas, '/login');
    expect(await screen.findByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
  });

  it('sem cadastro público, orienta a falar com o RH', async () => {
    servico.config.mockResolvedValue({ registroPublico: false });
    renderizarRotas(rotas, '/login');

    expect(await screen.findByText(/Peça ao RH/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Criar conta' })).not.toBeInTheDocument();
  });
});