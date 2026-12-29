import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import AdminAuditoriaPage from './pages/AdminAuditoriaPage';
import AdminFeriadosPage from './pages/AdminFeriadosPage';
import AdminRelatoriosPage from './pages/AdminRelatoriosPage';
import AdminSetoresPage from './pages/AdminSetoresPage';
import AdminUsuariosPage from './pages/AdminUsuariosPage';
import CadastroPage from './pages/CadastroPage';
import EscalaRodizioPage from './pages/EscalaRodizioPage';
import EsqueciSenhaPage from './pages/EsqueciSenhaPage';
import GestorAprovacoesPage from './pages/GestorAprovacoesPage';
import GestorCalendarioPage from './pages/GestorCalendarioPage';
import GestorSetorPage from './pages/GestorSetorPage';
import RiscoFeriasPage from './pages/RiscoFeriasPage';
import InicioPage from './pages/InicioPage';
import LoginPage from './pages/LoginPage';
import MeusPedidosPage from './pages/MeusPedidosPage';
import NaoEncontradaPage from './pages/NaoEncontradaPage';
import PerfilPage from './pages/PerfilPage';
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage';
import RedefinirSenhaPage from './pages/RedefinirSenhaPage';
import SolicitarFeriasPage from './pages/SolicitarFeriasPage';
import { RequerAdmin, RequerAutenticacao, RequerGestao, RequerPrimeiroAcesso, SomenteVisitante } from './routes/guards';

export default function App() {
  return (
    <Routes>
      {/* Visitante */}
      <Route element={<SomenteVisitante />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />
        <Route path="/esqueci-senha" element={<EsqueciSenhaPage />} />
        <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
      </Route>

      {/* Primeiro acesso obrigatório */}
      <Route element={<RequerPrimeiroAcesso />}>
        <Route path="/primeiro-acesso" element={<PrimeiroAcessoPage />} />
      </Route>

      {/* Autenticado */}
      <Route element={<RequerAutenticacao />}>
        <Route element={<AppLayout />}>
          <Route path="/inicio" element={<InicioPage />} />
          <Route path="/minhas-ferias" element={<MeusPedidosPage />} />
          <Route path="/solicitar" element={<SolicitarFeriasPage />} />
          <Route path="/rodizio" element={<EscalaRodizioPage />} />
          <Route path="/perfil" element={<PerfilPage />} />

          {/* Gestor, substituto com delegação vigente ou RH */}
          <Route element={<RequerGestao />}>
            <Route path="/gestor/calendario" element={<GestorCalendarioPage />} />
            <Route path="/gestor/aprovacoes" element={<GestorAprovacoesPage />} />
            <Route path="/gestor/setor" element={<GestorSetorPage />} />
            <Route path="/gestor/risco-ferias" element={<RiscoFeriasPage />} />
          </Route>

          {/* RH / Diretoria */}
          <Route element={<RequerAdmin />}>
            <Route path="/admin/setores" element={<AdminSetoresPage />} />
            <Route path="/admin/usuarios" element={<AdminUsuariosPage />} />
            <Route path="/admin/feriados" element={<AdminFeriadosPage />} />
            <Route path="/admin/relatorios" element={<AdminRelatoriosPage />} />
            <Route path="/admin/auditoria" element={<AdminAuditoriaPage />} />
          </Route>

          <Route path="*" element={<NaoEncontradaPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/inicio" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}