import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, UserCog } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Input, Select } from '../components/ui/Field';
import { Alerta, Carregando, EstadoVazio } from '../components/ui/feedback';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { errosDeCampo, mensagemDeErro } from '../lib/errors';
import { plural } from '../lib/format';
import { setoresService } from '../services/setores';
import { usuariosService } from '../services/usuarios';
import type { Setor } from '../types';

export default function AdminSetoresPage() {
  const toast = useToast();
  const { recarregarGeridos } = useAuth();
  const setores = useAsync(() => setoresService.listar(), []);

  // criar / editar
  const [editando, setEditando] = useState<Setor | 'novo' | null>(null);
  const [nome, setNome] = useState('');
  const [limite, setLimite] = useState('1');
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({});

  // gestor
  const [definindoGestor, setDefinindoGestor] = useState<Setor | null>(null);
  const [gestorId, setGestorId] = useState('');
  const [salvandoGestor, setSalvandoGestor] = useState(false);
  const gestores = useAsync(
    () => (definindoGestor ? usuariosService.listar({ perfil: 'GESTOR', ativo: true, size: 100 }) : Promise.resolve(null)),
    [definindoGestor?.id],
  );

  // exclusão
  const [aExcluir, setAExcluir] = useState<Setor | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  function abrirForm(alvo: Setor | 'novo') {
    setEditando(alvo);
    setNome(alvo === 'novo' ? '' : alvo.nome);
    setLimite(alvo === 'novo' ? '1' : String(alvo.limiteSimultaneo));
    setErroForm(null);
    setErrosCampo({});
  }

  const limiteNumero = Number(limite);
  const limiteValido = Number.isInteger(limiteNumero) && limiteNumero >= 1 && limiteNumero <= 1000;
  const formValido = nome.trim().length > 0 && limiteValido;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!editando || !formValido) return;
    setSalvando(true);
    setErroForm(null);
    setErrosCampo({});
    try {
      if (editando === 'novo') {
        await setoresService.criar(nome.trim(), limiteNumero);
        toast.sucesso('Setor criado.');
      } else {
        await setoresService.atualizar(editando.id, nome.trim(), limiteNumero);
        toast.sucesso('Setor atualizado.');
      }
      setEditando(null);
      setores.recarregar();
      void recarregarGeridos();
    } catch (err) {
      setErroForm(mensagemDeErro(err));
      setErrosCampo(errosDeCampo(err));
    } finally {
      setSalvando(false);
    }
  }

  async function salvarGestor() {
    if (!definindoGestor || !gestorId) return;
    setSalvandoGestor(true);
    try {
      await setoresService.definirGestor(definindoGestor.id, Number(gestorId));
      toast.sucesso(`Gestor do setor ${definindoGestor.nome} definido.`);
      setDefinindoGestor(null);
      setGestorId('');
      setores.recarregar();
      void recarregarGeridos();
    } catch (err) {
      toast.erro(mensagemDeErro(err));
    } finally {
      setSalvandoGestor(false);
    }
  }

  async function excluir() {
    if (!aExcluir) return;
    setExcluindo(true);
    try {
      await setoresService.excluir(aExcluir.id);
      toast.sucesso('Setor excluído.');
      setAExcluir(null);
      setores.recarregar();
    } catch (err) {
      toast.erro(mensagemDeErro(err));
      setAExcluir(null);
    } finally {
      setExcluindo(false);
    }
  }

  const lista = setores.data ?? [];

  return (
    <>
      <PageHeader
        titulo="Setores"
        descricao="Cadastre os setores, defina o limite de pessoas de férias ao mesmo tempo e escolha quem é o gestor de cada um."
        acoes={
          <Button onClick={() => abrirForm('novo')}>
            <Plus className="size-4" aria-hidden /> Novo setor
          </Button>
        }
      />

      {setores.carregando && !setores.data ? (
        <Carregando />
      ) : setores.erro ? (
        <Alerta tom="erro">{mensagemDeErro(setores.erro)}</Alerta>
      ) : lista.length === 0 ? (
        <Card>
          <EstadoVazio titulo="Nenhum setor cadastrado" descricao="Crie o primeiro setor para poder vincular colaboradores." />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-border bg-surface text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Setor</th>
                <th className="px-4 py-3 font-medium">Limite simultâneo</th>
                <th className="px-4 py-3 font-medium">Gestor</th>
                <th className="px-4 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lista.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">{s.nome}</td>
                  <td className="px-4 py-3 tabular-nums">{plural(s.limiteSimultaneo, 'pessoa', 'pessoas')}</td>
                  <td className="px-4 py-3">{s.gestorNome ?? <Badge tom="aviso">Sem gestor</Badge>}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variante="fantasma" tamanho="sm" onClick={() => abrirForm(s)} aria-label={`Editar ${s.nome}`}>
                        <Pencil className="size-4" aria-hidden /> Editar
                      </Button>
                      <Button variante="fantasma" tamanho="sm" onClick={() => { setDefinindoGestor(s); setGestorId(s.gestorId ? String(s.gestorId) : ''); }} aria-label={`Definir gestor de ${s.nome}`}>
                        <UserCog className="size-4" aria-hidden /> Gestor
                      </Button>
                      <Button variante="fantasma" tamanho="sm" onClick={() => setAExcluir(s)} aria-label={`Excluir ${s.nome}`}>
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        aberto={editando !== null}
        titulo={editando === 'novo' ? 'Novo setor' : 'Editar setor'}
        onFechar={() => setEditando(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-setor" carregando={salvando} disabled={!formValido}>
              Salvar
            </Button>
          </>
        }
      >
        <form id="form-setor" onSubmit={salvar} className="space-y-4" noValidate>
          {erroForm && <Alerta tom="erro">{erroForm}</Alerta>}
          <Input rotulo="Nome do setor" value={nome} maxLength={100} onChange={(e) => setNome(e.target.value)} erro={errosCampo.nome} />
          <Input
            rotulo="Limite de pessoas de férias ao mesmo tempo"
            type="number"
            min={1}
            max={1000}
            inputMode="numeric"
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
            erro={errosCampo.limiteSimultaneo ?? (!limiteValido ? 'Use um número de 1 a 1000.' : undefined)}
          />
        </form>
      </Modal>

      <Modal
        aberto={definindoGestor !== null}
        titulo={`Gestor do setor ${definindoGestor?.nome ?? ''}`}
        onFechar={() => setDefinindoGestor(null)}
        rodape={
          <>
            <Button variante="secundario" onClick={() => setDefinindoGestor(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarGestor} carregando={salvandoGestor} disabled={!gestorId}>
              Definir gestor
            </Button>
          </>
        }
      >
        {gestores.carregando ? (
          <Carregando />
        ) : (gestores.data?.content ?? []).length === 0 ? (
          <Alerta tom="aviso">Não há usuários ativos com o perfil Gestor. Cadastre um em Colaboradores e escolha o perfil “Gestor”.</Alerta>
        ) : (
          <Select rotulo="Gestor" value={gestorId} onChange={(e) => setGestorId(e.target.value)}>
            <option value="">Escolha um gestor</option>
            {(gestores.data?.content ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.nome} ({g.email})
              </option>
            ))}
          </Select>
        )}
      </Modal>

      <ConfirmDialog
        aberto={aExcluir !== null}
        titulo="Excluir setor?"
        mensagem={aExcluir ? `O setor ${aExcluir.nome} será excluído. Isso só é possível se ele não tiver colaboradores nem histórico de férias.` : ''}
        confirmar="Excluir"
        perigo
        carregando={excluindo}
        onConfirmar={excluir}
        onCancelar={() => setAExcluir(null)}
      />
    </>
  );
}