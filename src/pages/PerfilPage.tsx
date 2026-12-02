import { useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, ImagePlus, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { CampoSenha } from '../components/PasswordField';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Field';
import { Alerta } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatarData } from '../lib/dates';
import { errosDeCampo, mensagemDeErro } from '../lib/errors';
import { PERFIL_ROTULO } from '../lib/format';
import { ImagemInvalidaError, prepararFoto } from '../lib/image';
import { avaliarSenha } from '../lib/password';
import { authService } from '../services/auth';
import { feriasService } from '../services/ferias';

export default function PerfilPage() {
  const { usuario, atualizarUsuario } = useAuth();
  const toast = useToast();
  const seletorDeFoto = useRef<HTMLInputElement>(null);

  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [erroNome, setErroNome] = useState<string | undefined>();
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | null>(null);

  if (!usuario) return null;

  const nomeValido = nome.trim().length >= 2;
  const novaValida = avaliarSenha(novaSenha).valida;
  const confere = confirmacao.length > 0 && confirmacao === novaSenha;

  async function salvarNome(e: FormEvent) {
    e.preventDefault();
    setSalvandoNome(true);
    setErroNome(undefined);
    try {
      atualizarUsuario(await authService.atualizarPerfil(nome.trim()));
      toast.sucesso('Nome atualizado.');
    } catch (err) {
      setErroNome(errosDeCampo(err).nome ?? mensagemDeErro(err));
    } finally {
      setSalvandoNome(false);
    }
  }

  async function escolherFoto(arquivo: File | undefined) {
    if (!arquivo) return;
    setEnviandoFoto(true);
    try {
      const foto = await prepararFoto(arquivo);
      atualizarUsuario(await authService.definirFoto(foto));
      toast.sucesso('Foto atualizada.');
    } catch (err) {
      toast.erro(err instanceof ImagemInvalidaError ? err.message : mensagemDeErro(err));
    } finally {
      setEnviandoFoto(false);
      if (seletorDeFoto.current) seletorDeFoto.current.value = '';
    }
  }

  async function removerFoto() {
    setEnviandoFoto(true);
    try {
      atualizarUsuario(await authService.removerFoto());
      toast.sucesso('Foto removida.');
    } catch (err) {
      toast.erro(mensagemDeErro(err));
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function trocarSenha(e: FormEvent) {
    e.preventDefault();
    setTrocandoSenha(true);
    setErroSenha(null);
    try {
      await authService.alterarSenha(senhaAtual, novaSenha);
      toast.sucesso('Senha alterada.');
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
    } catch (err) {
      setErroSenha(mensagemDeErro(err));
    } finally {
      setTrocandoSenha(false);
    }
  }

  async function baixarAgenda() {
    try {
      await feriasService.baixarIcsMinhas();
    } catch (err) {
      toast.erro(mensagemDeErro(err));
    }
  }

  return (
    <>
      <PageHeader titulo="Meu perfil" descricao="Seus dados, sua foto (opcional) e a segurança da sua conta." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-6 p-5">
          <div className="flex items-center gap-4">
            <Avatar nome={usuario.nome} foto={usuario.foto} tamanho="lg" />
            <div className="min-w-0 space-y-2">
              <p className="truncate font-semibold">{usuario.nome}</p>
              <p className="truncate text-sm text-muted">{usuario.email}</p>
              <div className="flex flex-wrap gap-2">
                <Badge tom="marca">{PERFIL_ROTULO[usuario.perfil]}</Badge>
                <Badge>{usuario.setorNome ?? 'Sem setor'}</Badge>
              </div>
              {usuario.dataAdmissao && <p className="text-xs text-muted">Admissão em {formatarData(usuario.dataAdmissao)}</p>}
            </div>
          </div>

          <div>
            <input
              ref={seletorDeFoto}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Escolher foto de perfil"
              onChange={(e) => void escolherFoto(e.target.files?.[0])}
            />
            <div className="flex flex-wrap gap-2">
              <Button variante="secundario" carregando={enviandoFoto} onClick={() => seletorDeFoto.current?.click()}>
                <ImagePlus className="size-4" aria-hidden /> {usuario.foto ? 'Trocar foto' : 'Adicionar foto'}
              </Button>
              {usuario.foto && (
                <Button variante="fantasma" disabled={enviandoFoto} onClick={removerFoto}>
                  <Trash2 className="size-4" aria-hidden /> Remover foto
                </Button>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">PNG, JPEG ou WebP. A imagem é recortada e reduzida automaticamente.</p>
          </div>

          <form onSubmit={salvarNome} className="space-y-3" noValidate>
            <Input
              rotulo="Nome de exibição"
              dica="é o nome mostrado no topo do sistema e para o seu gestor."
              value={nome}
              maxLength={150}
              onChange={(e) => setNome(e.target.value)}
              erro={erroNome ?? (!nomeValido && nome !== '' ? 'Informe ao menos 2 caracteres.' : undefined)}
            />
            <Button type="submit" carregando={salvandoNome} disabled={!nomeValido || nome.trim() === usuario.nome}>
              Salvar nome
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 font-semibold">Alterar senha</h2>
            <form onSubmit={trocarSenha} className="space-y-4" noValidate>
              {erroSenha && <Alerta tom="erro">{erroSenha}</Alerta>}
              <CampoSenha rotulo="Senha atual" autoComplete="current-password" valor={senhaAtual} onMudar={setSenhaAtual} />
              <CampoSenha rotulo="Nova senha" autoComplete="new-password" mostrarForca valor={novaSenha} onMudar={setNovaSenha} />
              <CampoSenha
                rotulo="Confirme a nova senha"
                autoComplete="new-password"
                valor={confirmacao}
                onMudar={setConfirmacao}
                erro={confirmacao.length > 0 && !confere ? 'As senhas não são iguais.' : undefined}
              />
              <Button type="submit" carregando={trocandoSenha} disabled={!senhaAtual || !novaValida || !confere}>
                Alterar senha
              </Button>
            </form>
          </Card>

          {usuario.setorId !== null && (
            <Card className="p-5">
              <h2 className="mb-1 font-semibold">Agenda</h2>
              <p className="mb-3 text-sm text-muted">Baixe suas férias aprovadas para importar no Google Agenda, Outlook ou Apple Calendar.</p>
              <Button variante="secundario" onClick={baixarAgenda}>
                <CalendarPlus className="size-4" aria-hidden /> Exportar agenda (.ics)
              </Button>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}