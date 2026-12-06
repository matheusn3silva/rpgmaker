import { describe, expect, it } from 'vitest'
import { chatColorOf, chatColors, MASTER_COLOR, PLAYER_COLORS } from '@/domain/chat-colors'

describe('cores do chat', () => {
  const members = [
    { userId: 10, role: 'MESTRE' as const },
    { userId: 20, role: 'JOGADOR' as const },
    { userId: 30, role: 'JOGADOR' as const },
  ]

  it('o Mestre fica em latão; cada jogador tem uma cor diferente, na ordem da mesa', () => {
    const colors = chatColors(members)
    expect(colors.get(10)).toBe(MASTER_COLOR)
    expect(colors.get(20)).toBe(PLAYER_COLORS[0])
    expect(colors.get(30)).toBe(PLAYER_COLORS[1])
  })

  it('só repete a cor depois do 8º jogador', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ userId: i + 1, role: 'JOGADOR' as const }))
    const colors = chatColors(many)
    expect(new Set([...colors.values()].slice(0, 8)).size).toBe(8)
    expect(colors.get(9)).toBe(PLAYER_COLORS[0])
  })

  it('quem saiu da mesa mantém uma cor fixa pelo id', () => {
    const colors = chatColors(members)
    expect(chatColorOf(colors, 99)).toBe(chatColorOf(colors, 99))
    expect(PLAYER_COLORS).toContain(chatColorOf(colors, 99))
  })
})
