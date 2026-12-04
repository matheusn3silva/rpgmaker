// @vitest-environment jsdom
// DOMPurify precisa de um DOM fiel ao navegador; o happy-dom (padrão do projeto)
// não é compatível e faz a sanitização falhar nos testes.
import { describe, test, expect } from 'vitest'
import { renderMarkdown } from '@/utils/markdown'

describe('renderMarkdown', () => {
  test('retorna string vazia para null, undefined ou texto vazio', () => {
    expect(renderMarkdown(null)).toBe('')
    expect(renderMarkdown(undefined)).toBe('')
    expect(renderMarkdown('')).toBe('')
  })

  test('mantém a formatação Markdown', () => {
    const html = renderMarkdown('# Origem\n\nNascido em **Valdor**, um *vilarejo*.\n\n- item')

    expect(html).toContain('<h1>Origem</h1>')
    expect(html).toContain('<strong>Valdor</strong>')
    expect(html).toContain('<em>vilarejo</em>')
    expect(html).toContain('<li>item</li>')
  })

  test('remove tags <script>', () => {
    const html = renderMarkdown('Olá <script>alert("xss")</script>')

    expect(html).not.toContain('<script')
    expect(html).not.toContain('alert')
  })

  test('remove atributos de evento como onerror', () => {
    const html = renderMarkdown('<img src="x" onerror="alert(1)">')

    expect(html).not.toContain('onerror')
  })

  test('remove links javascript:', () => {
    const html = renderMarkdown('[clique](javascript:alert(1))')

    expect(html).not.toContain('javascript:')
  })
})
