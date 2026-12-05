import { groupTokenIdsByTable } from './characters.service'

describe('groupTokenIdsByTable', () => {
  it('agrupa as peças por mesa (um aviso por mesa)', () => {
    const grouped = groupTokenIdsByTable([
      { id: 1, tableId: 10 },
      { id: 2, tableId: 20 },
      { id: 3, tableId: 10 },
    ])
    expect([...grouped]).toEqual([
      [10, [1, 3]],
      [20, [2]],
    ])
  })

  it('sem peças, nenhum aviso', () => {
    expect(groupTokenIdsByTable([]).size).toBe(0)
  })
})
