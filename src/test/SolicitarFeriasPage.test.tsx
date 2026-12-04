import { Route, Routes } from 'react-router-dom';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SolicitarFeriasPage from '../pages/SolicitarFeriasPage';
import type { Disponibilidade, SaldoFerias } from '../types';
import { erroApi, renderizarRotas, usuarioDe } from './utils';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.atual }));
const ferias = vi.hoisted(() => ({ verificar: vi.fn(), saldo: vi.fn(), solicitar: vi.fn() }));
vi.mock('../services/ferias', () => ({ feriasService: ferias }));
const feriados = vi.hoisted(() => ({ listar: vi.fn() }));
vi.mock('../services/feriados', () => ({ feriadosService: feriados }));

const SALDO: SaldoFerias = {
  cltHabilitada: true,
  dataAdmissao: '2020-01-15',
  referencia: '2026-12-01',
  primeiraDataPermitida: '2021-01-15',
  periodos: [{ inicio: '2025-01-15', fim: '2026-01-14', concessivoFim: '2027-01-14', direitoDias: 30, aprovados: 0, pendentes: 0, saldo: 30, fracoes: 0, vencido: false }],
};

const disponivel = (dias: number): Disponibilidade => ({ dataInicio: '2026-12-10', dataFim: '2026-12-20', dias, disponivel: true, codigo: null, mensagem: null });

const rotas = (
  <Routes>
    <Route path="/solicitar" element={<SolicitarFeriasPage />} />
    <Route path="/minhas-ferias" element={<p>tela meus pedidos</p>} />
  </Routes>
);

const dia = (n: number) => screen.getByRole('button', { name: new RegExp(`^${n} de dezembro de 2026`) });

async function escolherPeriodo(u: ReturnType<typeof userEvent.setup>) {
  await u.click(await screen.findByRole('button', { name: '10 de dezembro de 2026' }));
  await u.click(dia(20));
}

describe('SolicitarFeriasPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] }); // "hoje" = 01/12/2026; os timers continuam reais (debounce)
    vi.setSystemTime(new Date(2026, 11, 1, 12, 0, 0));
    auth.atual = { usuario: usuarioDe('COLABORADOR') };
    ferias.verificar.mockReset().mockResolvedValue(disponivel(11));
    ferias.saldo.mockReset().mockResolvedValue(SALDO);
    ferias.solicitar.mockReset().mockResolvedValue({ id: 1 });
    feriados.listar.mockReset().mockResolvedValue([{ id: null, data: '2026-12-25', nome: 'Natal', origem: 'NACIONAL', recorrente: false }]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra a quantidade de dias assim que o intervalo é escolhido, antes de qualquer resposta do servidor', async () => {
    ferias.verificar.mockReturnValue(new Promise(() => {})); // servidor "pensando"
    const u = userEvent.setup();
    renderizarRotas(rotas, '/solicitar');
    await escolherPeriodo(u);

    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('11 dias selecionados');
  });

  it('confere as regras no servidor e libera o envio quando o período está disponível', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/solicitar');
    expect(screen.getByRole('button', { name: 'Enviar solicitação' })).toBeDisabled();
    await escolherPeriodo(u);

    expect(await screen.findByText('Período disponível')).toBeInTheDocument();
    expect(ferias.verificar).toHaveBeenCalledWith('2026-12-10', '2026-12-20');
    expect(screen.getByRole('button', { name: 'Enviar solicitação' })).toBeEnabled();
  });

  it('avisa com clareza quando o limite do setor já foi atingido e bloqueia o envio', async () => {
    ferias.verificar.mockResolvedValue({
      dataInicio: '2026-12-10', dataFim: '2026-12-20', dias: 11, disponivel: false, codigo: 'LIMITE_SETOR_ATINGIDO',
      mensagem: 'O limite de 1 pessoa(s) em férias simultâneas do setor TI foi atingido em 15/12/2026.',
    });
    const u = userEvent.setup();
    renderizarRotas(rotas, '/solicitar');
    await escolherPeriodo(u);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('O limite do setor já foi atingido nesse período');
    expect(alerta).toHaveTextContent('15/12/2026');
    expect(screen.getByRole('button', { name: 'Enviar solicitação' })).toBeDisabled();
  });

  it('explica a vedação da CLT para início antes de feriado/fim de semana', async () => {
    ferias.verificar.mockResolvedValue({
      dataInicio: '2026-12-10', dataFim: '2026-12-20', dias: 11, disponivel: false, codigo: 'INICIO_VEDADO',
      mensagem: 'As férias não podem começar nos 2 dias que antecedem fim de semana (12/12/2026).',
    });
    const u = userEvent.setup();
    renderizarRotas(rotas, '/solicitar');
    await escolherPeriodo(u);

    expect(await screen.findByRole('alert')).toHaveTextContent('2 dias que antecedem feriado ou fim de semana');
  });

  it('envia a solicitação e volta para "Meus pedidos"', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/solicitar');
    await escolherPeriodo(u);
    await screen.findByText('Período disponível');
    await u.click(screen.getByRole('button', { name: 'Enviar solicitação' }));

    expect(ferias.solicitar).toHaveBeenCalledWith('2026-12-10', '2026-12-20');
    expect(await screen.findByText('tela meus pedidos')).toBeInTheDocument();
  });

  it('se o limite estourar entre a conferência e o envio, mostra a resposta do servidor', async () => {
    ferias.solicitar.mockRejectedValue(erroApi(409, {
      codigo: 'LIMITE_SETOR_ATINGIDO',
      detail: 'O limite de 1 pessoa(s) em férias simultâneas do setor TI foi atingido em 12/12/2026.',
    }));
    const u = userEvent.setup();
    renderizarRotas(rotas, '/solicitar');
    await escolherPeriodo(u);
    await screen.findByText('Período disponível');
    await u.click(screen.getByRole('button', { name: 'Enviar solicitação' }));

    const alerta = await screen.findAllByRole('alert');
    expect(alerta.some((a) => /limite do setor já foi atingido/.test(a.textContent ?? ''))).toBe(true);
    expect(screen.queryByText('tela meus pedidos')).not.toBeInTheDocument();
  });

  it('destaca os feriados no calendário', async () => {
    renderizarRotas(rotas, '/solicitar');
    expect(await screen.findByRole('button', { name: '25 de dezembro de 2026, feriado: Natal' })).toBeInTheDocument();
    expect(feriados.listar).toHaveBeenCalledWith(2026);
  });

  it('mostra o saldo por período aquisitivo', async () => {
    renderizarRotas(rotas, '/solicitar');
    expect(await screen.findByText('30 dias')).toBeInTheDocument();
    expect(screen.getByText(/15\/01\/2025 a 14\/01\/2026/)).toBeInTheDocument();
  });

  it('sem data de admissão, orienta a procurar o RH', async () => {
    ferias.saldo.mockResolvedValue({ ...SALDO, dataAdmissao: null, periodos: [] });
    renderizarRotas(rotas, '/solicitar');
    expect(await screen.findByText(/data de admissão não está cadastrada/)).toBeInTheDocument();
  });

  it('quem ainda não tem setor não vê o calendário e é orientado', () => {
    auth.atual = { usuario: usuarioDe('COLABORADOR', { setorId: null, setorNome: null }) };
    renderizarRotas(rotas, '/solicitar');

    expect(screen.getByText('Você ainda não está vinculado a um setor')).toBeInTheDocument();
    expect(screen.queryByTestId('resumo-intervalo')).not.toBeInTheDocument();
  });
});