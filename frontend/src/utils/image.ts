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
