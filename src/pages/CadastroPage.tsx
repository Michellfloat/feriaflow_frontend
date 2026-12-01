import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { CampoSenha } from '../components/PasswordField';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Alerta, Carregando } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { errosDeCampo, mensagemDeErro } from '../lib/errors';
import { avaliarSenha } from '../lib/password';
import { authService } from '../services/auth';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CadastroPage() {
  const { registrar } = useAuth();
  const navegar = useNavigate();
  const config = useAsync(() => authService.config(), []);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [tocado, setTocado] = useState({ nome: false, email: false, confirmacao: false });
  const [erro, setErro] = useState<string | null>(null);
  const [errosServidor, setErrosServidor] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const senhaOk = avaliarSenha(senha).valida;
  const nomeOk = nome.trim().length >= 2;
  const emailOk = EMAIL_VALIDO.test(email.trim());
  const confere = confirmacao.length > 0 && confirmacao === senha;
  const formularioOk = nomeOk && emailOk && senhaOk && confere;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!formularioOk) return;
    setErro(null);
    setErrosServidor({});
    setEnviando(true);
    try {
      await registrar({ nome, email, senha, confirmarSenha: confirmacao });
      navegar('/inicio', { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
      setErrosServidor(errosDeCampo(err));
      setEnviando(false);
    }
  }

  if (config.carregando) {
    return (
      <AuthShell titulo="Criar conta" subtitulo="Só leva um minuto.">
        <Carregando />
      </AuthShell>
    );
  }

  if (config.data && !config.data.registroPublico) {
    return (
      <AuthShell titulo="Criar conta" subtitulo="O cadastro por conta própria está desativado.">
        <Alerta tom="aviso">Peça ao RH da sua empresa para criar o seu acesso.</Alerta>
        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-medium text-brand hover:underline">
            Voltar para o login
          </Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      titulo="Criar conta"
      subtitulo="Depois de criar a conta, o RH vincula você ao seu setor para liberar o pedido de férias."
      rodape={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="font-medium text-brand hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={enviar} className="space-y-4" noValidate>
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        <Input
          rotulo="Como você quer ser chamado(a)?"
          dica="Esse nome aparece no topo do sistema e para o seu gestor."
          autoComplete="name"
          value={nome}
          maxLength={150}
          onChange={(e) => setNome(e.target.value)}
          onBlur={() => setTocado((t) => ({ ...t, nome: true }))}
          erro={(tocado.nome && !nomeOk && 'Informe ao menos 2 caracteres.') || errosServidor.nome}
        />
        <Input
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTocado((t) => ({ ...t, email: true }))}
          erro={(tocado.email && !emailOk && 'Informe um e-mail válido.') || errosServidor.email}
        />
        <CampoSenha
          rotulo="Senha"
          autoComplete="new-password"
          mostrarForca
          valor={senha}
          onMudar={setSenha}
          erro={errosServidor.senha}
        />
        <div>
          <CampoSenha
            rotulo="Confirme a senha"
            autoComplete="new-password"
            valor={confirmacao}
            onMudar={(v) => {
              setConfirmacao(v);
              setTocado((t) => ({ ...t, confirmacao: true }));
            }}
            erro={tocado.confirmacao && confirmacao.length > 0 && !confere ? 'As senhas não são iguais.' : undefined}
          />
          {confere && (
            <p className="mt-1.5 text-sm text-ok" role="status">
              As senhas conferem.
            </p>
          )}
        </div>
        <Button type="submit" className="w-full" carregando={enviando} disabled={!formularioOk}>
          Criar conta
        </Button>
      </form>
    </AuthShell>
  );
}