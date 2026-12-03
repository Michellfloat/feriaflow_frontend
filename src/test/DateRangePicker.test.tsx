import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SeletorDeIntervalo, type Intervalo } from '../components/DateRangePicker';

function Exemplo({ minimo = '2026-12-01', onMesVisivel }: { minimo?: string; onMesVisivel?: (a: number, m: number) => void }) {
  const [valor, setValor] = useState<Intervalo>({ inicio: null, fim: null });
  return (
    <SeletorDeIntervalo
      valor={valor}
      onMudar={setValor}
      minimo={minimo}
      feriados={{ '2026-12-25': 'Natal' }}
      {...(onMesVisivel && { onMesVisivel })}
    />
  );
}

const dia = (n: number, mes = 'dezembro', ano = 2026) => screen.getByRole('button', { name: `${n} de ${mes} de ${ano}` });

describe('SeletorDeIntervalo', () => {
  it('orienta o usuário a cada passo', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('Escolha o primeiro dia');

    await u.click(dia(10));
    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('Início em 10/12/2026');
  });

  it('exibe imediatamente a quantidade de dias selecionados', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(10));
    await u.click(dia(20));

    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('11 dias selecionados');
    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('10/12/2026 a 20/12/2026');
  });

  it('usa singular para um único dia', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(10));
    await u.click(dia(10));
    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('1 dia selecionado');
  });

  it('clicar num dia anterior ao início recomeça a seleção', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(10));
    await u.click(dia(5));

    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('Início em 05/12/2026');
  });

  it('clicar depois de um intervalo completo começa um novo', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(10));
    await u.click(dia(20));
    await u.click(dia(15));

    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('Início em 15/12/2026');
  });

  it('não permite escolher dias anteriores ao mínimo', async () => {
    const u = userEvent.setup();
    render(<Exemplo minimo="2026-12-05" />);

    expect(dia(3)).toBeDisabled();
    expect(dia(4)).toBeDisabled();
    expect(dia(5)).toBeEnabled();
    await u.click(dia(3));
    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('Escolha o primeiro dia');
  });

  it('destaca e descreve os feriados', () => {
    render(<Exemplo />);
    expect(screen.getByRole('button', { name: '25 de dezembro de 2026, feriado: Natal' })).toBeInTheDocument();
  });

  it('marca o início e o fim como selecionados (aria-pressed)', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(10));
    await u.click(dia(12));

    expect(dia(10)).toHaveAttribute('aria-pressed', 'true');
    expect(dia(12)).toHaveAttribute('aria-pressed', 'true');
    expect(dia(11)).toHaveAttribute('aria-pressed', 'false');
  });

  it('navega entre meses e avisa qual mês ficou visível', async () => {
    const u = userEvent.setup();
    const aoNavegar = vi.fn();
    render(<Exemplo onMesVisivel={aoNavegar} />);

    await u.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(aoNavegar).toHaveBeenLastCalledWith(2027, 0);
    expect(dia(10, 'janeiro', 2027)).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await u.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(aoNavegar).toHaveBeenLastCalledWith(2026, 10);
  });

  it('o intervalo pode atravessar a virada do mês', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(28));
    await u.click(dia(5, 'janeiro', 2027));

    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('9 dias selecionados');
  });

  it('"Limpar" zera a seleção', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(dia(10));
    await u.click(dia(20));
    await u.click(screen.getByRole('button', { name: 'Limpar' }));

    expect(screen.getByTestId('resumo-intervalo')).toHaveTextContent('Escolha o primeiro dia');
    expect(screen.queryByRole('button', { name: 'Limpar' })).not.toBeInTheDocument();
  });
});