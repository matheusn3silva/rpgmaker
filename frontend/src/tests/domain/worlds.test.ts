import { describe, expect, it } from 'vitest'
import {
  emptyWorldForm,
  filterByWorld,
  groupWorlds,
  tableCountLabel,
  validateWorldForm,
  worldFilterOptions,
  worldIdPayload,
  worldOptions,
  worldPayload,
} from '@/domain/worlds'
import type { WorldSummary } from '@/types/world.types'

const world = (id: number, name: string, isMine: boolean): WorldSummary => ({
  id,
  name,
  description: '',
  isMine,
  ownerName: isMine ? null : 'Bia',
  tableCount: 0,
  updatedAt: '2026-12-06T00:00:00Z',
})

describe('formulário do mundo', () => {
  it('pede o nome e respeita os limites', () => {
    expect(validateWorldForm(emptyWorldForm())).toEqual({ name: 'Dê um nome ao mundo' })
    expect(validateWorldForm({ name: 'x'.repeat(61), description: 'y'.repeat(301), lore: 'z'.repeat(20_001) })).toEqual({
      name: 'O nome deve ter no máximo 60 caracteres',
      description: 'A descrição deve ter no máximo 300 caracteres',
      lore: 'O livro do mundo deve ter no máximo 20000 caracteres',
    })
    expect(validateWorldForm({ name: 'Terra', description: '', lore: '' })).toEqual({})
  })

  it('o payload tira os espaços do nome e da descrição (o livro fica como está)', () => {
    expect(worldPayload({ name: '  Terra ', description: ' Brasil ', lore: '# A\n' })).toEqual({ name: 'Terra', description: 'Brasil', lore: '# A\n' })
  })
})

describe('lista de mundos', () => {
  it('separa os seus dos das mesas onde você joga', () => {
    const groups = groupWorlds([world(1, 'A', true), world(2, 'B', false)])
    expect(groups.mine.map((w) => w.id)).toEqual([1])
    expect(groups.playing.map((w) => w.id)).toEqual([2])
  })

  it('conta as mesas', () => {
    expect(tableCountLabel(0)).toBe('Nenhuma mesa')
    expect(tableCountLabel(1)).toBe('1 mesa')
    expect(tableCountLabel(3)).toBe('3 mesas')
  })
})

describe('mundo da mesa', () => {
  it('"Sem mundo" e os mundos do Mestre; o atual aparece mesmo fora da lista', () => {
    const list = [world(1, 'Terra', true), world(2, 'Da Bia', false)]
    expect(worldOptions(list)).toEqual([
      { value: 0, label: 'Sem mundo' },
      { value: 1, label: 'Terra' },
    ])
    expect(worldOptions(list, { id: 9, name: 'Antigo' }).map((o) => o.value)).toEqual([0, 9, 1])
    expect(worldIdPayload(0)).toBeNull()
    expect(worldIdPayload(4)).toBe(4)
  })
})

describe('filtro das mesas por mundo', () => {
  const tables = [
    { id: 1, world: { id: 2, name: 'Terra' } },
    { id: 2, world: null },
    { id: 3, world: { id: 1, name: 'Ártico' } },
  ]

  it('só aparece quando alguma mesa tem mundo', () => {
    expect(worldFilterOptions([{ world: null }])).toEqual([])
    expect(worldFilterOptions(tables).map((o) => o.label)).toEqual(['Todas', 'Ártico', 'Terra', 'Sem mundo'])
  })

  it('filtra por mundo ou sem mundo', () => {
    expect(filterByWorld(tables, 'all').map((t) => t.id)).toEqual([1, 2, 3])
    expect(filterByWorld(tables, 'w2').map((t) => t.id)).toEqual([1])
    expect(filterByWorld(tables, 'none').map((t) => t.id)).toEqual([2])
  })
})
