/** Imagens aceitas no upload (iguais às do servidor: `common/uploads/image-upload.options.ts`). */
export const IMAGE_UPLOAD = {
  types: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  accept: 'image/jpeg,image/png,image/webp',
} as const

/** Motivo para recusar a imagem antes de enviar, ou `null` se estiver tudo certo. */
export function imageFileError(file: { type: string; size: number }): string | null {
  if (!(IMAGE_UPLOAD.types as readonly string[]).includes(file.type)) return 'Formato de imagem não suportado. Use JPG, PNG ou WebP.'
  if (file.size > IMAGE_UPLOAD.maxBytes) return 'Imagem muito grande (máximo 5MB). Tente salvar em JPG ou WebP.'
  return null
}

/**
 * Proporção (altura ÷ largura) de uma imagem escolhida pelo usuário, lida no navegador.
 * Devolve 0 se não der para ler (o chamador trata como quadrada).
 */
export function readImageAspect(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    const done = (aspect: number) => {
      URL.revokeObjectURL(url)
      resolve(aspect)
    }
    img.onload = () => done(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0)
    img.onerror = () => done(0)
    img.src = url
  })
}
