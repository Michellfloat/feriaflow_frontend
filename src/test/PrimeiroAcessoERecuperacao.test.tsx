import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import EsqueciSenhaPage from '../pages/EsqueciSenhaPage';
import RedefinirSenhaPage from '../pages/RedefinirSenhaPage';
import { authService } from '../services/auth';

describe('Fluxos de recuperação de senha', () => {
  it('envia solicitação de recuperação e exibe mensagem neutra', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(authService, 'esqueciSenha').mockResolvedValue({
      mensagem: 'Se o e-mail informado estiver cadastrado e ativo, você receberá as instruções.',
    });

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/esqueci-senha']}>
          <Routes>
            <Route path="/esqueci-senha" element={<EsqueciSenhaPage />} />
            <Route path="/login" element={<div>Tela Login</div>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    await user.type(screen.getByLabelText(/e-mail cadastrado/i), 'ana@empresa.com');
    await user.click(screen.getByRole('button', { name: /enviar instruções/i }));

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('ana@empresa.com');
      expect(screen.getByText(/se o e-mail informado estiver cadastrado/i)).toBeInTheDocument();
    });
  });

  it('alerta quando o link de redefinição não possui token', () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/redefinir-senha']}>
          <Routes>
            <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
            <Route path="/esqueci-senha" element={<div>Solicitar Link</div>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText(/link de recuperação incompleto/i)).toBeInTheDocument();
  });

  it('redefine a senha quando o token é válido e as senhas atendem à política', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(authService, 'redefinirSenha').mockResolvedValue({
      mensagem: 'Senha redefinida com sucesso. Faça login com a nova senha.',
    });

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/redefinir-senha?token=abc123token']}>
          <Routes>
            <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
            <Route path="/login" element={<div>Tela Login</div>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    await user.type(screen.getByLabelText(/^nova senha$/i), 'NovaSenha@2026');
    await user.type(screen.getByLabelText(/confirmar nova senha/i), 'NovaSenha@2026');
    await user.click(screen.getByRole('button', { name: /redefinir senha/i }));

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('abc123token', 'NovaSenha@2026', 'NovaSenha@2026');
      expect(screen.getByText(/senha redefinida com sucesso/i)).toBeInTheDocument();
    });
  });
});