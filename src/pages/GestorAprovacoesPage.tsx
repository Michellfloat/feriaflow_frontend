import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Select, Textarea } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData, formatarDataHora } from '../lib/dates';
import { codigoDeErro, mensagemDeErro } from '../lib/errors';
import { DICA_POR_CODIGO, plural } from '../lib/format';
import { feriasService } from '../services/ferias';
import type { Ferias } from '../types';

const MOTIVO_MAX = 500;
const JUSTIFICATIVA_QUORUM_MIN = 10;
const JUSTIFICATIVA_QUORUM_MAX = 500;

export default function GestorAprovacoesPage() {
  const { geridos } = useAuth();
  const toast = useToast();
  const [setorId, setSetorId] = useState<number | ''>('');
  const fila = useAsync(() => feriasService.pendentes(setorId === '' ? undefined : setorId), [setorId]);

  const [processando, setProcessando] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<number, string>>({});
  const [aRejeitar, setARejeitar] = useState<Ferias | null>(null);
  const [motivo, setMotivo] = useState('');
  const [excecaoQuorum, setExcecaoQuorum] = useState<{ ferias: Ferias; mensagem: string } | null>(null);
  const [justificativaQuorum, setJustificativaQuorum] = useState('');
  const [erroExcecaoQuorum, setErroExcecaoQuorum] = useState<string | null>(null);

  const nomeDoSetor = (id: number) => geridos.find((s) => s.id === id)?.nome;

  function abrirModalExcecao(ferias: Ferias, mensagem: string) {
    setExcecaoQuorum({ ferias, mensagem });
    setJustificativaQuorum('');
    setErroExcecaoQuorum(null);
  }

  async function executarAprovacao(f: Ferias, forcarQuorum: boolean) {
    const justLimpa = justificativaQuorum.trim();
    if (forcarQuorum && justLimpa.length < JUSTIFICATIVA_QUORUM_MIN) {
      setErroExcecaoQuorum(`Informe uma justificativa com pelo menos ${JUSTIFICATIVA_QUORUM_MIN} caracteres.`);
      return;
    }

    setProcessando(f.id);
    setErros(({ [f.id]: _, ...resto }) => resto);
    setErroExcecaoQuorum(null);
    try {
      if (forcarQuorum) {
        await feriasService.aprovar(f.id, true, justLimpa);
      } else {
        await feriasService.aprovar(f.id);
      }
      toast.sucesso(
        forcarQuorum
          ? `Férias de ${f.usuarioNome} aprovadas com exceção de quórum.`
          : `Férias de ${f.usuarioNome} aprovadas.`,
      );
      setExcecaoQuorum(null);
      setJustificativaQuorum('');
      fila.recarregar();
    } catch (e) {
      const codigo = codigoDeErro(e);
      if (codigo === 'QUORUM_MINIMO_VIOLADO' && !forcarQuorum) {
        abrirModalExcecao(f, mensagemDeErro(e));
        return;
      }
      if (forcarQuorum) {
        setErroExcecaoQuorum(mensagemDeErro(e));
        return;
      }
      const dica = codigo ? DICA_POR_CODIGO[codigo] : undefined;
      setErros((atual) => ({ ...atual, [f.id]: dica ? `${mensagemDeErro(e)} ${dica}` : mensagemDeErro(e) }));
    } finally {
      setProcessando(null);
    }
  }

  function clicarAprovar(f: Ferias) {
    if (f.alertaQuorum) {
      abrirModalExcecao(f, f.alertaQuorum);
      return;
    }
    void executarAprovacao(f, false);
  }

  async function rejeitar() {
    if (!aRejeitar) return;
    setProcessando(aRejeitar.id);
    try {
      await feriasService.rejeitar(aRejeitar.id, motivo.trim());
      toast.sucesso(`Pedido de ${aRejeitar.usuarioNome} rejeitado.`);
      setARejeitar(null);
      setMotivo('');
      fila.recarregar();
    } catch (e) {
      toast.erro(mensagemDeErro(e));
    } finally {
      setProcessando(null);
    }
  }

  const lista = fila.data ?? [];

  return (
    <>
      <PageHeader titulo="Fila de aprovações" descricao="Pedidos de férias aguardando a sua decisão, do mais antigo para o mais novo." />

      {geridos.length > 1 && (
        <div className="mb-4 max-w-64">
          <Select rotulo="Setor" value={setorId} onChange={(e) => setSetorId(e.target.value === '' ? '' : Number(e.target.value))}>
            <option value="">Todos os meus setores</option>
            {geridos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </Select>
        </div>
      )}

      {fila.carregando && !fila.data ? (
        <Carregando />
      ) : fila.erro ? (
        <Alerta tom="erro">{mensagemDeErro(fila.erro)}</Alerta>
      ) : lista.length === 0 ? (
        <Card>
          <EstadoVazio titulo="Tudo em dia" descricao="Não há pedidos pendentes para decidir agora." />
        </Card>
      ) : (
        <ul className="space-y-3">
          {lista.map((f) => (
            <li key={f.id}>
              <Card className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <Avatar nome={f.usuarioNome} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{f.usuarioNome}</p>
                      {f.cargoNome && <Badge>{f.cargoNome}</Badge>}
                    </div>
                    <p className="text-sm text-muted">
                      {formatarData(f.dataInicio)} a {formatarData(f.dataFim)} · {plural(f.dias, 'dia', 'dias')}
                      {nomeDoSetor(f.setorId) && geridos.length > 1 && <> · {nomeDoSetor(f.setorId)}</>}
                    </p>
                    <p className="text-xs text-muted">Solicitado em {formatarDataHora(f.criadoEm)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variante="secundario" onClick={() => { setARejeitar(f); setMotivo(''); }} disabled={processando === f.id}>
                      <X className="size-4" aria-hidden /> Rejeitar
                    </Button>
                    <Button onClick={() => clicarAprovar(f)} carregando={processando === f.id}>
                      <Check className="size-4" aria-hidden /> Aprovar
                    </Button>
                  </div>
                </div>
                {f.alertaQuorum && (
                  <Alerta tom="aviso" titulo="Impacto no quórum mínimo da classe">
                    {f.alertaQuorum}
                  </Alerta>
                )}
                {!f.alertaQuorum && f.alertaConcorrencia && (
                  <Alerta tom="aviso" titulo="Concorrência pendente na mesma classe">
                    {f.alertaConcorrencia}
                  </Alerta>
                )}
                {erros[f.id] && <Alerta tom="erro">{erros[f.id]}</Alerta>}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {/* Modal confirmar exceção de quórum */}
      <Modal
        aberto={excecaoQuorum !== null}
        titulo="Confirmar aprovação com exceção de quórum?"
        onFechar={() => setExcecaoQuorum(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setExcecaoQuorum(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => excecaoQuorum && void executarAprovacao(excecaoQuorum.ferias, true)}
              carregando={excecaoQuorum !== null && processando === excecaoQuorum.ferias.id}
              disabled={justificativaQuorum.trim().length < JUSTIFICATIVA_QUORUM_MIN}
            >
              Aprovar mesmo assim (exceção)
            </Button>
          </>
        }
      >
        {excecaoQuorum && (
          <div className="space-y-4">
            <Alerta tom="aviso">{excecaoQuorum.mensagem}</Alerta>
            {erroExcecaoQuorum && <Alerta tom="erro">{erroExcecaoQuorum}</Alerta>}
            <p className="text-sm text-muted">
              A aprovação de <strong className="text-fg">{excecaoQuorum.ferias.usuarioNome}</strong> ({formatarData(excecaoQuorum.ferias.dataInicio)} a {formatarData(excecaoQuorum.ferias.dataFim)}) ficará registrada como{' '}
              <strong className="text-fg">exceção de quórum</strong> na trilha de auditoria.
            </p>
            <Textarea
              rotulo="Justificativa da exceção de quórum"
              dica={`Obrigatória (mínimo ${JUSTIFICATIVA_QUORUM_MIN} caracteres). ${justificativaQuorum.length}/${JUSTIFICATIVA_QUORUM_MAX}.`}
              maxLength={JUSTIFICATIVA_QUORUM_MAX}
              value={justificativaQuorum}
              onChange={(e) => setJustificativaQuorum(e.target.value)}
              placeholder="Ex.: cobertura assegurada temporariamente por outra equipe"
            />
          </div>
        )}
      </Modal>

      {/* Modal rejeitar */}
      <Modal
        aberto={aRejeitar !== null}
        titulo="Rejeitar pedido"
        onFechar={() => setARejeitar(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setARejeitar(null)}>
              Voltar
            </Button>
            <Button variante="perigo" onClick={rejeitar} carregando={processando !== null && aRejeitar?.id === processando} disabled={motivo.trim().length === 0}>
              Rejeitar pedido
            </Button>
          </>
        }
      >
        {aRejeitar && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              {aRejeitar.usuarioNome} · {formatarData(aRejeitar.dataInicio)} a {formatarData(aRejeitar.dataFim)}
            </p>
            <Textarea
              rotulo="Justificativa"
              dica={`Obrigatória. ${motivo.length}/${MOTIVO_MAX} caracteres. O colaborador verá esse texto.`}
              maxLength={MOTIVO_MAX}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex.: período de fechamento do trimestre"
            />
          </div>
        )}
      </Modal>
    </>
  );
}