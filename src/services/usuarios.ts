import { api } from '../lib/api';
import type { Pagina, Perfil, SaldoFerias, Usuario } from '../types';

export interface FiltroUsuarios {
  busca?: string;
  setorId?: number;
  perfil?: Perfil;
  ativo?: boolean;
  page?: number;
  size?: number;
}

export interface DadosUsuario {
  nome: string;
  email: string;
  perfil: Perfil;
  setorId: number | null;
  cargoId?: number | null;
  dataAdmissao: string | null;
}

export const usuariosService = {
  listar: (filtro: FiltroUsuarios) => api.get<Pagina<Usuario>>('/api/usuarios', { params: filtro }).then((r) => r.data),
  criar: (dados: DadosUsuario & { senha: string }) => api.post<Usuario>('/api/usuarios', dados).then((r) => r.data),
  atualizar: (id: number, dados: DadosUsuario & { ativo: boolean }) =>
    api.put<Usuario>(`/api/usuarios/${id}`, dados).then((r) => r.data),
  redefinirSenha: (id: number, novaSenha: string) =>
    api.put<void>(`/api/usuarios/${id}/senha`, { novaSenha }).then(() => undefined),
  saldo: (id: number, referencia?: string) =>
    api.get<SaldoFerias>(`/api/usuarios/${id}/saldo`, { params: { referencia } }).then((r) => r.data),
};