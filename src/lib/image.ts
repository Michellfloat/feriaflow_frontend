const LIMITE_CARACTERES = 250_000; // abaixo do limite do servidor (300 mil)
const TIPOS = ['image/png', 'image/jpeg', 'image/webp'];

export class ImagemInvalidaError extends Error {}

/** Recorta ao centro em quadrado e reduz para `lado` px, devolvendo uma data URI leve (webp/jpeg). */
export async function prepararFoto(arquivo: File, lado = 256): Promise<string> {
  if (!TIPOS.includes(arquivo.type)) {
    throw new ImagemInvalidaError('Use uma imagem PNG, JPEG ou WebP.');
  }
  if (arquivo.size > 8 * 1024 * 1024) {
    throw new ImagemInvalidaError('A imagem é grande demais (máximo 8 MB).');
  }
  const bitmap = await createImageBitmap(arquivo);
  const menor = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = lado;
  canvas.height = lado;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImagemInvalidaError('Seu navegador não conseguiu processar a imagem.');
  ctx.drawImage(bitmap, (bitmap.width - menor) / 2, (bitmap.height - menor) / 2, menor, menor, 0, 0, lado, lado);
  bitmap.close();

  for (const qualidade of [0.85, 0.7, 0.55]) {
    for (const tipo of ['image/webp', 'image/jpeg']) {
      const uri = canvas.toDataURL(tipo, qualidade);
      if (uri.startsWith(`data:${tipo}`) && uri.length <= LIMITE_CARACTERES) return uri;
    }
  }
  throw new ImagemInvalidaError('Não foi possível reduzir a imagem o bastante. Escolha outra foto.');
}