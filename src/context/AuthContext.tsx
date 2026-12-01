import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { configurarAuth } from '../lib/api';
import { authService } from '../services/auth';
import { setoresService } from '../services/setores';
import type { LoginResponse, Setor, Usuario } from '../types';

/**
 * Armazenamento do token:
 *  - padrão: sessionStorage (some ao fechar a aba/navegador);
 *  - "Manter conectado": localStorage.
 * O token também fica em memória (ref) e é lido pelo Axios a cada requisição. Só o token e a validade são
 * guardados; o usuário é sempre reconsultado em /auth/me (perfil, setor e ativo sempre atuais).
 */
const CHAVE = 'feriaflow.sessao';

interface Sessao {
  token: string;
  expiraEm: string;
}

export function lerSessao(): Sessao | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE) ?? localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const s = JSON.parse(bruto) as Partial<Sessao>;
    if (typeof s.token !== 'string' || typeof s.expiraEm !== 'string') return null;
    return { token: s.token, expiraEm: s.expiraEm };
  } catch {
    return null;
  }
}

function salvarSessao(sessao: Sessao, lembrar: boolean) {
  limparSessao();
  (lembrar ? localStorage : sessionStorage).setItem(CHAVE, JSON.stringify(sessao));
}

function limparSessao() {
  try {
    sessionStorage.removeItem(CHAVE);
    localStorage.removeItem(CHAVE);
  } catch {
    /* armazenamento indisponível: nada a limpar */
  }
}

interface AuthContextValue {
  usuario: Usuario | null;
  /** Setores que o usuário gere (gestor, substituto vigente; ADMIN: todos). */
  geridos: Setor[];
  carregando: boolean;
  autenticado: boolean;
  ehAdmin: boolean;
  podeGerir: boolean;
  login: (email: string, senha: string, lembrar: boolean) => Promise<void>;
  registrar: (dados: { nome: string; email: string; senha: string; confirmarSenha: string }) => Promise<void>;
  logout: () => void;
  atualizarUsuario: (usuario: Usuario) => void;
  recarregarGeridos: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MAX_TIMEOUT = 2 ** 31 - 1;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [geridos, setGeridos] = useState<Setor[]>([]);
  const [carregando, setCarregando] = useState(true);
  const tokenRef = useRef<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const encerrar = useCallback(() => {
    tokenRef.current = null;
    limparSessao();
    window.clearTimeout(timerRef.current);
    setUsuario(null);
    setGeridos([]);
  }, []);

  const agendarExpiracao = useCallback(
    (expiraEm: string) => {
      window.clearTimeout(timerRef.current);
      const restante = new Date(expiraEm).getTime() - Date.now();
      if (!(restante > 0)) {
        encerrar();
        return;
      }
      timerRef.current = window.setTimeout(encerrar, Math.min(restante, MAX_TIMEOUT));
    },
    [encerrar],
  );

  const recarregarGeridos = useCallback(async () => {
    try {
      setGeridos(await setoresService.geridos());
    } catch {
      setGeridos([]);
    }
  }, []);

  // Restaura a sessão ao abrir o app
  useEffect(() => {
    configurarAuth(() => tokenRef.current, encerrar);
    const sessao = lerSessao();
    if (!sessao || !(new Date(sessao.expiraEm).getTime() > Date.now())) {
      limparSessao();
      setCarregando(false);
      return;
    }
    tokenRef.current = sessao.token;
    agendarExpiracao(sessao.expiraEm);
    let ativo = true;
    Promise.all([authService.me(), setoresService.geridos().catch(() => [] as Setor[])])
      .then(([u, g]) => {
        if (!ativo) return;
        setUsuario(u);
        setGeridos(g);
      })
      .catch(() => ativo && encerrar())
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
      window.clearTimeout(timerRef.current);
    };
  }, [agendarExpiracao, encerrar]);

  const iniciarSessao = useCallback(
    async (resposta: LoginResponse, lembrar: boolean) => {
      configurarAuth(() => tokenRef.current, encerrar);
      tokenRef.current = resposta.token;
      salvarSessao({ token: resposta.token, expiraEm: resposta.expiraEm }, lembrar);
      agendarExpiracao(resposta.expiraEm);
      await recarregarGeridos(); // o menu de gestão já nasce correto
      setUsuario(resposta.usuario);
    },
    [agendarExpiracao, encerrar, recarregarGeridos],
  );

  const login = useCallback(
    async (email: string, senha: string, lembrar: boolean) => {
      await iniciarSessao(await authService.login(email.trim(), senha), lembrar);
    },
    [iniciarSessao],
  );

  const registrar = useCallback(
    async (dados: { nome: string; email: string; senha: string; confirmarSenha: string }) => {
      await iniciarSessao(
        await authService.registrar({ ...dados, email: dados.email.trim(), nome: dados.nome.trim() }),
        false,
      );
    },
    [iniciarSessao],
  );

  const valor = useMemo<AuthContextValue>(
    () => ({
      usuario,
      geridos,
      carregando,
      autenticado: usuario !== null,
      ehAdmin: usuario?.perfil === 'ADMIN',
      podeGerir: geridos.length > 0,
      login,
      registrar,
      logout: encerrar,
      atualizarUsuario: setUsuario,
      recarregarGeridos,
    }),
    [usuario, geridos, carregando, login, registrar, encerrar, recarregarGeridos],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}