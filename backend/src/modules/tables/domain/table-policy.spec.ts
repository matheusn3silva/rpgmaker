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

  it('o Mestre controla qualquer peça; o Jogador só as suas', () => {
    expect(TablePolicy.canControlToken('MESTRE', false)).toBe(true)
    expect(TablePolicy.canControlToken('JOGADOR', true)).toBe(true)
    expect(TablePolicy.canControlToken('JOGADOR', false)).toBe(false)
  })

  it('dano, cura e efeitos: qualquer pessoa da mesa, em qualquer peça (decisão de 2026-12-13)', () => {
    expect(TablePolicy.canAffectToken('MESTRE')).toBe(true)
    expect(TablePolicy.canAffectToken('JOGADOR')).toBe(true)
  })

  it('criaturas e limpar desenhos são do Mestre', () => {
    expect(TablePolicy.canAddCreature('MESTRE')).toBe(true)
    expect(TablePolicy.canAddCreature('JOGADOR')).toBe(false)
    expect(TablePolicy.canClearDrawings('MESTRE')).toBe(true)
    expect(TablePolicy.canClearDrawings('JOGADOR')).toBe(false)
  })

  it('apagar um desenho: o autor ou o Mestre', () => {
    expect(TablePolicy.canEraseDrawing('JOGADOR', true)).toBe(true)
    expect(TablePolicy.canEraseDrawing('JOGADOR', false)).toBe(false)
    expect(TablePolicy.canEraseDrawing('MESTRE', false)).toBe(true)
  })
})
