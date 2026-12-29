import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuorumCalendarioPainel } from '../components/QuorumCalendarioPainel';
import { feriasService } from '../services/ferias';

describe('QuorumCalendarioPainel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('destaca dia crítico automaticamente, exibe nomes e permite alternar para dia em risco', async () => {
    const user = userEvent.setup();
    vi.spyOn(feriasService, 'calendarioQuorum').mockResolvedValue({
      setorId: 10,
      setorNome: 'Operações',
      inicio: '2027-01-01',
      fim: '2027-01-31',
      cargos: [
        {
          cargoId: 1,
          cargoNome: 'Classe I',
          cargoSigla: 'CLASSE_I',
          nivelHierarquico: 1,
          quorumMinimo: 2,
          totalAtivos: 3,
          diasAbaixoQuorum: 1,
          diasRiscoPendente: 1,
        },
        {
          cargoId: 2,
          cargoNome: 'Classe II',
          cargoSigla: 'CLASSE_II',
          nivelHierarquico: 2,
          quorumMinimo: 1,
          totalAtivos: 1,
          diasAbaixoQuorum: 0,
          diasRiscoPendente: 0,
        },
      ],
      dias: [
        {
          data: '2027-01-15',
          possuiViolacao: true,
          possuiRiscoPendente: false,
          cargos: [
            {
              cargoId: 1,
              cargoNome: 'Classe I',
              cargoSigla: 'CLASSE_I',
              nivelHierarquico: 1,
              quorumMinimo: 2,
              totalAtivos: 3,
              emFeriasAprovadas: 2,
              pendentes: 0,
              ativosRestantes: 1,
              ativosSeTodasAprovadas: 1,
              abaixoQuorum: true,
              riscoPendente: false,
              ausentesAprovados: ['Bruno', 'Carla'],
              ausentesPendentes: [],
            },
            {
              cargoId: 2,
              cargoNome: 'Classe II',
              cargoSigla: 'CLASSE_II',
              nivelHierarquico: 2,
              quorumMinimo: 1,
              totalAtivos: 1,
              emFeriasAprovadas: 0,
              pendentes: 0,
              ativosRestantes: 1,
              ativosSeTodasAprovadas: 1,
              abaixoQuorum: false,
              riscoPendente: false,
              ausentesAprovados: [],
              ausentesPendentes: [],
            },
          ],
        },
        {
          data: '2027-01-18',
          possuiViolacao: false,
          possuiRiscoPendente: true,
          cargos: [
            {
              cargoId: 1,
              cargoNome: 'Classe I',
              cargoSigla: 'CLASSE_I',
              nivelHierarquico: 1,
              quorumMinimo: 2,
              totalAtivos: 3,
              emFeriasAprovadas: 1,
              pendentes: 1,
              ativosRestantes: 2,
              ativosSeTodasAprovadas: 1,
              abaixoQuorum: false,
              riscoPendente: true,
              ausentesAprovados: ['Bruno'],
              ausentesPendentes: ['Ana'],
            },
            {
              cargoId: 2,
              cargoNome: 'Classe II',
              cargoSigla: 'CLASSE_II',
              nivelHierarquico: 2,
              quorumMinimo: 1,
              totalAtivos: 1,
              emFeriasAprovadas: 0,
              pendentes: 0,
              ativosRestantes: 1,
              ativosSeTodasAprovadas: 1,
              abaixoQuorum: false,
              riscoPendente: false,
              ausentesAprovados: [],
              ausentesPendentes: [],
            },
          ],
        },
      ],
    });

    render(<QuorumCalendarioPainel setorId={10} inicio="2027-01-01" fim="2027-01-31" />);

    await waitFor(() => {
      expect(screen.getByText('Detalhe de 15/01/2027')).toBeInTheDocument();
      expect(screen.getByText('Bruno, Carla')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /18\/01\/2027/i }));
    expect(screen.getByText('Detalhe de 18/01/2027')).toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filtrar por classe/i), '2');
    expect(screen.getByText(/sem ausências ou riscos no período/i)).toBeInTheDocument();
  });

  it('mostra estado vazio quando nenhum cargo tem quórum configurado', async () => {
    vi.spyOn(feriasService, 'calendarioQuorum').mockResolvedValue({
      setorId: 10,
      setorNome: 'Operações',
      inicio: '2027-01-01',
      fim: '2027-01-31',
      cargos: [],
      dias: [],
    });

    render(<QuorumCalendarioPainel setorId={10} inicio="2027-01-01" fim="2027-01-31" />);

    await waitFor(() => {
      expect(screen.getByText(/nenhum quórum mínimo configurado neste setor/i)).toBeInTheDocument();
    });
  });
});