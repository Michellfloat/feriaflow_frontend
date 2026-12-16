import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Modal } from '../components/ui/Modal';

function FormularioTeste() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  return (
    <Modal aberto titulo="Novo colaborador" onFechar={() => {}}>
      <input aria-label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      <input aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
    </Modal>
  );
}

describe('Modal', () => {
  it('mantém o foco no campo atual enquanto o usuário digita e o componente re-renderiza', async () => {
    const user = userEvent.setup();
    render(<FormularioTeste />);

    const inputEmail = screen.getByLabelText('E-mail');
    await user.click(inputEmail);
    await user.type(inputEmail, 'ana@empresa.com');

    expect(inputEmail).toHaveFocus();
    expect(inputEmail).toHaveValue('ana@empresa.com');
  });
});