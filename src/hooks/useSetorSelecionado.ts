import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Setor } from '../types';

/** Setor atualmente escolhido entre os que o usuário gere (gestor com vários setores / ADMIN). */
export function useSetorSelecionado() {
  const { geridos } = useAuth();
  const [id, setId] = useState<number | null>(geridos[0]?.id ?? null);

  // Mantém uma seleção válida se a lista mudar (ex.: delegação encerrada)
  useEffect(() => {
    if (geridos.length === 0) {
      setId(null);
    } else if (id === null || !geridos.some((s) => s.id === id)) {
      setId(geridos[0]?.id ?? null);
    }
  }, [geridos, id]);

  const setor: Setor | null = geridos.find((s) => s.id === id) ?? null;
  return { setor, setores: geridos, selecionar: setId };
}