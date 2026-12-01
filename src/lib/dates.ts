// Todas as datas do sistema são "YYYY-MM-DD" (sem fuso). A aritmética usa UTC para não sofrer com horário de verão.

const MS_DIA = 86_400_000;

const utc = (iso: string): number => {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1);
};

const doisDigitos = (n: number) => String(n).padStart(2, '0');

export const montarISO = (ano: number, mes0: number, dia: number): string =>
  `${ano}-${doisDigitos(mes0 + 1)}-${doisDigitos(dia)}`;

/** Hoje no relógio do navegador. */
export function hojeISO(agora: Date = new Date()): string {
  return montarISO(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

export function addDias(iso: string, n: number): string {
  const d = new Date(utc(iso) + n * MS_DIA);
  return montarISO(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export const diffDias = (de: string, ate: string): number => Math.round((utc(ate) - utc(de)) / MS_DIA);

/** Dias corridos do intervalo, contando o primeiro e o último. */
export const diasEntre = (inicio: string, fim: string): number => diffDias(inicio, fim) + 1;

export function formatarData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** 0 = domingo ... 6 = sábado */
export const diaDaSemana = (iso: string): number => new Date(utc(iso)).getUTCDay();
export const ehFimDeSemana = (iso: string): boolean => {
  const d = diaDaSemana(iso);
  return d === 0 || d === 6;
};

export const ultimoDiaDoMes = (ano: number, mes0: number): number => new Date(Date.UTC(ano, mes0 + 1, 0)).getUTCDate();

export const primeiroDoMes = (ano: number, mes0: number): string => montarISO(ano, mes0, 1);
export const ultimoDoMes = (ano: number, mes0: number): string => montarISO(ano, mes0, ultimoDiaDoMes(ano, mes0));

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeDoMes = (mes0: number): string => MESES[mes0] ?? '';
export const tituloDoMes = (ano: number, mes0: number): string => `${nomeDoMes(mes0)} de ${ano}`;

/** Soma meses a (ano, mes0), devolvendo o par normalizado. */
export function deslocarMes(ano: number, mes0: number, delta: number): { ano: number; mes0: number } {
  const total = ano * 12 + mes0 + delta;
  return { ano: Math.floor(total / 12), mes0: ((total % 12) + 12) % 12 };
}

export function dataPorExtenso(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${nomeDoMes((m ?? 1) - 1)} de ${a}`;
}