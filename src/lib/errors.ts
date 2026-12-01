import { isAxiosError } from 'axios';
import type { ProblemaApi } from '../types';

function problema(erro: unknown): ProblemaApi | undefined {
  if (isAxiosError(erro) && erro.response && typeof erro.response.data === 'object' && erro.response.data) {
    return erro.response.data as ProblemaApi;
  }
  return undefined;
}

/** Texto pronto para o usuário, vindo da API quando existir. */
export function mensagemDeErro(erro: unknown): string {
  if (isAxiosError(erro)) {
    if (!erro.response) {
      return erro.code === 'ECONNABORTED'
        ? 'O servidor demorou demais para responder. Tente novamente.'
        : 'Não foi possível conectar ao servidor. Verifique sua conexão e tente de novo.';
    }
    const detalhe = problema(erro)?.detail;
    if (detalhe) return detalhe;
    if (erro.response.status === 403) return 'Você não tem permissão para executar esta ação.';
    if (erro.response.status === 404) return 'Registro não encontrado.';
    if (erro.response.status >= 500) return 'Erro interno no servidor. Tente novamente em instantes.';
  }
  return 'Algo deu errado. Tente novamente.';
}

/** Código estável da regra de negócio (ex.: LIMITE_SETOR_ATINGIDO). */
export function codigoDeErro(erro: unknown): string | undefined {
  return problema(erro)?.codigo;
}

/** Erros por campo (validação), para pintar o formulário. */
export function errosDeCampo(erro: unknown): Record<string, string> {
  return problema(erro)?.erros ?? {};
}

export function statusDeErro(erro: unknown): number | undefined {
  return isAxiosError(erro) ? erro.response?.status : undefined;
}