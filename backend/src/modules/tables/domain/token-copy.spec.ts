import { nextCopyName } from './token-copy'

describe('nextCopyName', () => {
  it('a primeira cópia vira "2"', () => {
    expect(nextCopyName('Lobo', ['Lobo'])).toBe('Lobo 2')
    expect(nextCopyName('Iris', [])).toBe('Iris 2')
  })

  it('segue do maior número que já existe', () => {
    expect(nextCopyName('Lobo', ['Lobo', 'Lobo 2', 'Lobo 5'])).toBe('Lobo 6')
  })

  it('copiar "Lobo 2" também gera o próximo (não "Lobo 2 2")', () => {
    expect(nextCopyName('Lobo 2', ['Lobo', 'Lobo 2'])).toBe('Lobo 3')
  })

  it('não confunde nomes parecidos e ignora maiúsculas', () => {
    expect(nextCopyName('Lobo', ['Lobo Cinzento', 'LOBO 3'])).toBe('Lobo 4')
  })

  it('respeita o tamanho máximo do nome', () => {
    expect(nextCopyName('x'.repeat(50), []).length).toBe(50)
  })
})
