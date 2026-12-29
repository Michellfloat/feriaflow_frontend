import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RiscoFeriasPage from '../pages/RiscoFeriasPage';
import { riscoFeriasService } from '../services/riscoFerias';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    geridos: [{ id: 10, nome: 'Operações', limiteSimultaneo: 3, gestorId: 1, gestorNome: 'Gestor', criadoEm: '2026-01-01T00:00:00' }],
  }),
}));

describe('RiscoFeriasPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exibe KPIs, filtra itens com cobertura pendente e refaz consulta ao alterar janela', async () => {
    const user = userEvent.setup();
    const consultarSpy = vi.spyOn(riscoFeriasService, 'consultar').mockResolvedValue({
      referencia: '2026-12-29',
      diasLimite: 90,
      cltHabilitada: true,
      totalColaboradoresAvaliados: 5,
      totalSemDataAdmissao: 1,
      totalVencidos: 1,
      totalCriticos: 1,
      totalAlerta: 0,
      totalAtencao: 0,
      totalEmRisco: 2,
      totalComPendente: 1,
      itens: [
        {
          usuarioId: 101,
          usuarioNome: 'Ana Silva',
          usuarioEmail: 'ana@empresa.com',
          setorId: 10,
          setorNome: 'Operações',
          cargoId: 1,
          cargoNome: 'Classe I',
          aquisitivoInicio: '2024-12-20',
          aquisitivoFim: '2025-12-19',
          concessivoFim: '2026-12-20',
          diasParaVencer: -9,
          nivel: 'VENCIDO',
          direitoDias: 30,
          aprovados: 15,
          pendentes: 0,
          saldo: 15,
          fracoes: 1,
          coberturaPendente: false,
        },
        {
          usuarioId: 102,
          usuarioNome: 'Bruno Costa',
          usuarioEmail: 'bruno@empresa.com',
          setorId: 10,
          setorNome: 'Operações',
          cargoId: 1,
          cargoNome: 'Classe I',
          aquisitivoInicio: '2025-01-20',
          aquisitivoFim: '2026-01-19',
          concessivoFim: '2027-01-20',
          diasParaVencer: 22,
          nivel: 'CRITICO',
          direitoDias: 30,
          aprovados: 10,
          pendentes: 20,
          saldo: 20,
          fracoes: 1,
          coberturaPendente: true,
        },
      ],
    });

    render(<RiscoFeriasPage />);

    await waitFor(() => {
      expect(screen.getByText('Ana Silva')).toBeInTheDocument();
      expect(screen.getByText('Bruno Costa')).toBeInTheDocument();
      expect(screen.getByText(/1 colaborador ativo está sem data de admissão/i)).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText(/apenas sem pedido pendente cobrindo o saldo/i));
    expect(screen.getByText('Ana Silva')).toBeInTheDocument();
    expect(screen.queryByText('Bruno Costa')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/janela de vencimento/i), '60');
    await waitFor(() => {
      expect(consultarSpy).toHaveBeenCalledWith({ setorId: undefined, diasLimite: 60 });
    });
  });
});