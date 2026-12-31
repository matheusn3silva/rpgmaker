import { Marked, type Token } from 'marked'
import DOMPurify from 'dompurify'

/**
 * Markdown do jeito de quem escreve (ou cola do Word), não de quem programa:
 *
 * - **Enter = parágrafo novo.** No Markdown padrão, linhas seguidas viram um parágrafo só, e
 *   uma história colada do Word (um Enter por parágrafo) ficava toda grudada.
 * - **`---` é sempre uma linha divisória.** No padrão, logo abaixo de um texto ele transforma
 *   o parágrafo inteiro em título (títulos continuam com `#`).
 */
const markdown = new Marked({
  breaks: true,
  tokenizer: { lheading: () => undefined },
  renderer: {
    paragraph({ tokens }) {
      return splitLines(tokens)
        .map((line) => `<p>${this.parser.parseInline(line)}</p>\n`)
        .join('')
    },
  },
})

/** Separa o conteúdo de um parágrafo nas quebras de linha (sem as linhas vazias). */
function splitLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]]
  for (const token of tokens) {
    if (token.type === 'br') lines.push([])
    else lines[lines.length - 1]!.push(token)
  }
  return lines.filter((line) => line.length > 0)
}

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

  const html = markdown.parse(source, { async: false })
  return DOMPurify.sanitize(html)
}

// Links para fora do app (ex.: as regras oficiais de um sistema) abrem em outra aba, sem
// dar ao site aberto acesso à página do app (`noopener`) nem mandar de onde veio.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && /^https?:\/\//i.test(node.getAttribute('href') ?? '')) {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

/**
 * Trecho em texto puro de um Markdown (para prévias curtas, como no card da lista).
 * Tira os títulos e as marcações (*, _, >, `, links) e junta as linhas.
 */
export function markdownExcerpt(source: string | null | undefined, maxLength = 160): string {
  if (!source) return ''
  const plain = source
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // imagens
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links → só o texto
    .replace(/<[^>]*>/g, '') // HTML embutido
    .replace(/^\s{0,3}#{1,6}\s.*$/gm, '') // títulos saem (no resumo só interessa o texto)
    .replace(/^\s{0,3}(>|[-*+]|\d+\.)\s+/gm, '') // citações e listas
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > maxLength ? `${plain.slice(0, maxLength - 1).trimEnd()}…` : plain
}
