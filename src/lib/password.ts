// Mesma política do back-end (@SenhaForte): 8+ caracteres, maiúscula, minúscula, número, símbolo, sem espaços,
// no máximo 72 bytes (limite do BCrypt).

export interface Criterio {
  id: 'tamanho' | 'minuscula' | 'maiuscula' | 'numero' | 'simbolo' | 'espaco';
  rotulo: string;
  ok: boolean;
}

export interface AvaliacaoSenha {
  criterios: Criterio[];
  /** 0 (vazia) a 4 (forte) */
  nivel: 0 | 1 | 2 | 3 | 4;
  rotulo: string;
  /** Atende a TODOS os critérios que o servidor exige. */
  valida: boolean;
}

const ROTULOS = ['', 'Fraca', 'Razoável', 'Boa', 'Forte'] as const;

export function avaliarSenha(senha: string): AvaliacaoSenha {
  const bytes = new TextEncoder().encode(senha).length;
  const criterios: Criterio[] = [
    { id: 'tamanho', rotulo: 'Pelo menos 8 caracteres (máx. 72 bytes)', ok: senha.length >= 8 && bytes <= 72 },
    { id: 'maiuscula', rotulo: 'Uma letra maiúscula', ok: /\p{Lu}/u.test(senha) },
    { id: 'minuscula', rotulo: 'Uma letra minúscula', ok: /\p{Ll}/u.test(senha) },
    { id: 'numero', rotulo: 'Um número', ok: /\p{Nd}/u.test(senha) },
    { id: 'simbolo', rotulo: 'Um símbolo (ex.: ! @ # $ %)', ok: /[^\p{L}\p{Nd}\s]/u.test(senha) },
    { id: 'espaco', rotulo: 'Sem espaços', ok: senha.length > 0 && !/\s/.test(senha) },
  ];
  const valida = criterios.every((c) => c.ok);
  const atendidos = criterios.filter((c) => c.ok).length;

  let nivel: AvaliacaoSenha['nivel'] = 0;
  if (senha.length > 0) {
    if (valida) nivel = senha.length >= 12 ? 4 : 3;
    else nivel = atendidos >= 4 ? 2 : 1;
  }
  return { criterios, nivel, rotulo: ROTULOS[nivel], valida };
}