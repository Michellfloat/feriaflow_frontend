import axios, { AxiosError } from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');

let obterToken: () => string | null = () => null;
let aoNaoAutorizado: () => void = () => {};

/** O AuthContext registra aqui como ler o token e o que fazer quando a API responde 401. */
export function configurarAuth(ler: () => string | null, naoAutorizado: () => void) {
  obterToken = ler;
  aoNaoAutorizado = naoAutorizado;
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = obterToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (resposta) => resposta,
  (erro: AxiosError) => {
    const urlDoLogin = erro.config?.url?.includes('/api/auth/login') ?? false;
    // Token expirado/inválido em qualquer rota protegida: encerra a sessão. No login, 401 = credenciais erradas.
    if (erro.response?.status === 401 && !urlDoLogin) {
      aoNaoAutorizado();
    }
    return Promise.reject(erro);
  },
);