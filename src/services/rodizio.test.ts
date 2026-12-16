import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../lib/api';
import { cargosService } from './cargos';
import { rodizioService } from './rodizio';

vi.mock('../lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

describe('cargosService e rodizioService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista cargos ativos e todos os cargos', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [{ id: 1, nome: 'Classe I' }] });
    const ativos = await cargosService.listarAtivos();
    expect(api.get).toHaveBeenCalledWith('/api/cargos');
    expect(ativos).toHaveLength(1);

    vi.mocked(api.get).mockResolvedValueOnce({ data: [{ id: 1 }, { id: 2 }] });
    const todos = await cargosService.listarTodos();
    expect(api.get).toHaveBeenCalledWith('/api/cargos/todos');
    expect(todos).toHaveLength(2);
  });

  it('cria e atualiza cargo hierarquico', async () => {
    const payload = { nome: 'Classe IV', sigla: 'C4', nivelHierarquico: 4, descricao: 'Apoio', ativo: true };
    vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 4, ...payload } });
    const criado = await cargosService.criar(payload);
    expect(api.post).toHaveBeenCalledWith('/api/cargos', payload);
    expect(criado.id).toBe(4);

    vi.mocked(api.put).mockResolvedValueOnce({ data: { id: 4, ...payload, nome: 'Classe IV-A' } });
    const atualizado = await cargosService.atualizar(4, { ...payload, nome: 'Classe IV-A' });
    expect(api.put).toHaveBeenCalledWith('/api/cargos/4', { ...payload, nome: 'Classe IV-A' });
    expect(atualizado.nome).toBe('Classe IV-A');
  });

  it('consulta setores disponiveis e painel do setor no rodizio', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [{ id: 10, nome: 'Operações', limiteSimultaneo: 2, podeGerenciar: true }] });
    const setores = await rodizioService.listarSetoresDisponiveis();
    expect(api.get).toHaveBeenCalledWith('/api/rodizio/setores-disponiveis');
    expect(setores[0]?.nome).toBe('Operações');

    vi.mocked(api.get).mockResolvedValueOnce({ data: { setorId: 10, setorNome: 'Operações', podeGerenciar: true } });
    const painel = await rodizioService.painelDoSetor(10);
    expect(api.get).toHaveBeenCalledWith('/api/rodizio/setores/10');
    expect(painel.setorId).toBe(10);
  });

  it('designa e cancela substituicao na escala rodizio', async () => {
    const reqDesignar = { feriasId: 55, substitutoId: 7, observacao: 'Substituição de férias' };
    vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 99, status: 'ATIVA' } });
    const designada = await rodizioService.designar(10, reqDesignar);
    expect(api.post).toHaveBeenCalledWith('/api/rodizio/setores/10/designar', reqDesignar);
    expect(designada.status).toBe('ATIVA');

    vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 99, status: 'CANCELADA' } });
    const cancelada = await rodizioService.cancelar(99, 'Mudança de escala');
    expect(api.post).toHaveBeenCalledWith('/api/rodizio/99/cancelar', { motivo: 'Mudança de escala' });
    expect(cancelada.status).toBe('CANCELADA');
  });
});