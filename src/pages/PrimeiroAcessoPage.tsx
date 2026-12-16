import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { CampoSenha } from '../components/PasswordField';
import { Button } from '../components/ui/Button';
import { Alerta } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mensagemDeErro } from '../lib/errors';
import { avaliarSenha } from '../lib/password';

export default function PrimeiroAcessoPage() {
  const { usuario, concluirPrimeiroAcesso, logout } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const avaliacao = avaliarSenha(novaSenha);
  const senhasConferem = confirmarSenha.length === 0 || novaSenha === confirmarSenha;
  const podeEnviar = avaliacao.valida && novaSenha === confirmarSenha;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!podeEnviar) return;
    setErro(null);
    setEnviando(true);
    try {
      await concluirPrimeiroAcesso(novaSenha, confirmarSenha);
      toast.sucesso('Senha definitiva cadastrada com sucesso.');
      navegar('/inicio', { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Definir nova senha"
      subtitulo={`Olá, ${usuario?.nome ?? 'colaborador(a)'}! Como este é seu primeiro acesso (ou sua senha foi redefinida pelo RH), cadastre uma senha pessoal para continuar.`}
      rodape={
        <button type="button" onClick={logout} className="font-medium text-muted hover:text-fg hover:underline">
          Sair e entrar com outra conta
        </button>
      }
    >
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
          Salvar senha e acessar
        </Button>
      </form>
    </AuthShell>
  );
}