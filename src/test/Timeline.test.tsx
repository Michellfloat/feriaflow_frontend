import { render, screen } from '@testing-library/react';
import { colunasDaBarra, Timeline } from '../components/Timeline';
import type { Feriado, Ferias, Membro, OcupacaoDia } from '../types';

const ferias = (id: number, usuarioId: number, nome: string, ini: string, fim: string, status: Ferias['status'], dias: number): Ferias => ({
  id, usuarioId, usuarioNome: nome, setorId: 1, dataInicio: ini, dataFim: fim, dias, status,
  motivoRejeicao: null, decididoPorNome: null, decididoEm: null, criadoEm: '2026-11-01T10:00:00',
});

const MEMBROS: Membro[] = [
  { id: 1, nome: 'Ana Souza', email: 'ana@x.com', perfil: 'COLABORADOR' },
  { id: 2, nome: 'Beto Lima', email: 'beto@x.com', perfil: 'COLABORADOR' },
  { id: 3, nome: 'Carla Dias', email: 'carla@x.com', perfil: 'COLABORADOR' },
];
const FERIADOS: Feriado[] = [{ id: null, data: '2026-12-25', nome: 'Natal', origem: 'NACIONAL', recorrente: false }];
const OCUPACAO: OcupacaoDia[] = [
  { data: '2026-12-10', aprovadas: 1, pendentes: 0, limiteAtingido: true, conflitoPotencial: true },
  { data: '2026-12-11', aprovadas: 0, pendentes: 2, limiteAtingido: false, conflitoPotencial: true },
];

function desenhar(extra: Partial<Parameters<typeof Timeline>[0]> = {}) {
  return render(
    <Timeline
      inicio="2026-12-01"
      fim="2026-12-31"
      limite={1}
      membros={MEMBROS}
      feriados={FERIADOS}
      ocupacao={OCUPACAO}
      ferias={[
        ferias(1, 1, 'Ana Souza', '2026-12-10', '2026-12-20', 'APROVADA', 11),
        ferias(2, 2, 'Beto Lima', '2026-11-25', '2026-12-05', 'PENDENTE', 11),
        ferias(3, 3, 'Carla Dias', '2026-12-01', '2026-12-03', 'REJEITADA', 3),
      ]}
      {...extra}
    />,
  );
}

describe('colunasDaBarra (posição na grade)', () => {
  it('dia 1 da janela fica na coluna 2 (a 1 é a dos nomes); o fim é exclusivo', () => {
    expect(colunasDaBarra('2026-12-01', '2026-12-31', '2026-12-10', '2026-12-20')).toEqual({ inicio: 11, fim: 22 });
    expect(colunasDaBarra('2026-12-01', '2026-12-31', '2026-12-01', '2026-12-01')).toEqual({ inicio: 2, fim: 3 });
  });

  it('recorta férias que começam antes da janela', () => {
    expect(colunasDaBarra('2026-12-01', '2026-12-31', '2026-11-25', '2026-12-05')).toEqual({ inicio: 2, fim: 7 });
  });

  it('recorta férias que terminam depois da janela', () => {
    expect(colunasDaBarra('2026-12-01', '2026-12-31', '2026-12-28', '2027-01-10')).toEqual({ inicio: 29, fim: 33 });
  });
});

describe('Timeline (Gantt da equipe)', () => {
  it('mostra uma linha por integrante, inclusive quem não tem férias', () => {
    desenhar();
    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByText('Beto Lima')).toBeInTheDocument();
    expect(screen.getByText('Carla Dias')).toBeInTheDocument();
  });

  it('desenha barras de férias aprovadas e pendentes com descrição acessível', () => {
    desenhar();
    expect(screen.getByRole('img', { name: 'Ana Souza: 10/12/2026 a 20/12/2026, 11 dias, Aprovada' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Beto Lima: 25/11/2026 a 05/12/2026, 11 dias, Pendente' })).toBeInTheDocument();
  });

  it('não desenha pedidos rejeitados nem cancelados', () => {
    desenhar();
    expect(screen.queryByRole('img', { name: /Carla Dias/ })).not.toBeInTheDocument();
  });

  it('realça os dias em que o limite do setor foi atingido', () => {
    desenhar();
    const celula = screen.getByTitle('1 aprovada(s), 0 pendente(s)');
    expect(celula).toHaveTextContent('1');
    expect(celula.className).toContain('bg-bad-soft');
  });

  it('avisa quando aprovar os pendentes ultrapassaria o limite', () => {
    desenhar();
    const celula = screen.getByTitle('0 aprovada(s), 2 pendente(s)');
    expect(celula.className).toContain('bg-warn-soft');
  });

  it('informa o limite e marca os feriados no cabeçalho', () => {
    desenhar();
    expect(screen.getByText('limite: 1')).toBeInTheDocument();
    expect(screen.getByTitle('Natal')).toBeInTheDocument();
  });

  it('inclui no quadro quem tem férias mesmo fora da lista de membros (ex.: transferido)', () => {
    desenhar({ membros: [], ferias: [ferias(9, 77, 'Dora Antiga', '2026-12-02', '2026-12-04', 'APROVADA', 3)] });
    expect(screen.getByText('Dora Antiga')).toBeInTheDocument();
  });

  it('equipe vazia mostra uma mensagem em vez de um quadro em branco', () => {
    desenhar({ membros: [], ferias: [], ocupacao: [] });
    expect(screen.getByText('Nenhum integrante neste setor.')).toBeInTheDocument();
  });

  it('tem legenda para o usuário interpretar as cores', () => {
    desenhar();
    expect(screen.getByText('Limite do setor atingido')).toBeInTheDocument();
    expect(screen.getByText('Feriado')).toBeInTheDocument();
  });
});