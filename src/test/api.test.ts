import type { InternalAxiosRequestConfig } from 'axios';
import { api, configurarAuth } from '../lib/api';
import { erroApi } from './utils';

describe('cliente Axios (token e sessão expirada)', () => {
  afterEach(() => {
    configurarAuth(() => null, () => {});
  });

  it('envia o Bearer token quando existe sessão', async () => {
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

  it('encerra a sessão quando uma rota protegida responde 401', async () => {
    const aoNaoAutorizado = vi.fn();
    configurarAuth(() => 'token-vencido', aoNaoAutorizado);
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => Promise.reject(Object.assign(erroApi(401), { config }));
    await expect(api.get('/api/ferias/minhas')).rejects.toBeDefined();
    expect(aoNaoAutorizado).toHaveBeenCalledTimes(1);
  });

  it('no login, 401 significa credencial errada e NÃO derruba a sessão', async () => {
    const aoNaoAutorizado = vi.fn();
    configurarAuth(() => null, aoNaoAutorizado);
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => Promise.reject(Object.assign(erroApi(401), { config }));
    await expect(api.post('/api/auth/login', {})).rejects.toBeDefined();
    expect(aoNaoAutorizado).not.toHaveBeenCalled();
  });

  it('403 e 409 não derrubam a sessão', async () => {
    const aoNaoAutorizado = vi.fn();
    configurarAuth(() => 'tok', aoNaoAutorizado);
    for (const status of [403, 409, 500]) {
      api.defaults.adapter = async (config: InternalAxiosRequestConfig) => Promise.reject(Object.assign(erroApi(status), { config }));
      await expect(api.get('/api/qualquer')).rejects.toBeDefined();
    }
    expect(aoNaoAutorizado).not.toHaveBeenCalled();
  });
});
