import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { configurarAuth } from '../lib/api';
import { authService } from '../services/auth';
import { setoresService } from '../services/setores';
import type { LoginResponse, Setor, Usuario } from '../types';

const CHAVE_LEGADA = 'feriaflow.sessao';

function limparStorageLegado() {
  try {
    sessionStorage.removeItem(CHAVE_LEGADA);
    localStorage.removeItem(CHAVE_LEGADA);
  } catch {
    /* storage indisponível */
  }
}

interface AuthContextValue {
  usuario: Usuario | null;
  /** Setores que o usuário gere (gestor, substituto vigente; ADMIN: todos). */
  geridos: Setor[];
  carregando: boolean;
  autenticado: boolean;
  deveTrocarSenha: boolean;
  ehAdmin: boolean;
  podeGerir: boolean;
  login: (email: string, senha: string, lembrar: boolean) => Promise<void>;
  registrar: (dados: { nome: string; email: string; senha: string; confirmarSenha: string }) => Promise<void>;
  concluirPrimeiroAcesso: (novaSenha: string, confirmarSenha: string) => Promise<void>;
  logout: () => void;
  atualizarUsuario: (usuario: Usuario) => void;
  recarregarGeridos: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MAX_TIMEOUT = 2 ** 31 - 1;
const ANTECEDENCIA_RENOVACAO_MS = 60_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [geridos, setGeridos] = useState<Setor[]>([]);
  const [carregando, setCarregando] = useState(true);
  const tokenRef = useRef<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const renovacaoAtivaRef = useRef<Promise<string | null> | null>(null);

  const limparEstadoLocal = useCallback(() => {
    tokenRef.current = null;
    limparStorageLegado();
    window.clearTimeout(timerRef.current);
    setUsuario(null);
    setGeridos([]);
  }, []);

  const agendarRenovacaoRef = useRef<(expiraEm: string) => void>(() => {});

  const renovarSilencioso = useCallback(async (): Promise<string | null> => {
    if (renovacaoAtivaRef.current) {
      return renovacaoAtivaRef.current;
    }
    const tarefa = (async () => {
      try {
        const resposta = await authService.refresh();
        tokenRef.current = resposta.token;
        setUsuario(resposta.usuario);
        agendarRenovacaoRef.current(resposta.expiraEm);
        return resposta.token;
      } catch {
        return null;
      } finally {
        renovacaoAtivaRef.current = null;
      }
    })();
    renovacaoAtivaRef.current = tarefa;
    return tarefa;
  }, []);

  const agendarRenovacao = useCallback(
    (expiraEm: string) => {
      window.clearTimeout(timerRef.current);
      const restante = new Date(expiraEm).getTime() - Date.now();
      if (!(restante > 0)) {
        limparEstadoLocal();
        return;
      }
      const margem = restante > ANTECEDENCIA_RENOVACAO_MS ? restante - ANTECEDENCIA_RENOVACAO_MS : restante;
      const atraso = Math.min(margem, MAX_TIMEOUT);
      timerRef.current = window.setTimeout(() => {
        void renovarSilencioso().then((novo) => {
          if (!novo) limparEstadoLocal();
        });
      }, atraso);
    },
    [limparEstadoLocal, renovarSilencioso],
  );

  agendarRenovacaoRef.current = agendarRenovacao;

  const recarregarGeridos = useCallback(async () => {
    try {
      setGeridos(await setoresService.geridos());
    } catch {
      setGeridos([]);
    }
  }, []);

  useEffect(() => {
    limparStorageLegado();
    configurarAuth(() => tokenRef.current, limparEstadoLocal, renovarSilencioso);

    let ativo = true;
    renovarSilencioso()
      .then(async (token) => {
        if (!ativo) return;
        if (!token) {
          limparEstadoLocal();
          return;
        }
        const g = await setoresService.geridos().catch(() => [] as Setor[]);
        if (!ativo) return;
        setGeridos(g);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
      window.clearTimeout(timerRef.current);
    };
  }, [limparEstadoLocal, renovarSilencioso]);

  const iniciarSessao = useCallback(
    async (resposta: LoginResponse) => {
      configurarAuth(() => tokenRef.current, limparEstadoLocal, renovarSilencioso);
      tokenRef.current = resposta.token;
      agendarRenovacao(resposta.expiraEm);
      if (resposta.usuario.deveTrocarSenha) {
        setGeridos([]);
      } else {
        await recarregarGeridos();
      }
      setUsuario(resposta.usuario);
    },
    [agendarRenovacao, limparEstadoLocal, recarregarGeridos, renovarSilencioso],
  );

  const login = useCallback(
    async (email: string, senha: string, lembrar: boolean) => {
      await iniciarSessao(await authService.login(email.trim(), senha, lembrar));
    },
    [iniciarSessao],
  );

  const registrar = useCallback(
    async (dados: { nome: string; email: string; senha: string; confirmarSenha: string }) => {
      await iniciarSessao(
        await authService.registrar({ ...dados, email: dados.email.trim(), nome: dados.nome.trim() }),
      );
    },
    [iniciarSessao],
  );

  const concluirPrimeiroAcesso = useCallback(
    async (novaSenha: string, confirmarSenha: string) => {
      const atualizado = await authService.primeiroAcesso(novaSenha, confirmarSenha);
      setUsuario(atualizado);
      await recarregarGeridos();
    },
    [recarregarGeridos],
  );

  const logout = useCallback(() => {
    limparEstadoLocal();
    void authService.logout().catch(() => undefined);
  }, [limparEstadoLocal]);

  const valor = useMemo<AuthContextValue>(
    () => ({
      usuario,
      geridos,
      carregando,
      autenticado: usuario !== null,
      deveTrocarSenha: Boolean(usuario?.deveTrocarSenha),
      ehAdmin: usuario?.perfil === 'ADMIN',
      podeGerir: geridos.length > 0,
      login,
      registrar,
      concluirPrimeiroAcesso,
      logout,
      atualizarUsuario: setUsuario,
      recarregarGeridos,
    }),
    [usuario, geridos, carregando, login, registrar, concluirPrimeiroAcesso, logout, recarregarGeridos],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}