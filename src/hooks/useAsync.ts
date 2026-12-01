import { useCallback, useEffect, useRef, useState } from 'react';

interface Estado<T> {
  data: T | undefined;
  carregando: boolean;
  erro: unknown;
}

/**
 * Executa uma chamada assíncrona quando as dependências mudam, ignorando respostas de execuções antigas.
 * `recarregar()` repete a chamada (ex.: depois de aprovar um pedido).
 */
export function useAsync<T>(carregar: () => Promise<T>, deps: readonly unknown[]) {
  const [estado, setEstado] = useState<Estado<T>>({ data: undefined, carregando: true, erro: undefined });
  const [rodada, setRodada] = useState(0);
  const carregarRef = useRef(carregar);
  carregarRef.current = carregar;

  useEffect(() => {
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: undefined }));
    carregarRef
      .current()
      .then((data) => ativo && setEstado({ data, carregando: false, erro: undefined }))
      .catch((erro: unknown) => ativo && setEstado((e) => ({ data: e.data, carregando: false, erro })));
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, rodada]);

  const recarregar = useCallback(() => setRodada((r) => r + 1), []);
  return { ...estado, recarregar };
}