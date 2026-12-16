import { api } from '../lib/api';
import type { LoginResponse, Usuario } from '../types';

export interface ConfigPublica {
  registroPublico: boolean;
}

export interface MensagemResponse {
  mensagem: string;
}

export const authService = {
  config: () => api.get<ConfigPublica>('/api/auth/config').then((r) => r.data),
  login: (email: string, senha: string, lembrar = false) =>
    api.post<LoginResponse>('/api/auth/login', { email, senha, lembrar }).then((r) => r.data),
  registrar: (dados: { nome: string; email: string; senha: string; confirmarSenha: string }) =>
    api.post<LoginResponse>('/api/auth/registrar', dados).then((r) => r.data),
  refresh: () => api.post<LoginResponse>('/api/auth/refresh').then((r) => r.data),
  logout: () => api.post<void>('/api/auth/logout').then(() => undefined),
  me: () => api.get<Usuario>('/api/auth/me').then((r) => r.data),
  atualizarPerfil: (nome: string) => api.put<Usuario>('/api/auth/me', { nome }).then((r) => r.data),
  definirFoto: (foto: string) => api.put<Usuario>('/api/auth/me/foto', { foto }).then((r) => r.data),
  removerFoto: () => api.delete<Usuario>('/api/auth/me/foto').then((r) => r.data),
  alterarSenha: (senhaAtual: string, novaSenha: string) =>
    api.post<void>('/api/auth/alterar-senha', { senhaAtual, novaSenha }).then(() => undefined),
  primeiroAcesso: (novaSenha: string, confirmarSenha: string) =>
    api.post<Usuario>('/api/auth/primeiro-acesso', { novaSenha, confirmarSenha }).then((r) => r.data),
  esqueciSenha: (email: string) =>
    api.post<MensagemResponse>('/api/auth/esqueci-senha', { email }).then((r) => r.data),
  redefinirSenha: (token: string, novaSenha: string, confirmarSenha: string) =>
    api.post<MensagemResponse>('/api/auth/redefinir-senha', { token, novaSenha, confirmarSenha }).then((r) => r.data),
};