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

/** Rotas que exigem login e senha definitiva já definida. */
export function RequerAutenticacao() {
  const { autenticado, carregando, usuario } = useAuth();
  const local = useLocation();
  if (carregando) return <TelaCarregando />;
  if (!autenticado) return <Navigate to="/login" replace state={{ de: local.pathname + local.search }} />;
  if (usuario?.deveTrocarSenha) return <Navigate to="/primeiro-acesso" replace />;
  return <Outlet />;
}

/** Exclusivo para usuários autenticados com troca de senha obrigatória pendente. */
export function RequerPrimeiroAcesso() {
  const { autenticado, carregando, usuario } = useAuth();
  if (carregando) return <TelaCarregando />;
  if (!autenticado) return <Navigate to="/login" replace />;
  if (!usuario?.deveTrocarSenha) return <Navigate to="/inicio" replace />;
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

/** Login/cadastro/recuperação: quem já está logado segue para o destino adequado. */
export function SomenteVisitante() {
  const { autenticado, carregando, usuario } = useAuth();
  if (carregando) return <TelaCarregando />;
  if (!autenticado) return <Outlet />;
  return <Navigate to={usuario?.deveTrocarSenha ? '/primeiro-acesso' : '/inicio'} replace />;
}