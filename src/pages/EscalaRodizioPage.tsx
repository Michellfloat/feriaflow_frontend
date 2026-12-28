import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Layers,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { formatarData } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { plural } from '../lib/format';
import { rodizioService } from '../services/rodizio';
import type { FeriasRodizioItem, StatusSubstituicao, SubstituicaoRodizio } from '../types';

const STATUS_SUB_ROTULO: Record<StatusSubstituicao, string> = {
  ATIVA: 'Ativa',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

export default function EscalaRodizioPage() {
  const toast = useToast();
  const setoresDisp = useAsync(() => rodizioService.listarSetoresDisponiveis(), []);
  const [setorIdSelecionado, setSetorIdSelecionado] = useState<number | null>(null);

  const listaSetores = setoresDisp.data ?? [];
  const setorAtivoId =
    setorIdSelecionado !== null && listaSetores.some((s) => s.id === setorIdSelecionado)
      ? setorIdSelecionado
      : (listaSetores[0]?.id ?? null);

  const painel = useAsync(
    () => (setorAtivoId !== null ? rodizioService.painelDoSetor(setorAtivoId) : Promise.resolve(null)),
    [setorAtivoId],
  );

  // Modal: configurar quórum mínimo
  const [configurandoQuorum, setConfigurandoQuorum] = useState(false);
  const [valoresQuorum, setValoresQuorum] = useState<Record<number, string>>({});
  const [salvandoQuorum, setSalvandoQuorum] = useState(false);
  const [erroQuorum, setErroQuorum] = useState<string | null>(null);

  // Modal: designar substituto
  const [feriasDesignando, setFeriasDesignando] = useState<FeriasRodizioItem | null>(null);
  const [substitutoId, setSubstitutoId] = useState('');
  const [observacao, setObservacao] = useState('');
  const [salvandoDesignacao, setSalvandoDesignacao] = useState(false);
  const [erroDesignacao, setErroDesignacao] = useState<string | null>(null);

  // Modal: cancelar substituição
  const [subCancelando, setSubCancelando] = useState<SubstituicaoRodizio | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
  const [salvandoCancelamento, setSalvandoCancelamento] = useState(false);
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null);

  function abrirConfigQuorum() {
    if (!painel.data) return;
    const mapa: Record<number, string> = {};
    for (const q of painel.data.quoruns ?? []) {
      mapa[q.cargoId] = String(q.quorumMinimo);
    }
    setValoresQuorum(mapa);
    setErroQuorum(null);
    setConfigurandoQuorum(true);
  }

  async function salvarConfigQuorum(e: FormEvent) {
    e.preventDefault();
    if (!painel.data || setorAtivoId === null) return;
    setSalvandoQuorum(true);
    setErroQuorum(null);
    try {
      const itens = (painel.data.quoruns ?? []).map((q) => {
        const parsed = Number(valoresQuorum[q.cargoId] ?? 0);
        return {
          cargoId: q.cargoId,
          quorumMinimo: Number.isFinite(parsed) && parsed >= 0 ? Math.min(1000, Math.floor(parsed)) : 0,
        };
      });
      await rodizioService.atualizarQuorum(setorAtivoId, itens);
      toast.sucesso('Quórum mínimo por classe atualizado.');
      setConfigurandoQuorum(false);
      painel.recarregar();
    } catch (err) {
      setErroQuorum(mensagemDeErro(err));
    } finally {
      setSalvandoQuorum(false);
    }
  }

  function abrirDesignacao(item: FeriasRodizioItem) {
    const primeiroDisponivel = item.candidatos.find((c) => c.disponivelNoPeriodo);
    setFeriasDesignando(item);
    setSubstitutoId(primeiroDisponivel ? String(primeiroDisponivel.usuarioId) : '');
    setObservacao('');
    setErroDesignacao(null);
  }

  async function confirmarDesignacao(e: FormEvent) {
    e.preventDefault();
    if (!feriasDesignando || setorAtivoId === null || !substitutoId) return;
    setSalvandoDesignacao(true);
    setErroDesignacao(null);
    try {
      await rodizioService.designar(setorAtivoId, {
        feriasId: feriasDesignando.feriasId,
        substitutoId: Number(substitutoId),
        ...(observacao.trim() && { observacao: observacao.trim() }),
      });
      toast.sucesso('Substituto designado na Escala Rodízio.');
      setFeriasDesignando(null);
      painel.recarregar();
    } catch (err) {
      setErroDesignacao(mensagemDeErro(err));
    } finally {
      setSalvandoDesignacao(false);
    }
  }

  function abrirCancelamento(sub: SubstituicaoRodizio) {
    setSubCancelando(sub);
    setMotivoCancelamento('');
    setErroCancelamento(null);
  }

  async function confirmarCancelamento(e: FormEvent) {
    e.preventDefault();
    if (!subCancelando || motivoCancelamento.trim().length < 3) return;
    setSalvandoCancelamento(true);
    setErroCancelamento(null);
    try {
      await rodizioService.cancelar(subCancelando.id, motivoCancelamento.trim());
      toast.sucesso('Substituição cancelada.');
      setSubCancelando(null);
      painel.recarregar();
    } catch (err) {
      setErroCancelamento(mensagemDeErro(err));
    } finally {
      setSalvandoCancelamento(false);
    }
  }

  const dados = painel.data;
  const quoruns = dados?.quoruns ?? [];
  const quorunsAcimaEfetivo = quoruns.filter((q) => {
    const parsed = Number(valoresQuorum[q.cargoId] ?? 0);
    return Number.isFinite(parsed) && Math.floor(parsed) > q.totalAtivos;
  });

  return (
    <>
      <PageHeader
        titulo="Escala Rodízio"
        descricao="Substituição temporária por hierarquia de classes e controle de quórum mínimo ativo por cargo no setor."
      />

      {setoresDisp.erro ? (
        <Alerta tom="erro">{mensagemDeErro(setoresDisp.erro)}</Alerta>
      ) : setoresDisp.carregando ? (
        <Carregando />
      ) : listaSetores.length === 0 ? (
        <Card>
          <EstadoVazio
            titulo="Nenhum setor disponível"
            descricao="Você precisa estar vinculado a um setor ou possuir permissão de gestão para visualizar a Escala Rodízio."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Seletor de Setor + Hierarquia de Classes */}
          <Card className="p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="w-full max-w-sm">
                <Select
                  rotulo="Setor"
                  value={setorAtivoId !== null ? String(setorAtivoId) : ''}
                  onChange={(e) => setSetorIdSelecionado(Number(e.target.value))}
                >
                  {listaSetores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </Select>
              </div>

              {dados && (
                <div className="flex flex-wrap items-center gap-2">
                  {dados.podeGerenciar ? (
                    <Badge tom="ok">Gestão habilitada</Badge>
                  ) : (
                    <Badge>Somente visualização</Badge>
                  )}
                  {dados.cargos.map((c) => (
                    <Badge key={c.id}>
                      Nível {c.nivelHierarquico}: {c.nome}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <p className="mt-3 text-xs text-muted">
              <Layers className="mr-1.5 inline size-3.5 align-text-bottom" aria-hidden />
              Regras: cargos de nível maior (ex.: Classe II/III) substituem titulares de nível menor (ex.: Classe I); máximo de 1 substituto ativo por férias; quem assume por um titular aguarda todos os demais elegíveis do setor assumirem pelo mesmo titular antes de repetir.
            </p>
          </Card>

          {painel.erro ? (
            <Alerta tom="erro">{mensagemDeErro(painel.erro)}</Alerta>
          ) : painel.carregando || !dados ? (
            <Carregando />
          ) : (
            <>
              {/* Seção 0: Quórum Mínimo por Classe Hierárquica */}
              {quoruns.length > 0 && (
                <section aria-labelledby="titulo-quorum-rodizio" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 id="titulo-quorum-rodizio" className="text-base font-semibold">
                        Quórum mínimo por classe no setor
                      </h2>
                      <p className="text-xs text-muted">
                        Quantidade mínima de colaboradores ativos (não ausentes por férias) exigida simultaneamente em cada classe.
                      </p>
                    </div>
                    {dados.podeGerenciar && (
                      <Button variante="secundario" tamanho="sm" onClick={abrirConfigQuorum}>
                        <SlidersHorizontal className="size-4" aria-hidden /> Configurar quórum
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {quoruns.map((q) => (
                      <Card key={q.cargoId} className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold">{q.cargoNome}</p>
                            <p className="text-xs text-muted">Nível {q.nivelHierarquico}</p>
                          </div>
                          {q.quorumMinimo === 0 ? (
                            <Badge>Sem mínimo</Badge>
                          ) : q.abaixoDoQuorumHoje ? (
                            <Badge tom="aviso">
                              <AlertTriangle className="mr-1 inline size-3" aria-hidden />
                              Abaixo hoje
                            </Badge>
                          ) : (
                            <Badge tom="ok">
                              <ShieldCheck className="mr-1 inline size-3" aria-hidden />
                              Coberto
                            </Badge>
                          )}
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-surface p-2.5 text-center text-xs">
                          <div>
                            <p className="text-muted">Mínimo</p>
                            <p className="mt-0.5 text-sm font-semibold tabular-nums">{q.quorumMinimo}</p>
                          </div>
                          <div>
                            <p className="text-muted">Ativos hoje</p>
                            <p className="mt-0.5 text-sm font-semibold tabular-nums">
                              {q.ativosHoje}/{q.totalAtivos}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted">Em férias</p>
                            <p className="mt-0.5 text-sm font-semibold tabular-nums">{q.emFeriasHoje}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {/* Seção 1: Férias aprovadas elegíveis a substituição */}
              <section aria-labelledby="titulo-ferias-rodizio" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 id="titulo-ferias-rodizio" className="text-base font-semibold">
                    Períodos de férias elegíveis ({dados.feriasElegiveis.length})
                  </h2>
                </div>

                {dados.feriasElegiveis.length === 0 ? (
                  <Card>
                    <EstadoVazio
                      titulo="Nenhuma férias elegível neste setor"
                      descricao="Não há períodos de férias aprovados de titulares com cargos subordinados no momento."
                    />
                  </Card>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {dados.feriasElegiveis.map((item) => {
                      const sub = item.substituicaoAtiva;
                      const disponiveis = item.candidatos.filter((c) => c.disponivelNoPeriodo);
                      return (
                        <Card key={item.feriasId} className="flex flex-col justify-between p-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <Avatar nome={item.titularNome} tamanho="sm" />
                                <div>
                                  <p className="font-semibold">{item.titularNome}</p>
                                  <p className="text-xs text-muted">
                                    {item.cargoTitularNome} (Nível {item.cargoTitularNivel})
                                  </p>
                                </div>
                              </div>
                              <Badge>Ciclo {item.cicloAtualTitular}</Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                              <CalendarCheck2 className="size-4 text-brand" aria-hidden />
                              <span className="font-medium text-fg">
                                {formatarData(item.dataInicio)} a {formatarData(item.dataFim)}
                              </span>
                              <span>({plural(item.dias, 'dia', 'dias')})</span>
                            </div>

                            {sub ? (
                              <div className="rounded-lg border border-border bg-surface p-3 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex items-center gap-1.5 font-medium text-fg">
                                    <UserCheck className="size-4 text-brand" aria-hidden />
                                    {sub.substitutoNome}
                                  </span>
                                  <Badge tom="ok">Substituto ativo</Badge>
                                </div>
                                <p className="mt-0.5 text-xs text-muted">
                                  {sub.cargoSubstitutoNome} (Nível {sub.cargoSubstitutoNivel}) · assumindo cargo de{' '}
                                  {sub.cargoTitularNome}
                                </p>
                                {sub.observacao && <p className="mt-1.5 text-xs text-muted">Obs.: {sub.observacao}</p>}
                              </div>
                            ) : (
                              <div className="rounded-lg border border-dashed border-border p-3 text-xs text-muted">
                                <div className="flex items-center justify-between gap-2">
                                  <span>Aguardando definição de substituto</span>
                                  <Badge tom="aviso">Sem substituto</Badge>
                                </div>
                                <p className="mt-1">
                                  {plural(disponiveis.length, 'candidato apto', 'candidatos aptos')} neste ciclo e período.
                                </p>
                              </div>
                            )}
                          </div>

                          {dados.podeGerenciar && (
                            <div className="mt-4 flex justify-end border-t border-border pt-3">
                              {sub ? (
                                <Button variante="secundario" tamanho="sm" onClick={() => abrirCancelamento(sub)}>
                                  <XCircle className="size-4" aria-hidden /> Cancelar substituição
                                </Button>
                              ) : (
                                <Button tamanho="sm" onClick={() => abrirDesignacao(item)}>
                                  <UserPlus className="size-4" aria-hidden /> Designar substituto
                                </Button>
                              )}
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Seção 2: Controle de Ciclos por Titular */}
              <section aria-labelledby="titulo-ciclos-rodizio" className="space-y-3">
                <h2 id="titulo-ciclos-rodizio" className="text-base font-semibold">
                  Fila do rodízio por titular ({dados.ciclosPorTitular.length})
                </h2>

                {dados.ciclosPorTitular.length === 0 ? (
                  <Card>
                    <EstadoVazio
                      titulo="Sem hierarquia configurada no setor"
                      descricao="Vincule cargos/classes aos colaboradores deste setor em Colaboradores para habilitar a fila de rodízio."
                    />
                  </Card>
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {dados.ciclosPorTitular.map((ciclo) => (
                      <Card key={ciclo.titularId} className="p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                          <div>
                            <p className="font-semibold">{ciclo.titularNome}</p>
                            <p className="text-xs text-muted">
                              {ciclo.cargoNome} (Nível {ciclo.cargoNivel})
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge>
                              <RefreshCw className="mr-1 inline size-3" aria-hidden />
                              Ciclo {ciclo.cicloAtual}
                            </Badge>
                            <span className="text-xs text-muted">
                              {ciclo.assumiramNoCiclo}/{ciclo.totalElegiveis}
                            </span>
                          </div>
                        </div>

                        <ul className="mt-3 divide-y divide-border text-sm">
                          {ciclo.elegiveis.map((el) => (
                            <li key={el.usuarioId} className="flex items-center justify-between gap-2 py-2">
                              <div className="min-w-0">
                                <p className="truncate font-medium">{el.nome}</p>
                                <p className="truncate text-xs text-muted">
                                  {el.cargoNome} (Nível {el.cargoNivel})
                                </p>
                              </div>
                              {el.jaAssumiuNoCiclo ? (
                                <Badge tom="ok">
                                  <CheckCircle2 className="mr-1 inline size-3" aria-hidden />
                                  Assumiu no ciclo
                                </Badge>
                              ) : (
                                <Badge tom="aviso">
                                  <Clock className="mr-1 inline size-3" aria-hidden />
                                  Apto na fila
                                </Badge>
                              )}
                            </li>
                          ))}
                        </ul>
                      </Card>
                    ))}
                  </div>
                )}
              </section>

              {/* Seção 3: Histórico de Substituições do Setor */}
              <section aria-labelledby="titulo-historico-rodizio" className="space-y-3">
                <h2 id="titulo-historico-rodizio" className="text-base font-semibold">
                  Histórico de substituições ({dados.historico.length})
                </h2>

                {dados.historico.length === 0 ? (
                  <Card>
                    <EstadoVazio
                      titulo="Nenhuma substituição registrada"
                      descricao="As designações realizadas na Escala Rodízio deste setor ficarão registradas aqui."
                    />
                  </Card>
                ) : (
                  <Card className="overflow-x-auto">
                    <table className="w-full min-w-[54rem] text-left text-sm">
                      <thead className="border-b border-border bg-surface text-muted">
                        <tr>
                          <th className="px-4 py-3 font-medium">Titular substituído</th>
                          <th className="px-4 py-3 font-medium">Substituto designado</th>
                          <th className="px-4 py-3 font-medium">Período</th>
                          <th className="px-4 py-3 font-medium">Ciclo</th>
                          <th className="px-4 py-3 font-medium">Situação</th>
                          <th className="px-4 py-3 font-medium">Detalhes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {dados.historico.map((h) => (
                          <tr key={h.id}>
                            <td className="px-4 py-3">
                              <p className="font-medium">{h.titularNome}</p>
                              <p className="text-xs text-muted">{h.cargoTitularNome}</p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium">{h.substitutoNome}</p>
                              <p className="text-xs text-muted">{h.cargoSubstitutoNome}</p>
                            </td>
                            <td className="px-4 py-3 tabular-nums">
                              {formatarData(h.dataInicio)} a {formatarData(h.dataFim)}
                            </td>
                            <td className="px-4 py-3">Ciclo {h.ciclo}</td>
                            <td className="px-4 py-3">
                              {h.status === 'ATIVA' ? (
                                <Badge tom="ok">{STATUS_SUB_ROTULO[h.status]}</Badge>
                              ) : h.status === 'CANCELADA' ? (
                                <Badge tom="aviso">{STATUS_SUB_ROTULO[h.status]}</Badge>
                              ) : (
                                <Badge>{STATUS_SUB_ROTULO[h.status]}</Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-muted">
                              {h.status === 'CANCELADA' && h.motivoCancelamento
                                ? `Motivo: ${h.motivoCancelamento}`
                                : (h.observacao ?? '—')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Card>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* Modal Configurar Quórum Mínimo */}
      <Modal
        aberto={configurandoQuorum}
        titulo={`Quórum mínimo — ${dados?.setorNome ?? ''}`}
        onFechar={() => setConfigurandoQuorum(false)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setConfigurandoQuorum(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-quorum-setor" carregando={salvandoQuorum}>
              Salvar quórum
            </Button>
          </>
        }
      >
        <form id="form-quorum-setor" onSubmit={salvarConfigQuorum} className="space-y-4">
          {erroQuorum && <Alerta tom="erro">{erroQuorum}</Alerta>}
          <p className="text-xs text-muted">
            Defina quantos colaboradores ativos de cada classe devem permanecer trabalhando no setor (0 = sem restrição).
          </p>
          {quorunsAcimaEfetivo.length > 0 && (
            <Alerta tom="aviso" titulo="Quórum maior que o efetivo atual">
              {quorunsAcimaEfetivo.map((q) => q.cargoNome).join(', ')} está com mínimo acima do total de colaboradores ativos no setor. Todo pedido dessa classe exigirá aprovação com exceção enquanto o efetivo não aumentar.
            </Alerta>
          )}
          <div className="space-y-3">
            {quoruns.map((q) => (
              <div key={q.cargoId} className="rounded-lg border border-border bg-surface p-3">
                <Input
                  rotulo={`${q.cargoNome} (ativos no setor: ${q.totalAtivos})`}
                  type="number"
                  min={0}
                  max={1000}
                  inputMode="numeric"
                  value={valoresQuorum[q.cargoId] ?? '0'}
                  onChange={(e) => setValoresQuorum((prev) => ({ ...prev, [q.cargoId]: e.target.value }))}
                />
              </div>
            ))}
          </div>
        </form>
      </Modal>

      {/* Modal Designar Substituto */}
      <Modal
        aberto={feriasDesignando !== null}
        titulo="Designar substituto na Escala Rodízio"
        onFechar={() => setFeriasDesignando(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setFeriasDesignando(null)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="form-designar-rodizio"
              carregando={salvandoDesignacao}
              disabled={!substitutoId}
            >
              Confirmar designação
            </Button>
          </>
        }
      >
        {feriasDesignando && (
          <form id="form-designar-rodizio" onSubmit={confirmarDesignacao} className="space-y-4">
            {erroDesignacao && <Alerta tom="erro">{erroDesignacao}</Alerta>}

            <div className="rounded-lg bg-surface p-3 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <ArrowRightLeft className="size-4 text-brand" aria-hidden />
                Substituição de {feriasDesignando.titularNome} ({feriasDesignando.cargoTitularNome})
              </p>
              <p className="mt-1 text-xs text-muted">
                Período: {formatarData(feriasDesignando.dataInicio)} a {formatarData(feriasDesignando.dataFim)} · Ciclo{' '}
                {feriasDesignando.cicloAtualTitular}
              </p>
            </div>

            <Select
              rotulo="Servidor substituto (classes inferiores do setor)"
              value={substitutoId}
              onChange={(e) => setSubstitutoId(e.target.value)}
              dica="Servidores que já assumiram por este titular no ciclo atual ou que possuem férias/substituição nas mesmas datas aparecem bloqueados."
            >
              <option value="">Selecione um servidor elegível...</option>
              {feriasDesignando.candidatos.map((c) => (
                <option key={c.usuarioId} value={c.usuarioId} disabled={!c.disponivelNoPeriodo}>
                  {c.nome} — {c.cargoNome} (Nível {c.cargoNivel})
                  {!c.disponivelNoPeriodo && c.motivoIndisponibilidade ? ` [${c.motivoIndisponibilidade}]` : ''}
                </option>
              ))}
            </Select>

            {feriasDesignando.candidatos.every((c) => !c.disponivelNoPeriodo) && (
              <Alerta tom="aviso">
                Nenhum servidor subordinado está disponível neste período. Verifique se há candidatos com férias sobrepostas que precisam ser refeitas.
              </Alerta>
            )}

            <Input
              rotulo="Observação (opcional)"
              maxLength={300}
              placeholder="Ex.: Substituição remunerada durante férias do titular"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </form>
        )}
      </Modal>

      {/* Modal Cancelar Substituição */}
      <Modal
        aberto={subCancelando !== null}
        titulo="Cancelar substituição"
        onFechar={() => setSubCancelando(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setSubCancelando(null)}>
              Voltar
            </Button>
            <Button
              type="submit"
              form="form-cancelar-rodizio"
              carregando={salvandoCancelamento}
              disabled={motivoCancelamento.trim().length < 3}
            >
              Confirmar cancelamento
            </Button>
          </>
        }
      >
        {subCancelando && (
          <form id="form-cancelar-rodizio" onSubmit={confirmarCancelamento} className="space-y-4">
            {erroCancelamento && <Alerta tom="erro">{erroCancelamento}</Alerta>}
            <p className="text-sm text-muted">
              Você está cancelando a substituição de <strong className="text-fg">{subCancelando.titularNome}</strong>{' '}
              por <strong className="text-fg">{subCancelando.substitutoNome}</strong> (
              {formatarData(subCancelando.dataInicio)} a {formatarData(subCancelando.dataFim)}).
            </p>
            <Input
              rotulo="Motivo do cancelamento"
              maxLength={300}
              placeholder="Informe o motivo do cancelamento"
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
            />
          </form>
        )}
      </Modal>
    </>
  );
}