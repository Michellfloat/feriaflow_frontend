import { Route, Routes, useLocation } from 'react-router-dom';
import { screen } from '@testing-library/react';
import { RequerAdmin, RequerAutenticacao, RequerGestao, SomenteVisitante } from '../routes/guards';
import { renderizarRotas } from './utils';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.atual }));

function Origem() {
  const local = useLocation();
  return <p>login (voltar para: {(local.state as { de?: string } | null)?.de ?? 'nada'})</p>;
}

const rotas = (
  <Routes>
    <Route element={<SomenteVisitante />}>
      <Route path="/login" element={<Origem />} />
    </Route>
    <Route element={<RequerAutenticacao />}>
      <Route path="/inicio" element={<p>tela inicio</p>} />
      <Route element={<RequerGestao />}>
        <Route path="/gestor" element={<p>area gestor</p>} />
      </Route>
      <Route element={<RequerAdmin />}>
        <Route path="/admin" element={<p>area admin</p>} />
      </Route>
    </Route>
  </Routes>
);

const sessao = (extra: Record<string, unknown>) => {
  auth.atual = { carregando: false, autenticado: true, ehAdmin: false, podeGerir: false, ...extra };
};

describe('guardas de rota', () => {
  it('enquanto restaura a sessão mostra a tela de carregamento (sem redirecionar)', () => {
    sessao({ carregando: true, autenticado: false });
    renderizarRotas(rotas, '/admin');
    expect(screen.getByText('Abrindo o FeriaFlow…')).toBeInTheDocument();
  });

  it('visitante é mandado para o login, guardando a rota pretendida', () => {
    sessao({ autenticado: false });
    renderizarRotas(rotas, '/gestor');
    expect(screen.getByText('login (voltar para: /gestor)')).toBeInTheDocument();
  });

  it('colaborador acessa as rotas comuns', () => {
    sessao({});
    renderizarRotas(rotas, '/inicio');
    expect(screen.getByText('tela inicio')).toBeInTheDocument();
  });

  it('colaborador NãO acessa a área administrativa nem a de gestão', () => {
    sessao({});
    renderizarRotas(rotas, '/admin');
    expect(screen.getByText('tela inicio')).toBeInTheDocument();
    expect(screen.queryByText('area admin')).not.toBeInTheDocument();
  });

  it('colaborador sem setores geridos é barrado na gestão', () => {
    sessao({ podeGerir: false });
    renderizarRotas(rotas, '/gestor');
    expect(screen.queryByText('area gestor')).not.toBeInTheDocument();
    expect(screen.getByText('tela inicio')).toBeInTheDocument();
  });

  it('gestor (ou substituto com delegação) acessa a gestão, mas não a administração', () => {
    sessao({ podeGerir: true });
    renderizarRotas(rotas, '/gestor');
    expect(screen.getByText('area gestor')).toBeInTheDocument();
  });

  it('gestor não acessa a administração', () => {
    sessao({ podeGerir: true });
    renderizarRotas(rotas, '/admin');
    expect(screen.queryByText('area admin')).not.toBeInTheDocument();
  });

  it('RH acessa a administração', () => {
    sessao({ ehAdmin: true, podeGerir: true });
    renderizarRotas(rotas, '/admin');
    expect(screen.getByText('area admin')).toBeInTheDocument();
  });

  it('quem já está logado não vê a tela de login', () => {
    sessao({});
    renderizarRotas(rotas, '/login');
    expect(screen.getByText('tela inicio')).toBeInTheDocument();
  });
});