/** Salva um Blob no computador do usuário. */
export function salvarArquivo(conteudo: Blob, nome: string) {
  const url = URL.createObjectURL(conteudo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Lê o filename de um Content-Disposition (aceita filename*=UTF-8''...). */
export function nomeDoCabecalho(cabecalho: string | undefined, padrao: string): string {
  if (!cabecalho) return padrao;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(cabecalho);
  if (utf8?.[1]) return decodeURIComponent(utf8[1]);
  const simples = /filename="?([^";]+)"?/i.exec(cabecalho);
  return simples?.[1] ?? padrao;
}