import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CampoSenha } from '../components/PasswordField';

function Exemplo() {
  const [valor, setValor] = useState('');
  return <CampoSenha rotulo="Senha" valor={valor} onMudar={setValor} mostrarForca />;
}

describe('CampoSenha (ajuda de senha forte)', () => {
  it('mostra a força e os requisitos que faltam', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    const campo = screen.getByLabelText('Senha');

    await u.type(campo, 'abc');
    expect(screen.getByTestId('forca-rotulo')).toHaveTextContent('Fraca');
    const itens = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(itens).toHaveLength(6);
    expect(itens.find((i) => /maiúscula/.test(i.textContent ?? ''))).toHaveTextContent('(pendente)');
    expect(itens.find((i) => /minúscula/.test(i.textContent ?? ''))).toHaveTextContent('(atendido)');
  });

  it('evolui até "Forte" conforme os requisitos são atendidos', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    const campo = screen.getByLabelText('Senha');

    await u.type(campo, 'Abcdef12');
    expect(screen.getByTestId('forca-rotulo')).toHaveTextContent('Razoável'); // falta símbolo
    await u.type(campo, '!');
    expect(screen.getByTestId('forca-rotulo')).toHaveTextContent('Boa');
    await u.type(campo, 'xyz');
    expect(screen.getByTestId('forca-rotulo')).toHaveTextContent('Forte');
    expect(within(screen.getByRole('list')).getAllByText(/\(atendido\)/)).toHaveLength(6);
  });

  it('espaço invalida a senha (mesma regra do servidor)', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.type(screen.getByLabelText('Senha'), 'Abcdef1! x');
    const sem = within(screen.getByRole('list')).getAllByRole('listitem').find((i) => /Sem espaços/.test(i.textContent ?? ''));
    expect(sem).toHaveTextContent('(pendente)');
    expect(screen.getByTestId('forca-rotulo')).not.toHaveTextContent('Forte');
  });

  it('alterna entre ocultar e mostrar a senha', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'password');

    await u.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(campo).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute('aria-pressed', 'true');

    await u.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(campo).toHaveAttribute('type', 'password');
  });

  it('sem mostrarForca não exibe a lista de requisitos (ex.: campo de login)', () => {
    render(<CampoSenha rotulo="Senha" valor="" onMudar={() => {}} />);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('exibe a mensagem de erro com role=alert', () => {
    render(<CampoSenha rotulo="Senha" valor="" onMudar={() => {}} erro="As senhas não são iguais." />);
    expect(screen.getByRole('alert')).toHaveTextContent('As senhas não são iguais.');
    expect(screen.getByLabelText('Senha')).toBeInvalid();
  });
});