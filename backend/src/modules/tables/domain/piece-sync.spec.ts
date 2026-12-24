import { hpWithinMax, renamedPiece } from './piece-sync'

describe('peças de criaturas e NPCs seguem a ficha salva', () => {
  it('o nome acompanha, com o número das cópias', () => {
    expect(renamedPiece('Lobo', 'Lobo', 'Lobisomem')).toBe('Lobisomem')
    expect(renamedPiece('Lobo 2', 'Lobo', 'Lobisomem')).toBe('Lobisomem 2')
    expect(renamedPiece('Lobo 12', 'Lobo', 'Lobisomem')).toBe('Lobisomem 12')
  })

  it('peça com outro nome fica como está', () => {
    expect(renamedPiece('Lobo Alfa', 'Lobo', 'Lobisomem')).toBe('Lobo Alfa')
    expect(renamedPiece('Corvo', 'Lobo', 'Lobisomem')).toBe('Corvo')
    expect(renamedPiece('Lobo', 'Lobo', 'Lobo')).toBe('Lobo')
  })

  it('o nome novo respeita o tamanho máximo', () => {
    expect(renamedPiece('Lobo 3', 'Lobo', 'x'.repeat(60))).toHaveLength(50)
  })

  it('a Vida atual não passa do novo máximo; cheia continua cheia', () => {
    expect(hpWithinMax(18, 12)).toBe(12)
    expect(hpWithinMax(5, 12)).toBe(5)
    expect(hpWithinMax(null, 12)).toBeNull()
  })
})
