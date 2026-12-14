import { describe, expect, it } from 'vitest'
import { formatInviteCode, initialOf, inviteLink, memberCountLabel, onlinePresence, parseInviteInput, TABLE_ROLES } from '@/domain/table'

describe('formatInviteCode', () => {
  it('separa o código de 8 em dois blocos', () => {
    expect(formatInviteCode('K7PX2QMA')).toBe('K7PX-2QMA')
  })

  it('normaliza minúsculas e hífens antes de formatar', () => {
    expect(formatInviteCode('k7px-2qma')).toBe('K7PX-2QMA')
  })

  it('deixa códigos de outro tamanho como estão (em maiúsculas)', () => {
    expect(formatInviteCode('abc12')).toBe('ABC12')
  })
})

describe('inviteLink', () => {
  it('monta o link de convite a partir da origem', () => {
    expect(inviteLink('K7PX2QMA', 'https://rpgmaker.net.br')).toBe('https://rpgmaker.net.br/join/K7PX2QMA')
  })

  it('não duplica a barra final da origem', () => {
    expect(inviteLink('K7PX2QMA', 'http://localhost:5173/')).toBe('http://localhost:5173/join/K7PX2QMA')
  })
})

describe('parseInviteInput', () => {
  it('aceita o código puro, com hífen, espaços e minúsculas', () => {
    expect(parseInviteInput('  k7px-2qma ')).toBe('K7PX2QMA')
  })

  it('extrai o código de um link colado', () => {
    expect(parseInviteInput('https://rpgmaker.net.br/join/K7PX2QMA')).toBe('K7PX2QMA')
    expect(parseInviteInput('http://localhost:5173/join/k7px-2qma?x=1')).toBe('K7PX2QMA')
  })

  it('recusa entradas vazias ou curtas demais', () => {
    expect(parseInviteInput('')).toBeNull()
    expect(parseInviteInput('  -- ')).toBeNull()
    expect(parseInviteInput('ab')).toBeNull()
  })

  it('recusa entradas longas demais', () => {
    expect(parseInviteInput('A'.repeat(17))).toBeNull()
  })
})

describe('rótulos', () => {
  it('nomeia os papéis em PT-BR', () => {
    expect(TABLE_ROLES.MESTRE.label).toBe('Mestre')
    expect(TABLE_ROLES.JOGADOR.label).toBe('Jogador')
  })

  it('pluraliza o número de membros', () => {
    expect(memberCountLabel(1)).toBe('1 membro')
    expect(memberCountLabel(4)).toBe('4 membros')
  })
})

describe('quem está na mesa agora (barra de cima)', () => {
  const members = [
    { userId: 2, name: 'Bruno', role: 'JOGADOR' as const },
    { userId: 1, name: 'Ana', role: 'MESTRE' as const },
    { userId: 3, name: 'Caio', role: 'JOGADOR' as const },
    { userId: 4, name: 'Duda', role: 'JOGADOR' as const },
    { userId: 5, name: 'Eva', role: 'JOGADOR' as const },
    { userId: 6, name: 'Fábio', role: 'JOGADOR' as const },
  ]

  it('só quem está online, com o Mestre primeiro e na ordem da mesa', () => {
    const { shown, extra, total } = onlinePresence(members, [3, 1, 2])
    expect(shown.map((m) => m.name)).toEqual(['Ana', 'Bruno', 'Caio'])
    expect(extra).toBe(0)
    expect(total).toBe(3)
  })

  it('até 4 bolinhas; o resto vira "+N"', () => {
    const { shown, extra, total } = onlinePresence(members, [1, 2, 3, 4, 5, 6])
    expect(shown).toHaveLength(4)
    expect(extra).toBe(2)
    expect(total).toBe(6)
  })

  it('ninguém online (ainda conectando)', () => {
    expect(onlinePresence(members, [])).toEqual({ shown: [], extra: 0, total: 0 })
  })

  it('inicial do nome', () => {
    expect(initialOf('  ana')).toBe('A')
    expect(initialOf('Érico')).toBe('É')
    expect(initialOf('')).toBe('?')
  })
})
