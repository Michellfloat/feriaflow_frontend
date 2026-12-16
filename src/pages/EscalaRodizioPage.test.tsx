import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rodizioService } from '../services/rodizio';
import type { PainelRodizioSetor } from '../types';
import EscalaRodizioPage from './EscalaRodizioPage';

const toastMock = {
  sucesso: vi.fn(),
  erro: vi.fn(),
  info: vi.fn(),
};

vi.mock('../context/ToastContext', () => ({
  useToast: () => toastMock,
}));

vi.mock('../services/rodizio', () => ({
  rodizioService: {
    listarSetoresDisponiveis: vi.fn(),
    painelDoSetor: vi.fn(),
    designar: vi.fn(),
    cancelar: vi.fn(),
  },
}));

function criarPainelBase(podeGerenciar = true): PainelRodizioSetor {
  return {
    setorId: 10,
    setorNome: 'Operações',
    podeGerenciar,
    cargos: [
      { id: 1, nome: 'Classe I', sigla: 'C1', nivelHierarquico: 1, descricao: 'Titular', ativo: true },
      { id: 2, nome: 'Classe II', sigla: 'C2', nivelHierarquico: 2, descricao: 'Intermediário', ativo: true },
    ],
    ciclosPorTitular: [
      {
        titularId: 100,
        titularNome: 'Ana Paula',
        cargoNome: 'Classe I',
        cargoSigla: 'C1',
        cargoNivel: 1,
        cicloAtual: 1,
        totalElegiveis: 2,
        assumiramNoCiclo: 1,
        elegiveis: [
          {
            usuarioId: 101,
            nome: 'Bruno Silva',
            email: 'bruno@empresa.com',
            cargoNome: 'Classe II',
            cargoSigla: 'C2',
            cargoNivel: 2,
            jaAssumiuNoCiclo: true,
            disponivelNoPeriodo: false,
            motivoIndisponibilidade: 'Já assumiu por este titular no ciclo atual',
          },
          {
            usuarioId: 102,
            nome: 'Carla Mendes',
            email: 'carla@empresa.com',
            cargoNome: 'Classe II',
            cargoSigla: 'C2',
            cargoNivel: 2,
            jaAssumiuNoCiclo: false,
            disponivelNoPeriodo: true,
            motivoIndisponibilidade: null,
          },
        ],
      },
    ],
    feriasElegiveis: [
      {
        feriasId: 501,
        titularId: 100,
        titularNome: 'Ana Paula',
        cargoTitularNome: 'Classe I',
        cargoTitularSigla: 'C1',
        cargoTitularNivel: 1,
        dataInicio: '2026-12-14',
        dataFim: '2026-12-23',
        dias: 10,
        cicloAtualTitular: 1,
        substituicaoAtiva: null,
        candidatos: [
          {
            usuarioId: 101,
            nome: 'Bruno Silva',
            email: 'bruno@empresa.com',
            cargoNome: 'Classe II',
            cargoSigla: 'C2',
            cargoNivel: 2,
            jaAssumiuNoCiclo: true,
            disponivelNoPeriodo: false,
            motivoIndisponibilidade: 'Já assumiu por este titular no ciclo atual',
          },
          {
            usuarioId: 102,
            nome: 'Carla Mendes',
            email: 'carla@empresa.com',
            cargoNome: 'Classe II',
            cargoSigla: 'C2',
            cargoNivel: 2,
            jaAssumiuNoCiclo: false,
            disponivelNoPeriodo: true,
            motivoIndisponibilidade: null,
          },
        ],
      },
    ],
    historico: [],
  };
}

