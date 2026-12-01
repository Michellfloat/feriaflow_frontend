import { api } from '../lib/api';
import { nomeDoCabecalho, salvarArquivo } from '../lib/download';

/** GET autenticado de um arquivo (o token vai no cabeçalho, então não dá para usar um link simples) e salva. */
export async function baixar(url: string, params: Record<string, string | number | undefined>, nomePadrao: string) {
  const resposta = await api.get<Blob>(url, { params, responseType: 'blob' });
  const nome = nomeDoCabecalho(resposta.headers['content-disposition'] as string | undefined, nomePadrao);
  salvarArquivo(resposta.data, nome);
}