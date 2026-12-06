import { describe, expect, test } from 'vitest'
import { canShowToAll, namesLabel, playersIn, playersOutside, tablePlayers } from '@/domain/scenes'
import type { TableMember } from '@/types/table.types'

const members: TableMember[] = [
  { userId: 1, name: 'Mestra', role: 'MESTRE', isMe: true },
  { userId: 2, name: 'Ana', role: 'JOGADOR', isMe: false },
  { userId: 3, name: 'Bruno', role: 'JOGADOR', isMe: false },
  { userId: 4, name: 'Caio', role: 'JOGADOR', isMe: false },
]
const players = tablePlayers(members)

describe('cenas (painel do Mestre)', () => {
  test('o Mestre não entra na lista de jogadores', () => {
    expect(players.map((p) => p.name)).toEqual(['Ana', 'Bruno', 'Caio'])
  })

  test('quem está na cena e quem está fora, na ordem da mesa', () => {
    const scene = { playerIds: [4, 2] }
    expect(playersIn(scene, players).map((p) => p.name)).toEqual(['Ana', 'Caio'])
    expect(playersOutside(scene, players).map((p) => p.name)).toEqual(['Bruno'])
  })

  test('"Mostrar a todos": outra cena, ou a principal quando falta alguém', () => {
    expect(canShowToAll({ active: false, playerIds: [] }, 3)).toBe(true)
    expect(canShowToAll({ active: true, playerIds: [2, 3] }, 3)).toBe(true)
    expect(canShowToAll({ active: true, playerIds: [2, 3, 4] }, 3)).toBe(false)
  })

  test('nomes em texto corrido', () => {
    expect(namesLabel([])).toBe('nenhum jogador')
    expect(namesLabel(['Ana'])).toBe('Ana')
    expect(namesLabel(['Ana', 'Bruno'])).toBe('Ana e Bruno')
    expect(namesLabel(['Ana', 'Bruno', 'Caio'])).toBe('Ana, Bruno e Caio')
  })
})
