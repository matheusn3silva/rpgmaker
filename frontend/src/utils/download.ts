/** Baixa um objeto como arquivo .json (funciona também no navegador do celular). */
export function downloadJson(fileName: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Dá tempo para o navegador começar o download antes de liberar a memória
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
