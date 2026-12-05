import { generateInviteCode, INVITE_ALPHABET, INVITE_CODE_LENGTH, normalizeInviteCode } from './invite-code'

describe('generateInviteCode', () => {
  it('gera 8 caracteres do alfabeto sem caracteres ambíguos', () => {
    for (let i = 0; i < 50; i++) {
      const code = generateInviteCode()
      expect(code).toHaveLength(INVITE_CODE_LENGTH)
      expect([...code].every((ch) => INVITE_ALPHABET.includes(ch))).toBe(true)
    }
    expect(INVITE_ALPHABET).not.toMatch(/[01OIL]/)
  })

  it('usa a fonte de aleatoriedade recebida', () => {
    expect(generateInviteCode(() => 0)).toBe('AAAAAAAA')
    expect(generateInviteCode((max) => max - 1)).toBe('99999999')
  })
})

describe('normalizeInviteCode', () => {
  it('aceita minúsculas, espaços e hífens', () => {
    expect(normalizeInviteCode(' k7px-2qma ')).toBe('K7PX2QMA')
    expect(normalizeInviteCode('K7PX 2QMA')).toBe('K7PX2QMA')
  })
})
