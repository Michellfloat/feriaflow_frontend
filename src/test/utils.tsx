import { AxiosError, type AxiosResponse } from 'axios';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, type InitialEntry } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import type { Perfil, Setor, Usuario } from '../types';

/** Erro do Axios com o corpo no formato da API (RFC 7807 + campos próprios). */
export function erroApi(status: number, corpo: Record<string, unknown> = {}): AxiosError {
  const resposta = { status, statusText: '', data: corpo, headers: {}, config: {} } as AxiosResponse;
  return new AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', undefined, undefined, resposta);
}

export function usuarioDe(perfil: Perfil, extra: Partial<Usuario> = {}): Usuario {
  return {
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@empresa.com',
    perfil,
    setorId: 10,
    setorNome: 'TI',
    ativo: true,
    dataAdmissao: '2020-01-15',
    foto: null,
    criadoEm: '2026-01-01T10:00:00',
    ...extra,
  };
}

export function setorDe(id: number, nome: string, extra: Partial<Setor> = {}): Setor {
  return { id, nome, limiteSimultaneo: 2, gestorId: 7, gestorNome: 'Gil Gestor', criadoEm: '2026-01-01T10:00:00', ...extra };
}

/** Renderiza dentro de Router + Tema + Toast (o que as páginas precisam). */
export function renderizar(ui: ReactElement, rota = '/') {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[rota]}>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>,
  );
}

/** Renderiza um conjunto de <Route> (para testar redirecionamentos e navegaÃ§Ã£o). */
export function renderizarRotas(rotas: ReactElement, entrada: InitialEntry = '/') {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[entrada]}>{rotas}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>,
  );
}