import { Logger } from '@nestjs/common'
import type { PrismaService } from '../../prisma/prisma.service'
import type { TokenRow } from './board.mapper'
import type { TableEvents } from './realtime/table-events'
import type { TableAccess } from './table-access.service'
import { TableSheetSync } from './table-sheet-sync.service'

const iris = {
  id: 4,
  name: 'Iris',
  level: 2,
  photoUrl: null,
  class: { name: 'Lumen', archetype: 'LUMEN' as const },
  status: { vitality: 20, spark: 6, embers: 3 },
  systemSheet: {},
  system: { baseParts: ['ARQUETIPO', 'ATRIBUTOS', 'PERICIAS', 'HABILIDADES'], lifeField: null, sheetFields: [] },
}

function token(id: number, tableId: number, sceneId: number, clone = false): TokenRow {
  return {
    id, x: 0, y: 0, hp: null, spark: null, embers: null, tableId, ownerId: 7, characterId: 4, name: null, maxHp: null,
    dexterity: 10, createdAt: new Date(), updatedAt: new Date(), character: iris, creatureId: null, creature: null,
    npcId: null, npc: null, pulsesUsed: 0, emberPulsesUsed: 0, sceneId, shield: 0, effects: [], size: 1, dead: false,
    clone, vision: null,
  }
}

function setup(rows: TokenRow[] | Error) {
  const findMany = jest.fn(() => (rows instanceof Error ? Promise.reject(rows) : Promise.resolve(rows)))
  const prisma = { tableToken: { findMany } } as unknown as PrismaService
  const access = { audienceOf: jest.fn((tableId: number, sceneId: number) => Promise.resolve(sceneId === 99 ? { players: [1] } : 'all')) }
  const events = { sheetChanged: jest.fn(), tokenUpdated: jest.fn() }
  const sync = new TableSheetSync(prisma, access as unknown as TableAccess, events as unknown as TableEvents)
  return { sync, findMany, events }
}

describe('TableSheetSync.characterSaved', () => {
  it('avisa a Ficha uma vez por mesa (com fromEditor) e manda as peças de novo, com o público da cena', async () => {
    const { sync, findMany, events } = setup([token(1, 10, 5), token(2, 10, 99, true), token(3, 20, 6)])
    await sync.characterSaved(4, 7, { tokens: true })

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { characterId: 4 } }))
    expect(events.sheetChanged.mock.calls).toEqual([
      [10, 4, 7, true],
      [20, 4, 7, true],
    ])
    expect(events.tokenUpdated).toHaveBeenCalledTimes(3)
    const [tableId, sent, byUserId, audience] = events.tokenUpdated.mock.calls[1]
    expect([tableId, sent.id, sent.name, byUserId, audience]).toEqual([10, 2, 'Iris', 7, { players: [1] }])
    expect(sent.character).toMatchObject({ name: 'Iris', level: 2 })
  })

  it('habilidades: só a Ficha recarrega (elas não aparecem na peça)', async () => {
    const { sync, events } = setup([token(1, 10, 5)])
    await sync.characterSaved(4, 7, { tokens: false })
    expect(events.sheetChanged).toHaveBeenCalledWith(10, 4, 7, true)
    expect(events.tokenUpdated).not.toHaveBeenCalled()
  })

  it('sem peças, nenhum aviso; falhar ao avisar não desfaz o que foi salvo', async () => {
    const none = setup([])
    await none.sync.characterSaved(4, 7, { tokens: true })
    expect(none.events.sheetChanged).not.toHaveBeenCalled()

    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    const broken = setup(new Error('banco fora'))
    await expect(broken.sync.characterSaved(4, 7, { tokens: true })).resolves.toBeUndefined()
    expect(broken.events.sheetChanged).not.toHaveBeenCalled()
  })
})
