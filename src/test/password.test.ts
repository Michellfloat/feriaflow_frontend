import { avaliarSenha } from '../lib/password';

describe('avaliarSenha (mesma política do back-end)', () => {
  it.each(['Admin@12345', 'Senha#Forte9', 'Abcdef1!', 'Pão&Café2026'])('aceita %s', (senha) => {
    expect(avaliarSenha(senha).valida).toBe(true);
  });

  it.each([
    ['Ab1!xyz', 'menos de 8 caracteres'],
    ['semmaiuscula1!', 'sem maiúscula'],
    ['SEMMINUSCULA1!', 'sem minúscula'],
    ['SemNumero!!!', 'sem número'],
    ['SemSimbolo123', 'sem símbolo'],
    ['Com espaco 1A!', 'com espaço'],
    ['', 'vazia'],
  ])('recusa %s (%s)', (senha) => {
    expect(avaliarSenha(senha).valida).toBe(false);
  });

  it('recusa mais de 72 bytes (limite do BCrypt), mesmo cumprindo o restante', () => {
    expect(avaliarSenha('Aa1!' + 'x'.repeat(69)).valida).toBe(false);
    expect(avaliarSenha('Aa1!' + 'x'.repeat(68)).valida).toBe(true);
  });

  it('conta bytes e não caracteres', () => {
    // "é" ocupa 2 bytes: 37 x "é" = 74 bytes
    expect(avaliarSenha('Aa1!' + 'é'.repeat(35)).valida).toBe(false);
  });

  it('classifica a força em níveis', () => {
    expect(avaliarSenha('').nivel).toBe(0);
    expect(avaliarSenha('abc').nivel).toBe(1);
    expect(avaliarSenha('Abcdef12').nivel).toBe(2); // falta o símbolo
    expect(avaliarSenha('Abcdef1!').nivel).toBe(3); // válida, curta
    expect(avaliarSenha('Abcdefghij1!').nivel).toBe(4); // válida, 12+ caracteres
    expect(avaliarSenha('Abcdefghij1!').rotulo).toBe('Forte');
  });

  it('informa cada critério individualmente', () => {
    const c = Object.fromEntries(avaliarSenha('abcdefgh').criterios.map((x) => [x.id, x.ok]));
    expect(c).toMatchObject({ tamanho: true, minuscula: true, maiuscula: false, numero: false, simbolo: false, espaco: true });
  });
});
