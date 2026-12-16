import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { CampoSenha } from '../components/PasswordField';
import { Button } from '../components/ui/Button';
import { Alerta } from '../components/ui/feedback';
import { mensagemDeErro } from '../lib/errors';
import { avaliarSenha } from '../lib/password';
import { authService } from '../services/auth';

export default function RedefinirSenhaPage() {
  const [params] = useSearchParams();
  const token = (params.get('token') ?? '').trim();

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [concluido, setConcluido] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const avaliacao = avaliarSenha(novaSenha);
  const senhasConferem = confirmarSenha.length === 0 || novaSenha === confirmarSenha;
  const podeEnviar = token.length > 0 && avaliacao.valida && novaSenha === confirmarSenha;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!podeEnviar) return;
    setErro(null);
    setEnviando(true);
    try {
      const resp = await authService.redefinirSenha(token, novaSenha, confirmarSenha);
      setConcluido(resp.mensagem);
    } catch (err) {
      setErro(mensagemDeErro(err));
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Cadastrar nova senha"
      subtitulo="Escolha uma nova senha forte para voltar a acessar sua conta no FeriaFlow."
      rodape={
        <Link to="/login" className="font-medium text-brand hover:underline">
          Ir para o login
        </Link>
      }
    >
      {!token ? (
        <div className="space-y-4">
          <Alerta tom="erro">Link de recuperação incompleto ou inválido. Solicite um novo link para continuar.</Alerta>
          <Link to="/esqueci-senha" className="block">
            <Button type="button" className="w-full">
              Solicitar novo link
            </Button>
          </Link>
        </div>
      ) : concluido ? (
        <div className="space-y-4">
          <Alerta tom="ok">{concluido}</Alerta>
          <Link to="/login" className="block">
            <Button type="button" className="w-full">
              Entrar agora
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          {erro && <Alerta tom="erro">{erro}</Alerta>}
          <CampoSenha
            rotulo="Nova senha"
            autoComplete="new-password"
            required
            mostrarForca
            valor={novaSenha}
            onMudar={setNovaSenha}
          />
          <CampoSenha
            rotulo="Confirmar nova senha"
            autoComplete="new-password"
            required
            valor={confirmarSenha}
            onMudar={setConfirmarSenha}
            erro={!senhasConferem ? 'A confirmação da senha não confere.' : undefined}
          />
          <Button type="submit" className="w-full" carregando={enviando} disabled={!podeEnviar}>
            Redefinir senha
          </Button>
        </form>
      )}
    </AuthShell>
  );
}