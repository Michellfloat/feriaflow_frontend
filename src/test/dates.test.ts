import {
  addDias, deslocarMes, diaDaSemana, diasEntre, ehFimDeSemana, formatarData, hojeISO, montarISO,
  primeiroDoMes, tituloDoMes, ultimoDiaDoMes, ultimoDoMes,
} from '../lib/dates';

describe('datas (YYYY-MM-DD, aritm\u00e9tica em UTC)', () => {
  it('conta os dias corridos incluindo o primeiro e o \u00faltimo', () => {
    expect(diasEntre('2026-12-01', '2026-12-10')).toBe(10);
    expect(diasEntre('2026-12-01', '2026-12-01')).toBe(1);
    expect(diasEntre('2026-12-28', '2027-01-03')).toBe(7);
  });

  it('soma dias atravessando m\u00eas e ano', () => {
    expect(addDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('n\u00e3o sofre com mudan\u00e7a de hor\u00e1rio de ver\u00e3o', () => {
    expect(diasEntre('2026-10-01', '2026-11-30')).toBe(61);
    expect(diasEntre('2026-03-01', '2026-04-30')).toBe(61);
    expect(addDias('2026-10-31', 1)).toBe('2026-11-01');
  });

  it('trata ano bissexto', () => {
    expect(ultimoDiaDoMes(2024, 1)).toBe(29);
    expect(ultimoDiaDoMes(2026, 1)).toBe(28);
    expect(ultimoDoMes(2024, 1)).toBe('2024-02-29');
  });

  it('formata dd/MM/yyyy e trata vazio', () => {
    expect(formatarData('2026-03-09')).toBe('09/03/2026');
    expect(formatarData('2026-03-09T10:00:00')).toBe('09/03/2026');
    expect(formatarData(null)).toBe('\u2014');
  });

  it('identifica fim de semana', () => {
    expect(ehFimDeSemana('2026-12-05')).toBe(true); // s\u00e1bado
    expect(ehFimDeSemana('2026-12-06')).toBe(true); // domingo
    expect(ehFimDeSemana('2026-12-07')).toBe(false); // segunda
    expect(diaDaSemana('2026-12-01')).toBe(2); // ter\u00e7a
  });

  it('desloca meses normalizando o ano', () => {
    expect(deslocarMes(2026, 11, 1)).toEqual({ ano: 2027, mes0: 0 });
    expect(deslocarMes(2026, 0, -1)).toEqual({ ano: 2025, mes0: 11 });
    expect(deslocarMes(2026, 5, 14)).toEqual({ ano: 2027, mes0: 7 });
  });

  it('monta datas e t\u00edtulos', () => {
    expect(montarISO(2026, 0, 5)).toBe('2026-01-05');
    expect(primeiroDoMes(2026, 11)).toBe('2026-12-01');
    expect(tituloDoMes(2026, 2)).toBe('mar\u00e7o de 2026');
  });

  it('hojeISO usa o rel\u00f3gio local', () => {
    expect(hojeISO(new Date(2026, 11, 1, 23, 59))).toBe('2026-12-01');
  });
});