describe('EscalaRodizioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(rodizioService.listarSetoresDisponiveis).mockResolvedValue([
      { id: 10, nome: 'Operações', limiteSimultaneo: 2, podeGerenciar: true },
    ]);
  });

  afterEach(() => {
    cleanup();
  });

  it('exibe hierarquia, ferias elegiveis e fila de ciclo do setor', async () => {
    vi.mocked(rodizioService.painelDoSetor).mockResolvedValue(criarPainelBase(true));

    render(<EscalaRodizioPage />);

    expect(await screen.findByText('Gestão habilitada')).toBeTruthy();
    expect(screen.getByText('Nível 1: Classe I')).toBeTruthy();
    expect(screen.getByText('Nível 2: Classe II')).toBeTruthy();
    expect(screen.getAllByText('Ana Paula').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1/2')).toBeTruthy();
    expect(screen.getByText('Assumiu no ciclo')).toBeTruthy();
    expect(screen.getByText('Apto na fila')).toBeTruthy();
  });

  it('permite designar substituto elegivel e bloqueia candidato indisponivel no ciclo', async () => {
    vi.mocked(rodizioService.painelDoSetor).mockResolvedValue(criarPainelBase(true));
    vi.mocked(rodizioService.designar).mockResolvedValueOnce({
      id: 77,
      setorId: 10,
      setorNome: 'Operações',
      feriasId: 501,
      titularId: 100,
      titularNome: 'Ana Paula',
      cargoTitularNome: 'Classe I',
      cargoTitularSigla: 'C1',
      cargoTitularNivel: 1,
      substitutoId: 102,
      substitutoNome: 'Carla Mendes',
      cargoSubstitutoNome: 'Classe II',
      cargoSubstitutoSigla: 'C2',
      cargoSubstitutoNivel: 2,
      dataInicio: '2026-12-14',
      dataFim: '2026-12-23',
      ciclo: 1,
      status: 'ATIVA',
      observacao: 'Cobertura integral',
      motivoCancelamento: null,
      criadoEm: '2026-12-09T14:00:00Z',
    });

    render(<EscalaRodizioPage />);

    const btnDesignar = await screen.findByRole('button', { name: /Designar substituto/i });
    fireEvent.click(btnDesignar);

    expect(await screen.findByText('Designar substituto na Escala Rodízio')).toBeTruthy();

    const opcaoBruno = screen.getByRole('option', { name: /Bruno Silva/i }) as HTMLOptionElement;
    const opcaoCarla = screen.getByRole('option', { name: /Carla Mendes/i }) as HTMLOptionElement;
    expect(opcaoBruno.disabled).toBe(true);
    expect(opcaoCarla.disabled).toBe(false);

    const inputObs = screen.getByPlaceholderText(/Substituição remunerada durante férias do titular/i);
    fireEvent.change(inputObs, { target: { value: 'Cobertura integral' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirmar designação/i }));

    await waitFor(() => {
      expect(rodizioService.designar).toHaveBeenCalledWith(10, {
        feriasId: 501,
        substitutoId: 102,
        observacao: 'Cobertura integral',
      });
    });
    expect(toastMock.sucesso).toHaveBeenCalledWith('Substituto designado na Escala Rodízio.');
  });

  it('permite cancelar substituicao ativa informando motivo', async () => {
    const painelComAtiva = criarPainelBase(true);
    const subAtiva = {
      id: 88,
      setorId: 10,
      setorNome: 'Operações',
      feriasId: 501,
      titularId: 100,
      titularNome: 'Ana Paula',
      cargoTitularNome: 'Classe I',
      cargoTitularSigla: 'C1',
      cargoTitularNivel: 1,
      substitutoId: 102,
      substitutoNome: 'Carla Mendes',
      cargoSubstitutoNome: 'Classe II',
      cargoSubstitutoSigla: 'C2',
      cargoSubstitutoNivel: 2,
      dataInicio: '2026-12-14',
      dataFim: '2026-12-23',
      ciclo: 1,
      status: 'ATIVA' as const,
      observacao: null,
      motivoCancelamento: null,
      criadoEm: '2026-12-09T14:00:00Z',
    };
    painelComAtiva.feriasElegiveis[0]!.substituicaoAtiva = subAtiva;
    painelComAtiva.historico = [subAtiva];

    vi.mocked(rodizioService.painelDoSetor).mockResolvedValue(painelComAtiva);
    vi.mocked(rodizioService.cancelar).mockResolvedValueOnce({ ...subAtiva, status: 'CANCELADA', motivoCancelamento: 'Remanejamento interno' });

    render(<EscalaRodizioPage />);

    const btnCancelar = await screen.findByRole('button', { name: /Cancelar substituição/i });
    fireEvent.click(btnCancelar);

    const inputMotivo = await screen.findByPlaceholderText(/Informe o motivo do cancelamento/i);
    fireEvent.change(inputMotivo, { target: { value: 'Remanejamento interno' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirmar cancelamento/i }));

    await waitFor(() => {
      expect(rodizioService.cancelar).toHaveBeenCalledWith(88, 'Remanejamento interno');
    });
    expect(toastMock.sucesso).toHaveBeenCalledWith('Substituição cancelada.');
  });

  it('oculta botoes de gestao quando usuario tem permissao somente leitura', async () => {
    vi.mocked(rodizioService.painelDoSetor).mockResolvedValue(criarPainelBase(false));

    render(<EscalaRodizioPage />);

    expect(await screen.findByText('Somente visualização')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Designar substituto/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Cancelar substituição/i })).toBeNull();
  });
});