import { groupMoveConflict } from './group-move'

const tokens = [
  { id: 1, x: 0, y: 0, size: 1 },
  { id: 2, x: 1, y: 0, size: 1 },
  { id: 3, x: 5, y: 5, size: 2 },
]

describe('groupMoveConflict', () => {
  it('a fila anda junto: uma peça entra na casa que a outra do grupo deixou', () => {
    expect(
      groupMoveConflict(
        [
          { id: 1, x: 1, y: 0 },
          { id: 2, x: 2, y: 0 },
        ],
        tokens,
      ),
    ).toBeNull()
  })

  it('bater numa peça que fica parada (inclusive a área de uma peça grande)', () => {
    expect(groupMoveConflict([{ id: 1, x: 6, y: 6 }], tokens)).toBe('Essa casa já está ocupada')
  })

  it('duas peças do grupo na mesma casa', () => {
    expect(
      groupMoveConflict(
        [
          { id: 1, x: 3, y: 3 },
          { id: 2, x: 3, y: 3 },
        ],
        tokens,
      ),
    ).toBe('As peças ficariam uma em cima da outra')
  })

  it('peça repetida ou de outra cena', () => {
    expect(
      groupMoveConflict(
        [
          { id: 1, x: 3, y: 3 },
          { id: 1, x: 4, y: 3 },
        ],
        tokens,
      ),
    ).toBe('A mesma peça apareceu duas vezes')
    expect(groupMoveConflict([{ id: 99, x: 3, y: 3 }], tokens)).toBe('As peças precisam estar na mesma cena')
  })
})
