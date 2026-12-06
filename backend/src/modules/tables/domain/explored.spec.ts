import { EXPLORED_LIMITS, mergeExplored, readExplored } from './explored'

describe('penumbra: casas já vistas em faixas [y, x0, x1, …]', () => {
  it('junta faixas que se tocam ou se cruzam na mesma linha e ordena', () => {
    expect(mergeExplored([0, 0, 2], [0, 3, 5, 0, 8, 9, -1, 4, 4])).toEqual([-1, 4, 4, 0, 0, 5, 0, 8, 9])
    expect(mergeExplored([1, 0, 9], [1, 2, 3])).toEqual([1, 0, 9])
  })

  it('faixa ao contrário vira certa; lixo sai', () => {
    expect(readExplored([2, 5, 1, 'x', 1, 1, 3.5, 0, 0])).toEqual([2, 1, 5])
    expect(readExplored('nada')).toEqual([])
  })

  it('limite: passou, o novo não é guardado', () => {
    const full = Array.from({ length: EXPLORED_LIMITS.spans }, (_, i) => [i, 0, 0]).flat()
    expect(mergeExplored(full, [0, 0, 0])).toHaveLength(full.length)
    expect(mergeExplored(full, [-1, 0, 0])).toBeNull()
  })
})
