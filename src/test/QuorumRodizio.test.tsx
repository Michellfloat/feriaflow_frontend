import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import GestorAprovacoesPage from '../pages/GestorAprovacoesPage';
import { feriasService } from '../services/ferias';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    geridos: [{ id: 10, nome: 'Operações', limiteSimultaneo: 3, gestorId: 1, gestorNome: 'Gestor', criadoEm: '2026-01-01T00:00:00' }],
  }),
}));

describe('Quórum mínimo na fila de aprovações', () => {
  it('exige confirmação e justificativa mínima de 10 caracteres quando há alerta de quórum', async () => {
    const user = userEvent.setup();
    vi.spyOn(feriasService, 'pendentes').mockResolvedValue([
      {
        id: 77,
        usuarioId: 101,
        usuarioNome: 'Ana Silva',
        setorId: 10,
        dataInicio: '2027-01-15',
        dataFim: '2027-01-25',
        dias: 11,
        status: 'PENDENTE',
        motivoRejeicao: null,
        decididoPorNome: null,
        decididoEm: null,
        criadoEm: '2026-12-16T10:00:00',
        cargoNome: 'Classe I - Coordenação',
        alertaQuorum: 'Quórum mínimo de Classe I seria violado em 15/01/2027.',
      },
    ]);
    const aprovarSpy = vi.spyOn(feriasService, 'aprovar').mockResolvedValue({} as never);

    render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <GestorAprovacoesPage />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ana Silva')).toBeInTheDocument();
      expect(screen.getByText(/quórum mínimo de classe i seria violado/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^aprovar$/i }));
    expect(await screen.findByRole('dialog', { name: /confirmar aprovação com exceção de quórum/i })).toBeInTheDocument();

    const btnConfirmar = screen.getByRole('button', { name: /aprovar mesmo assim \(exceção\)/i });
    expect(btnConfirmar).toBeDisabled();

    const campoJustificativa = screen.getByLabelText(/justificativa da exceção de quórum/i);
    await user.type(campoJustificativa, 'Urgente');
    expect(btnConfirmar).toBeDisabled();

    await user.clear(campoJustificativa);
    await user.type(campoJustificativa, 'Cobertura garantida pela equipe vizinha');
    expect(btnConfirmar).toBeEnabled();

    await user.click(btnConfirmar);
    await waitFor(() => {
      expect(aprovarSpy).toHaveBeenCalledWith(77, true, 'Cobertura garantida pela equipe vizinha');
    });
  });
});