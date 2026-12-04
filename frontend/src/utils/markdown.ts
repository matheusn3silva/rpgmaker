import { marked } from 'marked'
import DOMPurify from 'dompurify'

/**
 * Converte Markdown em HTML **seguro** para usar com `v-html`.
 *
 * O `marked` não remove HTML embutido no texto, então algo como
 * `<img src=x onerror=alert(1)>` seria executado no navegador (XSS).
 * O DOMPurify remove scripts, atributos de evento (`onerror`, `onclick`…)
 * e links `javascript:`, mantendo a formatação (títulos, listas, negrito…).
 */
export function renderMarkdown(source: string | null | undefined): string {
  if (!source) return ''

  const html = marked.parse(source, { async: false })
  return DOMPurify.sanitize(html)
}
