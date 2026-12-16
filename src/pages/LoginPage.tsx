import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { CampoSenha } from '../components/PasswordField';
import { Button } from '../components/ui/Button';
import { Checkbox, Input } from '../components/ui/Field';
import { Alerta } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { mensagemDeErro } from '../lib/errors';
import { authService } from '../services/auth';

export default function LoginPage() {
  const { login } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const config = useAsync(() => authService.config(), []);

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const destino = (local.state as { de?: string } | null)?.de ?? '/inicio';

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await login(email, senha, lembrar);
      navegar(destino, { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Entrar"
      subtitulo="Use o e-mail e a senha da sua conta para ver e pedir férias."
      rodape={
        config.data?.registroPublico ? (
          <>
            Ainda não tem conta?{' '}
            <Link to="/cadastro" className="font-medium text-brand hover:underline">
              Criar conta
            </Link>
          </>
        ) : (
          'Não tem acesso? Peça ao RH da sua empresa.'
        )
      }
    >
      <form onSubmit={enviar} className="space-y-4" noValidate>
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        <Input rotulo="E-mail" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="space-y-1.5">
          <CampoSenha rotulo="Senha" autoComplete="current-password" required valor={senha} onMudar={setSenha} />
          <div className="flex justify-end">
            <Link to="/esqueci-senha" className="text-xs font-medium text-brand hover:underline">
              Esqueci minha senha
            </Link>
          </div>
        </div>
        <Checkbox rotulo="Manter conectado neste dispositivo" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
        <Button type="submit" className="w-full" carregando={enviando} disabled={!email.trim() || !senha}>
          Entrar
        </Button>
      </form>
    </AuthShell>
  );
}