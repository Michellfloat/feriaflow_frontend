import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');

interface ConfigComRetry extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let obterToken: () => string | null = () => null;
let aoNaoAutorizado: () => void = () => {};
let renovarToken: (() => Promise<string | null>) | null = null;
let promessaRefresh: Promise<string | null> | null = null;

/**
 * O AuthContext registra aqui como ler o access token em memória, como renová-lo via cookie HttpOnly
 * (/api/auth/refresh) e o que fazer quando a sessão não puder mais ser recuperada.
 */
export function configurarAuth(
  ler: () => string | null,
  naoAutorizado: () => void,
  renovar?: () => Promise<string | null>,
) {
  obterToken = ler;
  aoNaoAutorizado = naoAutorizado;
  renovarToken = renovar ?? null;
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20_000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = obterToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

function ehRotaDeSessao(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/registrar') ||
    url.includes('/api/auth/refresh') ||
    url.includes('/api/auth/logout')
  );
}

api.interceptors.response.use(
  (resposta) => resposta,
  async (erro: AxiosError) => {
    const config = erro.config as ConfigComRetry | undefined;
    const status = erro.response?.status;

    if (status !== 401 || !config || ehRotaDeSessao(config.url)) {
      return Promise.reject(erro);
    }

    if (!renovarToken || config._retry) {
      aoNaoAutorizado();
      return Promise.reject(erro);
    }

    config._retry = true;

    try {
      if (!promessaRefresh) {
        promessaRefresh = renovarToken().finally(() => {
          promessaRefresh = null;
        });
      }
      const novoToken = await promessaRefresh;
      if (!novoToken) {
        aoNaoAutorizado();
        return Promise.reject(erro);
      }
      config.headers.set('Authorization', `Bearer ${novoToken}`);
      return api(config);
    } catch {
      aoNaoAutorizado();
      return Promise.reject(erro);
    }
  },
);