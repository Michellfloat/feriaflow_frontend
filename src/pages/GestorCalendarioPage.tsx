import { useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Timeline } from '../components/Timeline';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Field';
import { Alerta, Carregando } from '../components/ui/feedback';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { useSetorSelecionado } from '../hooks/useSetorSelecionado';
import { deslocarMes, primeiroDoMes, tituloDoMes, ultimoDoMes } from '../lib/dates';
import { mensagemDeErro } from '../lib/errors';
import { plural } from '../lib/format';
import { feriasService } from '../services/ferias';
import { setoresService } from '../services/setores';

import { QuorumCalendarioPainel } from '../components/QuorumCalendarioPainel';
export default function GestorCalendarioPage() {
  const toast = useToast();
  const { setor, setores, selecionar } = useSetorSelecionado();
  const hoje = new Date();
  const [mes, setMes] = useState({ ano: hoje.getFullYear(), mes0: hoje.getMonth() });

  const inicio = primeiroDoMes(mes.ano, mes.mes0);
  const fim = ultimoDoMes(mes.ano, mes.mes0);

  const calendario = useAsync(
    () => (setor ? feriasService.calendario(setor.id, inicio, fim) : Promise.resolve(null)),
    [setor?.id, inicio, fim],
  );
  const membros = useAsync(() => (setor ? setoresService.membros(setor.id) : Promise.resolve([])), [setor?.id]);

  async function exportar() {
    if (!setor) return;
    try {
      await feriasService.baixarIcsDoSetor(setor.id, inicio, fim);
    } catch (e) {
      toast.erro(mensagemDeErro(e));
    }
  }

  if (!setor) {
    return <Alerta tom="aviso">Você não gere nenhum setor no momento.</Alerta>;
  }

  const dados = calendario.data;
  const pendentes = dados?.ferias.filter((f) => f.status === 'PENDENTE').length ?? 0;
  const picos = dados ? Math.max(0, ...dados.ocupacao.map((o) => o.aprovadas)) : 0;

  return (
    <>
      <PageHeader
        titulo="Calendário da equipe"
        descricao="Veja quem está fora em cada dia e onde o limite do setor é atingido."
        acoes={
          <Button variante="secundario" onClick={exportar}>
            <CalendarPlus className="size-4" aria-hidden /> Exportar agenda (.ics)
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-end gap-4">
        {setores.length > 1 && (
          <div className="w-56">
            <Select rotulo="Setor" value={setor.id} onChange={(e) => selecionar(Number(e.target.value))}>
              {setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="flex items-center gap-1">
          <Button variante="secundario" onClick={() => setMes((m) => { const n = deslocarMes(m.ano, m.mes0, -1); return { ano: n.ano, mes0: n.mes0 }; })} aria-label="Mês anterior">
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <h2 className="min-w-44 text-center font-semibold capitalize" aria-live="polite">
            {tituloDoMes(mes.ano, mes.mes0)}
          </h2>
          <Button variante="secundario" onClick={() => setMes((m) => { const n = deslocarMes(m.ano, m.mes0, 1); return { ano: n.ano, mes0: n.mes0 }; })} aria-label="Próximo mês">
            <ChevronRight className="size-4" aria-hidden />
          </Button>
          <Button variante="fantasma" onClick={() => setMes({ ano: hoje.getFullYear(), mes0: hoje.getMonth() })}>
            Hoje
          </Button>
        </div>
      </div>

      {calendario.erro ? (
        <Alerta tom="erro">{mensagemDeErro(calendario.erro)}</Alerta>
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Limite de <strong className="text-fg">{plural(dados.limiteSimultaneo, 'pessoa', 'pessoas')}</strong> fora ao mesmo tempo · maior ocupação aprovada no mês:{' '}
            <strong className="text-fg">{picos}</strong> · {plural(pendentes, 'pedido pendente', 'pedidos pendentes')}
          </p>
          <Timeline
            inicio={inicio}
            fim={fim}
            ferias={dados.ferias}
            ocupacao={dados.ocupacao}
            feriados={dados.feriados}
            limite={dados.limiteSimultaneo}
            membros={membros.data ?? []}
          />
        </div>
      )}
    
      {setor && (
        <div className="mt-6">
          <QuorumCalendarioPainel setorId={setor.id} inicio={inicio} fim={fim} />
        </div>
      )}
    </>
  );
}