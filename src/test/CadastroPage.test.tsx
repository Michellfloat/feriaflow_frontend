import { Route, Routes } from 'react-router-dom';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CadastroPage from '../pages/CadastroPage';
import { erroApi, renderizarRotas } from './utils';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.atual }));
const servico = vi.hoisted(() => ({ config: vi.fn() }));
vi.mock('../services/auth', () => ({ authService: servico }));

const rotas = (
  <Routes>
    <Route path="/cadastro" element={<CadastroPage />} />
    <Route path="/inicio" element={<p>tela inicio</p>} />
    <Route path="/login" element={<p>tela login</p>} />
  </Routes>
);

const NOME = 'Como você quer ser chamado(a)?';

async function preencher(u: ReturnType<typeof userEvent.setup>, senha = 'Ferias@2026', confirmacao = senha) {
  await u.type(await screen.findByLabelText(NOME), 'Ana Souza');
  await u.type(screen.getByLabelText('E-mail'), 'ana@empresa.com');
  await u.type(screen.getByLabelText('Senha'), senha);
  await u.type(screen.getByLabelText('Confirme a senha'), confirmacao);
}

describe('CadastroPage', () => {
  const registrar = vi.fn();

  beforeEach(() => {
    registrar.mockReset();
    servico.config.mockReset().mockResolvedValue({ registroPublico: true });
    auth.atual = { registrar };
  });

  it('começa com o botão desabilitado', async () => {
    renderizarRotas(rotas, '/cadastro');
    expect(await screen.findByRole('button', { name: 'Criar conta' })).toBeDisabled();
  });

  it('exige senha forte: o botão só habilita quando todos os requisitos são atendidos', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await preencher(u, 'senhafraca');

    expect(screen.getByTestId('forca-rotulo')).toHaveTextContent('Fraca');
    expect(screen.getByRole('button', { name: 'Criar conta' })).toBeDisabled();
  });

  it('verifica se a confirmação da senha confere', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await preencher(u, 'Ferias@2026', 'Ferias@2027');

    expect(screen.getByText('As senhas não são iguais.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar conta' })).toBeDisabled();
  });

  it('confirma visualmente quando as senhas conferem e habilita o envio', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await preencher(u);

    expect(screen.getByText('As senhas conferem.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar conta' })).toBeEnabled();
  });

  it('valida o formato do e-mail ao sair do campo', async () => {
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await u.type(await screen.findByLabelText('E-mail'), 'isso-nao-e-email');
    await u.tab();

    expect(screen.getByText('Informe um e-mail válido.')).toBeInTheDocument();
  });

  it('envia o nome escolhido, e-mail e senhas e entra no sistema', async () => {
    registrar.mockResolvedValue(undefined);
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await preencher(u);
    await u.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(registrar).toHaveBeenCalledWith({
      nome: 'Ana Souza',
      email: 'ana@empresa.com',
      senha: 'Ferias@2026',
      confirmarSenha: 'Ferias@2026',
    });
    expect(await screen.findByText('tela inicio')).toBeInTheDocument();
  });

  it('mostra o erro do servidor (ex.: e-mail já cadastrado) e continua na tela', async () => {
    registrar.mockRejectedValue(erroApi(409, { detail: 'Já existe um usuário com o e-mail: ana@empresa.com', codigo: 'EMAIL_DUPLICADO' }));
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await preencher(u);
    await u.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe um usuário com o e-mail');
    expect(screen.queryByText('tela inicio')).not.toBeInTheDocument();
  });

  it('pinta o campo quando o servidor devolve erro de validação', async () => {
    registrar.mockRejectedValue(erroApi(400, { detail: 'Dados inválidos', erros: { nome: 'Nome muito curto no servidor' } }));
    const u = userEvent.setup();
    renderizarRotas(rotas, '/cadastro');
    await preencher(u);
    await u.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Nome muito curto no servidor')).toBeInTheDocument();
  });

  it('com o cadastro público desligado, não mostra o formulário', async () => {
    servico.config.mockResolvedValue({ registroPublico: false });
    renderizarRotas(rotas, '/cadastro');

    expect(await screen.findByText(/Peça ao RH/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para o login' })).toBeInTheDocument();
  });
});