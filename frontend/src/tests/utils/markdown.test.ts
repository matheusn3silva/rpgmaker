// @vitest-environment jsdom
// DOMPurify precisa de um DOM fiel ao navegador; o happy-dom (padrão do projeto)
// não é compatível e faz a sanitização falhar nos testes.
import { describe, test, expect } from 'vitest'
import { markdownExcerpt, renderMarkdown } from '@/utils/markdown'

describe('renderMarkdown', () => {
  test('links para fora do app abrem em outra aba, com noopener', () => {
    const html = renderMarkdown('[Regras](https://www.chaosium.com/cthulhu-quickstart/) e [aba](#topo)')
    expect(html).toContain('href="https://www.chaosium.com/cthulhu-quickstart/" target="_blank" rel="noopener noreferrer"')
    expect(html).toContain('<a href="#topo">aba</a>')
  })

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

describe('markdownExcerpt', () => {
  test('tira títulos e formatação e junta as linhas', () => {
    expect(markdownExcerpt('# Origem\nCresceu nos **telhados** de _Vael_.\n## Fuga\n- fugiu cedo')).toBe(
      'Cresceu nos telhados de Vael. fugiu cedo',
    )
  })

  test('mantém só o texto de links e remove imagens e HTML', () => {
    expect(markdownExcerpt('Veja [o mapa](http://x) ![img](a.png)<b>!</b>')).toBe('Veja o mapa !')
  })

  test('corta textos longos com reticências', () => {
    const excerpt = markdownExcerpt('palavra '.repeat(50), 20)
    expect(excerpt.length).toBeLessThanOrEqual(20)
    expect(excerpt.endsWith('…')).toBe(true)
  })

  test('vazio quando não há história', () => {
    expect(markdownExcerpt(null)).toBe('')
  })
})
