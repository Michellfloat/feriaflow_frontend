import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GestorAprovacoesPage from '../pages/GestorAprovacoesPage';
import type { Ferias } from '../types';
import { erroApi, renderizar, setorDe } from './utils';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.atual }));
const ferias = vi.hoisted(() => ({ pendentes: vi.fn(), aprovar: vi.fn(), rejeitar: vi.fn() }));
vi.mock('../services/ferias', () => ({ feriasService: ferias }));

const pedido = (id: number, nome: string, ini: string, fim: string, dias: number): Ferias => ({
  id, usuarioId: id + 100, usuarioNome: nome, setorId: 10, dataInicio: ini, dataFim: fim, dias, status: 'PENDENTE',
  motivoRejeicao: null, decididoPorNome: null, decididoEm: null, criadoEm: '2026-11-20T09:30:00',
});

const FILA = [pedido(1, 'Ana Souza', '2026-12-10', '2026-12-19', 10), pedido(2, 'Beto Lima', '2026-12-14', '2026-12-27', 14)];

function cartaDe(nome: string) {
  return screen.getByText(nome).closest('li') as HTMLElement;
}

describe('GestorAprovacoesPage', () => {
  beforeEach(() => {
    auth.atual = { geridos: [setorDe(10, 'TI')] };
    ferias.pendentes.mockReset().mockResolvedValue(FILA);
    ferias.aprovar.mockReset().mockResolvedValue({});
    ferias.rejeitar.mockReset().mockResolvedValue({});
  });

  it('lista os pedidos pendentes com período e quantidade de dias', async () => {
    renderizar(<GestorAprovacoesPage />);

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(cartaDe('Ana Souza')).toHaveTextContent('10/12/2026 a 19/12/2026 · 10 dias');
    expect(cartaDe('Beto Lima')).toHaveTextContent('14 dias');
  });

  it('mostra "Tudo em dia" quando a fila está vazia', async () => {
    ferias.pendentes.mockResolvedValue([]);
    renderizar(<GestorAprovacoesPage />);
    expect(await screen.findByText('Tudo em dia')).toBeInTheDocument();
  });

  it('aprova com um clique e recarrega a fila', async () => {
    const u = userEvent.setup();
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Ana Souza');

    ferias.pendentes.mockResolvedValue([FILA[1] as Ferias]);
    await u.click(within(cartaDe('Ana Souza')).getByRole('button', { name: 'Aprovar' }));

    expect(ferias.aprovar).toHaveBeenCalledWith(1);
    await waitFor(() => expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument());
    expect(screen.getByText('Beto Lima')).toBeInTheDocument();
  });

  it('quando o limite do setor impede a aprovação, explica no próprio cartão', async () => {
    ferias.aprovar.mockRejectedValue(erroApi(409, {
      codigo: 'LIMITE_SETOR_ATINGIDO',
      detail: 'O limite de 1 pessoa(s) em férias simultâneas do setor TI foi atingido em 14/12/2026.',
    }));
    const u = userEvent.setup();
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Beto Lima');
    await u.click(within(cartaDe('Beto Lima')).getByRole('button', { name: 'Aprovar' }));

    const alerta = await within(cartaDe('Beto Lima')).findByRole('alert');
    expect(alerta).toHaveTextContent('14/12/2026');
    expect(alerta).toHaveTextContent('Escolha outras datas'); // dica amigável por código
    expect(within(cartaDe('Ana Souza')).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('rejeitar exige justificativa (o botão só habilita com texto)', async () => {
    const u = userEvent.setup();
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Ana Souza');
    await u.click(within(cartaDe('Ana Souza')).getByRole('button', { name: 'Rejeitar' }));

    const modal = await screen.findByRole('dialog', { name: 'Rejeitar pedido' });
    const confirmar = within(modal).getByRole('button', { name: 'Rejeitar pedido' });
    expect(confirmar).toBeDisabled();

    await u.type(within(modal).getByLabelText('Justificativa'), '   ');
    expect(confirmar).toBeDisabled(); // só espaços não vale

    await u.type(within(modal).getByLabelText('Justificativa'), ' Fechamento do trimestre ');
    expect(confirmar).toBeEnabled();
  });

  it('rejeita enviando a justificativa sem espaços nas pontas', async () => {
    const u = userEvent.setup();
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Ana Souza');
    await u.click(within(cartaDe('Ana Souza')).getByRole('button', { name: 'Rejeitar' }));

    const modal = await screen.findByRole('dialog', { name: 'Rejeitar pedido' });
    await u.type(within(modal).getByLabelText('Justificativa'), '  Fechamento do trimestre  ');
    await u.click(within(modal).getByRole('button', { name: 'Rejeitar pedido' }));

    expect(ferias.rejeitar).toHaveBeenCalledWith(1, 'Fechamento do trimestre');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('fechar o modal sem confirmar não rejeita nada', async () => {
    const u = userEvent.setup();
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Ana Souza');
    await u.click(within(cartaDe('Ana Souza')).getByRole('button', { name: 'Rejeitar' }));
    await u.click(await screen.findByRole('button', { name: 'Voltar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(ferias.rejeitar).not.toHaveBeenCalled();
  });

  it('com vários setores, permite filtrar a fila por setor', async () => {
    auth.atual = { geridos: [setorDe(10, 'TI'), setorDe(11, 'Financeiro')] };
    const u = userEvent.setup();
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Ana Souza');
    expect(ferias.pendentes).toHaveBeenLastCalledWith(undefined);

    await u.selectOptions(screen.getByLabelText('Setor'), 'Financeiro');
    await waitFor(() => expect(ferias.pendentes).toHaveBeenLastCalledWith(11));
  });

  it('com um único setor não mostra o filtro', async () => {
    renderizar(<GestorAprovacoesPage />);
    await screen.findByText('Ana Souza');
    expect(screen.queryByLabelText('Setor')).not.toBeInTheDocument();
  });
});