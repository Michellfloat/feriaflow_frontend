import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { InternalAxiosRequestConfig } from 'axios';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { LoginResponse } from '../types';
import { erroApi, setorDe, usuarioDe } from './utils';

const servicos = vi.hoisted(() => ({
  auth: { login: vi.fn(), registrar: vi.fn(), me: vi.fn() },
  setores: { geridos: vi.fn() },
}));
vi.mock('../services/auth', () => ({ authService: servicos.auth }));
vi.mock('../services/setores', () => ({ setoresService: servicos.setores }));

const CHAVE = 'feriaflow.sessao';
const daquiUmaHora = () => new Date(Date.now() + 3_600_000).toISOString();

function resposta(extra: Partial<LoginResponse> = {}): LoginResponse {
  return { token: 'token-123', tipo: 'Bearer', expiraEm: daquiUmaHora(), usuario: usuarioDe('COLABORADOR'), ...extra };
}

function Painel() {
  const { usuario, carregando, podeGerir, ehAdmin, login, registrar, logout } = useAuth();
  if (carregando) return <p>restaurando</p>;
  return (
    <div>
      <p>{usuario ? `logado: ${usuario.nome}` : 'deslogado'}</p>
      <p>{podeGerir ? 'pode gerir' : 'sem gestão'}</p>
      <p>{ehAdmin ? 'é admin' : 'não é admin'}</p>
      <button onClick={() => void login('ana@x.com', 'Ferias@2026', false)}>entrar</button>
      <button onClick={() => void login('ana@x.com', 'Ferias@2026', true)}>entrar lembrando</button>
      <button onClick={() => void registrar({ nome: 'Ana', email: 'ana@x.com', senha: 'Ferias@2026', confirmarSenha: 'Ferias@2026' })}>cadastrar</button>
      <button onClick={logout}>sair</button>
    </div>
  );
}

const montar = () => render(<AuthProvider><Painel /></AuthProvider>);

describe('AuthProvider (sessão e token)', () => {
  beforeEach(() => {
    Object.values(servicos.auth).forEach((f) => f.mockReset());
    servicos.setores.geridos.mockReset().mockResolvedValue([]);
  });

  it('login padrão guarda o token só em sessionStorage (some ao fechar a aba)', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));

    expect(await screen.findByText('logado: Ana Souza')).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem(CHAVE) ?? '{}').token).toBe('token-123');
    expect(localStorage.getItem(CHAVE)).toBeNull();
  });

  it('"Manter conectado" guarda em localStorage e não em sessionStorage', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar lembrando'));

    await screen.findByText('logado: Ana Souza');
    expect(localStorage.getItem(CHAVE)).not.toBeNull();
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('não guarda os dados do usuário no navegador, só token e validade', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    const guardado = JSON.parse(sessionStorage.getItem(CHAVE) ?? '{}');
    expect(Object.keys(guardado).sort()).toEqual(['expiraEm', 'token']);
  });

  it('logout apaga a sessão e o usuário', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');
    await u.click(screen.getByText('sair'));

    expect(screen.getByText('deslogado')).toBeInTheDocument();
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('o cadastro público já entra no sistema', async () => {
    servicos.auth.registrar.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('cadastrar'));

    expect(await screen.findByText('logado: Ana Souza')).toBeInTheDocument();
    expect(sessionStorage.getItem(CHAVE)).not.toBeNull();
  });

  it('carrega os setores que a pessoa gere antes de liberar o menu de gestão', async () => {
    servicos.auth.login.mockResolvedValue(resposta({ usuario: usuarioDe('GESTOR') }));
    servicos.setores.geridos.mockResolvedValue([setorDe(10, 'TI')]);
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));

    expect(await screen.findByText('pode gerir')).toBeInTheDocument();
  });

  it('identifica o ADMIN', async () => {
    servicos.auth.login.mockResolvedValue(resposta({ usuario: usuarioDe('ADMIN') }));
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));

    expect(await screen.findByText('é admin')).toBeInTheDocument();
  });

  it('restaura a sessão ao reabrir, consultando /me (dados sempre atuais)', async () => {
    sessionStorage.setItem(CHAVE, JSON.stringify({ token: 'salvo', expiraEm: daquiUmaHora() }));
    servicos.auth.me.mockResolvedValue(usuarioDe('COLABORADOR', { nome: 'Nome Atualizado' }));
    montar();

    expect(await screen.findByText('logado: Nome Atualizado')).toBeInTheDocument();
    expect(servicos.auth.login).not.toHaveBeenCalled();
  });

  it('descarta sessão já expirada sem chamar o servidor', async () => {
    sessionStorage.setItem(CHAVE, JSON.stringify({ token: 'velho', expiraEm: new Date(Date.now() - 1000).toISOString() }));
    montar();

    expect(await screen.findByText('deslogado')).toBeInTheDocument();
    expect(servicos.auth.me).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('descarta sessão que o servidor não reconhece mais', async () => {
    sessionStorage.setItem(CHAVE, JSON.stringify({ token: 'revogado', expiraEm: daquiUmaHora() }));
    servicos.auth.me.mockRejectedValue(erroApi(401));
    montar();

    expect(await screen.findByText('deslogado')).toBeInTheDocument();
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('ignora lixo no armazenamento', async () => {
    sessionStorage.setItem(CHAVE, '{isso nao e json');
    montar();
    expect(await screen.findByText('deslogado')).toBeInTheDocument();
  });

  it('encerra a sessão sozinho quando o token vence', async () => {
    servicos.auth.login.mockResolvedValue(resposta({ expiraEm: new Date(Date.now() + 1200).toISOString() }));
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    await waitFor(() => expect(screen.getByText('deslogado')).toBeInTheDocument(), { timeout: 3000 });
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('um 401 em qualquer chamada protegida derruba a sessão', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => Promise.reject(Object.assign(erroApi(401), { config }));
    await act(async () => {
      await api.get('/api/ferias/minhas').catch(() => undefined);
    });

    expect(await screen.findByText('deslogado')).toBeInTheDocument();
  });
});