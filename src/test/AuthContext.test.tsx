import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { InternalAxiosRequestConfig } from 'axios';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { LoginResponse } from '../types';
import { erroApi, setorDe, usuarioDe } from './utils';

const servicos = vi.hoisted(() => ({
  auth: {
    login: vi.fn(),
    registrar: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
  },
  setores: { geridos: vi.fn() },
}));
vi.mock('../services/auth', () => ({ authService: servicos.auth }));
vi.mock('../services/setores', () => ({ setoresService: servicos.setores }));

const CHAVE_LEGADA = 'feriaflow.sessao';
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

describe('AuthProvider (sessão em memória + cookie HttpOnly)', () => {
  const adapterOriginal = api.defaults.adapter;

  beforeEach(() => {
    Object.values(servicos.auth).forEach((f) => f.mockReset());
    servicos.auth.refresh.mockRejectedValue(erroApi(401));
    servicos.auth.logout.mockResolvedValue(undefined);
    servicos.setores.geridos.mockReset().mockResolvedValue([]);
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
  });

  it('login padrão envia lembrar=false e mantém o token apenas em memória (sem Web Storage)', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));

    expect(await screen.findByText('logado: Ana Souza')).toBeInTheDocument();
    expect(servicos.auth.login).toHaveBeenCalledWith('ana@x.com', 'Ferias@2026', false);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('"Manter conectado" repassa lembrar=true para o back-end emitir cookie persistente', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar lembrando'));

    await screen.findByText('logado: Ana Souza');
    expect(servicos.auth.login).toHaveBeenCalledWith('ana@x.com', 'Ferias@2026', true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('não guarda dados no navegador e limpa eventuais chaves legadas do storage', async () => {
    localStorage.setItem(CHAVE_LEGADA, JSON.stringify({ token: 'antigo' }));
    sessionStorage.setItem(CHAVE_LEGADA, JSON.stringify({ token: 'antigo' }));
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    expect(localStorage.getItem(CHAVE_LEGADA)).toBeNull();
    expect(sessionStorage.getItem(CHAVE_LEGADA)).toBeNull();
  });

  it('logout apaga a sessão em memória e revoga o cookie no servidor', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');
    await u.click(screen.getByText('sair'));

    expect(screen.getByText('deslogado')).toBeInTheDocument();
    expect(servicos.auth.logout).toHaveBeenCalledTimes(1);
  });

  it('o cadastro público já entra no sistema', async () => {
    servicos.auth.registrar.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('cadastrar'));

    expect(await screen.findByText('logado: Ana Souza')).toBeInTheDocument();
    expect(sessionStorage.length).toBe(0);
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

  it('restaura a sessão ao reabrir via /api/auth/refresh (dados sempre atuais)', async () => {
    servicos.auth.refresh.mockResolvedValueOnce(
      resposta({ usuario: usuarioDe('COLABORADOR', { nome: 'Nome Atualizado' }) }),
    );
    montar();

    expect(await screen.findByText('logado: Nome Atualizado')).toBeInTheDocument();
    expect(servicos.auth.login).not.toHaveBeenCalled();
  });

  it('permanece deslogado ao abrir quando não há cookie de refresh válido', async () => {
    montar();

    expect(await screen.findByText('deslogado')).toBeInTheDocument();
    expect(servicos.auth.refresh).toHaveBeenCalledTimes(1);
  });

  it('renova silenciosamente quando o access token vence e o refresh continua válido', async () => {
    servicos.auth.login.mockResolvedValue(resposta({ expiraEm: new Date(Date.now() + 300).toISOString() }));
    servicos.auth.refresh
      .mockRejectedValueOnce(erroApi(401))
      .mockResolvedValueOnce(
        resposta({ token: 'token-renovado', usuario: usuarioDe('COLABORADOR', { nome: 'Ana Renovada' }) }),
      );

    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    expect(await screen.findByText('logado: Ana Renovada', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('encerra a sessão sozinho quando o token vence e o refresh também expirou', async () => {
    servicos.auth.login.mockResolvedValue(resposta({ expiraEm: new Date(Date.now() + 300).toISOString() }));
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    await waitFor(() => expect(screen.getByText('deslogado')).toBeInTheDocument(), { timeout: 3000 });
  });

  it('um 401 em chamada protegida tenta renovar via /refresh e refaz a requisição', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    servicos.auth.refresh
      .mockRejectedValueOnce(erroApi(401))
      .mockResolvedValueOnce(resposta({ token: 'token-pos-401' }));

    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    let tentativa = 0;
    let bearerFinal = '';
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      tentativa += 1;
      if (tentativa === 1) {
        return Promise.reject(Object.assign(erroApi(401), { config }));
      }
      bearerFinal = String(config.headers.Authorization);
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    await act(async () => {
      await api.get('/api/ferias/minhas');
    });

    expect(bearerFinal).toBe('Bearer token-pos-401');
    expect(screen.getByText('logado: Ana Souza')).toBeInTheDocument();
  });

  it('um 401 em chamada protegida derruba a sessão quando o refresh falha', async () => {
    servicos.auth.login.mockResolvedValue(resposta());
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByText('entrar'));
    await screen.findByText('logado: Ana Souza');

    api.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
      Promise.reject(Object.assign(erroApi(401), { config }));
    await act(async () => {
      await api.get('/api/ferias/minhas').catch(() => undefined);
    });

    expect(await screen.findByText('deslogado')).toBeInTheDocument();
  });
});