import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Alerta } from '../components/ui/feedback';
import { mensagemDeErro } from '../lib/errors';
import { authService } from '../services/auth';

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setErro(null);
    setEnviando(true);
    try {
      const resp = await authService.esqueciSenha(email.trim());
      setMensagemSucesso(resp.mensagem);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Recuperar senha"
      subtitulo="Informe o e-mail corporativo cadastrado para receber um link de redefinição válido por 30 minutos."
      rodape={
        <Link to="/login" className="font-medium text-brand hover:underline">
          Voltar para o login
        </Link>
      }
    >
      {mensagemSucesso ? (
        <div className="space-y-4">
          <Alerta tom="ok">{mensagemSucesso}</Alerta>
          <p className="text-xs text-muted">
            Verifique também a caixa de spam ou lixo eletrônico. Caso sua empresa não utilize envio automático de e-mails, solicite a redefinição diretamente ao RH.
          </p>
          <Link to="/login" className="block">
            <Button type="button" variante="secundario" className="w-full">
              Voltar para o login
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          {erro && <Alerta tom="erro">{erro}</Alerta>}
          <Input
            rotulo="E-mail cadastrado"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" className="w-full" carregando={enviando} disabled={!email.trim()}>
            Enviar instruções
          </Button>
        </form>
      )}
    </AuthShell>
  );
}