import { TablePolicy } from './table-policy'

describe('TablePolicy', () => {
  it('só o Mestre gerencia a mesa e vê o convite', () => {
    expect(TablePolicy.canManage('MESTRE')).toBe(true)
    expect(TablePolicy.canManage('JOGADOR')).toBe(false)
    expect(TablePolicy.canSeeInvite('MESTRE')).toBe(true)
    expect(TablePolicy.canSeeInvite('JOGADOR')).toBe(false)
  })

  it('o Jogador pode sair; o Mestre não (ele exclui a mesa)', () => {
    expect(TablePolicy.canLeave('JOGADOR')).toBe(true)
    expect(TablePolicy.canLeave('MESTRE')).toBe(false)
  })
})
