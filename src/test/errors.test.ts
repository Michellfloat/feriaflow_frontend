import { AxiosError } from 'axios';
import { codigoDeErro, errosDeCampo, mensagemDeErro, statusDeErro } from '../lib/errors';
import { nomeDoCabecalho } from '../lib/download';
import { iniciais, plural } from '../lib/format';
import { erroApi } from './utils';

describe('mensagens de erro da API', () => {
  it('usa o "detail" devolvido pelo servidor', () => {
    const e = erroApi(409, { detail: 'O limite do setor foi atingido em 05/12/2026.', codigo: 'LIMITE_SETOR_ATINGIDO' });
    expect(mensagemDeErro(e)).toBe('O limite do setor foi atingido em 05/12/2026.');
    expect(codigoDeErro(e)).toBe('LIMITE_SETOR_ATINGIDO');
    expect(statusDeErro(e)).toBe(409);
  });

  it('devolve os erros por campo da valida\u00e7\u00e3o', () => {
    const e = erroApi(400, { detail: 'Dados inv\u00e1lidos', erros: { senha: 'fraca', nome: 'obrigat\u00f3rio' } });
    expect(errosDeCampo(e)).toEqual({ senha: 'fraca', nome: 'obrigat\u00f3rio' });
  });

  it('traduz falta de conex\u00e3o e timeout', () => {
    expect(mensagemDeErro(new AxiosError('Network Error', 'ERR_NETWORK'))).toMatch(/conectar ao servidor/);
    expect(mensagemDeErro(new AxiosError('timeout', 'ECONNABORTED'))).toMatch(/demorou/);
  });

  it('tem texto padr\u00e3o para 403, 404 e 500 sem corpo', () => {
    expect(mensagemDeErro(erroApi(403))).toMatch(/permiss\u00e3o/);
    expect(mensagemDeErro(erroApi(404))).toMatch(/n\u00e3o encontrado/);
    expect(mensagemDeErro(erroApi(500))).toMatch(/Erro interno/);
  });

  it('n\u00e3o quebra com erros que n\u00e3o v\u00eam do Axios', () => {
    expect(mensagemDeErro(new Error('x'))).toMatch(/Algo deu errado/);
    expect(codigoDeErro(new Error('x'))).toBeUndefined();
    expect(errosDeCampo('x')).toEqual({});
  });
});

describe('utilit\u00e1rios de formata\u00e7\u00e3o', () => {
  it('l\u00ea o nome do arquivo do Content-Disposition (inclusive UTF-8)', () => {
    expect(nomeDoCabecalho('attachment; filename="ferias-2026-12.xlsx"', 'x')).toBe('ferias-2026-12.xlsx');
    expect(nomeDoCabecalho("attachment; filename*=UTF-8''f%C3%A9rias.pdf", 'x')).toBe('f\u00e9rias.pdf');
    expect(nomeDoCabecalho(undefined, 'padrao.ics')).toBe('padrao.ics');
  });

  it('gera iniciais e plurais', () => {
    expect(iniciais('Ana Souza')).toBe('AS');
    expect(iniciais('  maria  ')).toBe('M');
    expect(iniciais('Ana Maria de Souza')).toBe('AS');
    expect(iniciais('')).toBe('?');
    expect(plural(1, 'dia', 'dias')).toBe('1 dia');
    expect(plural(10, 'dia', 'dias')).toBe('10 dias');
  });
});