import { hashEmailToken, newEmailToken } from './email-token'

describe('códigos dos links de e-mail', () => {
  it('o banco guarda o hash, nunca o código', () => {
    const { token, hash } = newEmailToken()
    expect(token).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toBe(token)
    expect(hashEmailToken(token)).toBe(hash)
  })

  it('cada código é diferente', () => {
    expect(newEmailToken().token).not.toBe(newEmailToken().token)
  })

  it('hash conhecido (SHA-256)', () => {
    expect(hashEmailToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})
