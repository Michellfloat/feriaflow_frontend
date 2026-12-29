import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { SeletorDeIntervalo, type Intervalo } from '../components/DateRangePicker';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Alerta, Carregando } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatarData } from '../lib/dates';
import { codigoDeErro, mensagemDeErro } from '../lib/errors';
import { DICA_POR_CODIGO, plural } from '../lib/format';
import { feriadosService } from '../services/feriados';
import { feriasService } from '../services/ferias';
import type { Disponibilidade, SaldoFerias } from '../types';

interface Falha {
  titulo: string;
  mensagem: string;
}

function descreverFalha(codigo: string | null | undefined, mensagem: string): Falha {
  const dica = codigo ? DICA_POR_CODIGO[codigo] : undefined;
  return {
    titulo: codigo === 'LIMITE_SETOR_ATINGIDO' ? 'O limite do setor já foi atingido nesse período' : 'Não é possível pedir esse período',
    mensagem: dica ? `${dica} (${mensagem})` : mensagem,
  };
}

export default function SolicitarFeriasPage() {
  const { usuario } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();

  const [intervalo, setIntervalo] = useState<Intervalo>({ inicio: null, fim: null });
  const [feriados, setFeriados] = useState<Record<string, string>>({});
  const anosCarregados = useRef(new Set<number>());

  const [verificando, setVerificando] = useState(false);
  const [resultado, setResultado] = useState<Disponibilidade | null>(null);
  const [saldo, setSaldo] = useState<SaldoFerias | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [falhaEnvio, setFalhaEnvio] = useState<Falha | null>(null);

  const carregarAno = useCallback(async (ano: number) => {
    if (anosCarregados.current.has(ano)) return;
    anosCarregados.current.add(ano);
    try {
      const lista = await feriadosService.listar(ano);
      setFeriados((atual) => ({ ...atual, ...Object.fromEntries(lista.map((f) => [f.data, f.nome])) }));
    } catch {
      anosCarregados.current.delete(ano);
    }
  }, []);

  useEffect(() => {
    const ano = new Date().getFullYear();
    void carregarAno(ano);
    void carregarAno(ano + 1);
  }, [carregarAno]);

  const { inicio, fim } = intervalo;
  useEffect(() => {
    setResultado(null);
    setFalhaEnvio(null);
    if (!inicio || !fim) {
      setVerificando(false);
      return;
    }
    let ativo = true;
    setVerificando(true);
    const espera = window.setTimeout(() => {
      Promise.all([feriasService.verificar(inicio, fim), feriasService.saldo(inicio).catch(() => null)])
        .then(([disp, sld]) => {
          if (!ativo) return;
          setResultado(disp);
          setSaldo(sld);
        })
        .catch((e: unknown) =>
          ativo &&
          setResultado({
            dataInicio: inicio,
            dataFim: fim,
            dias: 0,
            disponivel: false,
            codigo: null,
            mensagem: mensagemDeErro(e),
            alertaQuorum: null,
            alertaConcorrencia: null,
          }),
        )
        .finally(() => ativo && setVerificando(false));
    }, 350);
    return () => {
      ativo = false;
      window.clearTimeout(espera);
    };
  }, [inicio, fim]);

  useEffect(() => {
    let ativo = true;
    feriasService
      .saldo()
      .then((s) => ativo && setSaldo((atual) => atual ?? s))
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, []);

  async function enviar() {
    if (!inicio || !fim) return;
    setEnviando(true);
    setFalhaEnvio(null);
    try {
      await feriasService.solicitar(inicio, fim);
      toast.sucesso('Solicitação enviada! Seu gestor foi avisado.');
      navegar('/minhas-ferias');
    } catch (e) {
      setFalhaEnvio(descreverFalha(codigoDeErro(e), mensagemDeErro(e)));
    } finally {
      setEnviando(false);
    }
  }

  if (usuario && usuario.setorId === null) {
    return (
      <>
        <PageHeader titulo="Solicitar férias" />
        <Alerta tom="aviso" titulo="Você ainda não está vinculado a um setor">
          Peça ao RH para vincular o seu usuário a um setor. Depois disso você poderá solicitar férias.
        </Alerta>
      </>
    );
  }

  const completo = inicio !== null && fim !== null;
  const bloqueado = resultado !== null && !resultado.disponivel;

  return (
    <>
      <PageHeader titulo="Solicitar férias" descricao="Escolha o primeiro e o último dia. Conferimos as regras antes de você enviar." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <Card className="p-5">
            <SeletorDeIntervalo valor={intervalo} onMudar={setIntervalo} feriados={feriados} onMesVisivel={(ano) => { void carregarAno(ano); void carregarAno(ano + 1); }} />
          </Card>

          {completo && verificando && <Carregando texto="Verificando as regras…" />}

          {completo && !verificando && resultado?.disponivel && (
            <>
              <Alerta tom="ok" titulo="Período disponível">
                {plural(resultado.dias, 'dia', 'dias')} de {formatarData(inicio)} a {formatarData(fim)}. Pode enviar a solicitação.
              </Alerta>
              {resultado.alertaQuorum && (
                <Alerta tom="aviso" titulo="Atenção ao quórum mínimo da sua classe">
                  {resultado.alertaQuorum} Você pode enviar o pedido, mas a aprovação dependerá de exceção do gestor.
                </Alerta>
              )}
              {!resultado.alertaQuorum && resultado.alertaConcorrencia && (
                <Alerta tom="aviso" titulo="Concorrência pendente na sua classe">
                  {resultado.alertaConcorrencia}
                </Alerta>
              )}
            </>
          )}

          {completo && !verificando && bloqueado && resultado && (
            <Alerta tom="erro" titulo={descreverFalha(resultado.codigo, resultado.mensagem ?? '').titulo}>
              {descreverFalha(resultado.codigo, resultado.mensagem ?? 'Período indisponível.').mensagem}
            </Alerta>
          )}

          {falhaEnvio && (
            <Alerta tom="erro" titulo={falhaEnvio.titulo}>
              {falhaEnvio.mensagem}
            </Alerta>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={enviar} carregando={enviando} disabled={!completo || verificando || bloqueado}>
              Enviar solicitação
            </Button>
            <Link to="/minhas-ferias" className="text-sm font-medium text-muted hover:text-fg">
              Voltar para meus pedidos
            </Link>
          </div>
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Seu saldo por período aquisitivo</h2>
            {!saldo ? (
              <Carregando />
            ) : !saldo.cltHabilitada ? (
              <p className="text-sm text-muted">O saldo por período aquisitivo não está sendo controlado.</p>
            ) : !saldo.dataAdmissao ? (
              <p className="text-sm text-muted">Sua data de admissão não está cadastrada. Peça ao RH para cadastrar.</p>
            ) : saldo.periodos.length === 0 ? (
              <p className="text-sm text-muted">
                Você poderá iniciar férias a partir de <strong className="text-fg">{formatarData(saldo.primeiraDataPermitida)}</strong>.
              </p>
            ) : (
              <ul className="space-y-3 text-sm">
                {saldo.periodos.map((p) => (
                  <li key={p.inicio} className="rounded-lg bg-surface p-3">
                    <p className="font-medium">
                      {formatarData(p.inicio)} a {formatarData(p.fim)}
                    </p>
                    <p className="mt-0.5 text-muted">
                      <strong className="text-fg">{plural(p.saldo, 'dia', 'dias')}</strong> disponíveis · {plural(p.fracoes, 'fração', 'frações')} usada(s)
                    </p>
                    {p.vencido && <p className="mt-1 text-warn">Prazo para tirar esse período já venceu.</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5 text-sm text-muted">
            <h2 className="mb-2 font-semibold text-fg">Regras da CLT</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>30 dias a cada 12 meses de trabalho.</li>
              <li>Pode dividir em até 3 períodos: um com 14 dias ou mais e nenhum com menos de 5.</li>
              <li>Não pode começar nos 2 dias antes de feriado ou fim de semana.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}