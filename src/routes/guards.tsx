import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Carregando } from '../components/ui/feedback';

function TelaCarregando() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Carregando texto="Abrindo o FeriaFlow…" />
    </div>
  );
}

/** Rotas que exigem login. Guarda a rota pretendida para voltar depois do login. */
export function RequerAutenticacao() {
  const { autenticado, carregando } = useAuth();
  const local = useLocation();
  if (carregando) return <TelaCarregando />;
  if (!autenticado) return <Navigate to="/login" replace state={{ de: local.pathname + local.search }} />;
  return <Outlet />;
}

/** Só RH / Diretoria. */
export function RequerAdmin() {
  const { ehAdmin } = useAuth();
  return ehAdmin ? <Outlet /> : <Navigate to="/inicio" replace />;
}

/** Quem gere ao menos um setor (gestor, substituto com delegação vigente ou ADMIN). */
export function RequerGestao() {
  const { podeGerir } = useAuth();
  return podeGerir ? <Outlet /> : <Navigate to="/inicio" replace />;
}

/** Login/cadastro: quem já está logado vai direto para o início. */
export function SomenteVisitante() {
  const { autenticado, carregando } = useAuth();
  if (carregando) return <TelaCarregando />;
  return autenticado ? <Navigate to="/inicio" replace /> : <Outlet />;
}