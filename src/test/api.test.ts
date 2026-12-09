import type { InternalAxiosRequestConfig } from 'axios';
import { api, configurarAuth } from '../lib/api';
import { erroApi } from './utils';

describe('cliente Axios (token em memória, cookie HttpOnly e renovação)', () => {
  const adapterOriginal = api.defaults.adapter;

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
    configurarAuth(() => null, () => {});
  });

  it('habilita withCredentials e envia o Bearer token quando existe sessão', async () => {
    expect(api.defaults.withCredentials).toBe(true);

    let enviado: string | undefined;
    configurarAuth(() => 'abc.def.ghi', () => {});
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      enviado = String(config.headers.Authorization);
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    await api.get('/api/ferias/minhas');
    expect(enviado).toBe('Bearer abc.def.ghi');
  });

  it('não envia Authorization sem sessão', async () => {
    let enviado: unknown = 'x';
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      enviado = config.headers.Authorization;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    await api.get('/api/auth/config');
    expect(enviado).toBeUndefined();
  });

  it('renova o access token via /refresh quando rota protegida responde 401 e refaz a chamada', async () => {
    let tokenAtual = 'token-vencido';
    const aoNaoAutorizado = vi.fn();
    const renovar = vi.fn(async () => {
      tokenAtual = 'token-novo';
      return tokenAtual;
    });

    configurarAuth(() => tokenAtual, aoNaoAutorizado, renovar);

    let tentativas = 0;
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      tentativas += 1;
      if (tentativas === 1) {
        return Promise.reject(Object.assign(erroApi(401), { config }));
      }
      return {
        data: { auth: String(config.headers.Authorization) },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const resp = await api.get<{ auth: string }>('/api/ferias/minhas');
    expect(renovar).toHaveBeenCalledTimes(1);
    expect(aoNaoAutorizado).not.toHaveBeenCalled();
    expect(resp.data.auth).toBe('Bearer token-novo');
  });

  it('encerra a sessão quando uma rota protegida responde 401 e o refresh falha', async () => {
    const aoNaoAutorizado = vi.fn();
    const renovar = vi.fn(async () => null);
    configurarAuth(() => 'token-vencido', aoNaoAutorizado, renovar);

    api.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
      Promise.reject(Object.assign(erroApi(401), { config }));

    await expect(api.get('/api/ferias/minhas')).rejects.toBeDefined();
    expect(renovar).toHaveBeenCalledTimes(1);
    expect(aoNaoAutorizado).toHaveBeenCalledTimes(1);
  });

  it('no login, 401 significa credencial errada e NÃO derruba a sessão', async () => {
    const aoNaoAutorizado = vi.fn();
    const renovar = vi.fn(async () => 'novo');
    configurarAuth(() => null, aoNaoAutorizado, renovar);

    api.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
      Promise.reject(Object.assign(erroApi(401), { config }));

    await expect(api.post('/api/auth/login', {})).rejects.toBeDefined();
    expect(renovar).not.toHaveBeenCalled();
    expect(aoNaoAutorizado).not.toHaveBeenCalled();
  });

  it('403, 409 e 500 não derrubam a sessão', async () => {
    const aoNaoAutorizado = vi.fn();
    configurarAuth(() => 'tok', aoNaoAutorizado);
    for (const status of [403, 409, 500]) {
      api.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
        Promise.reject(Object.assign(erroApi(status), { config }));
      await expect(api.get('/api/qualquer')).rejects.toBeDefined();
    }
    expect(aoNaoAutorizado).not.toHaveBeenCalled();
  });
});