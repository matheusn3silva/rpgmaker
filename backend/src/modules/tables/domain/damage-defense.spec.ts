import { damageAfterDefense, defenseAgainst, isDamageType, isSkillDamageType, NO_DEFENSES } from './damage-defense'

const wolf = { physical: 9, supernatural: 4 }

describe('desconto da Defesa no dano', () => {
  it('cada tipo usa a sua Defesa; Ignora não usa nenhuma', () => {
    expect(defenseAgainst(wolf, 'FISICO')).toBe(9)
    expect(defenseAgainst(wolf, 'SOBRENATURAL')).toBe(4)
    expect(defenseAgainst(wolf, 'IGNORA')).toBeNull()
  })

  it('a cada 3 pontos, 1 de dano a menos (arredonda para baixo)', () => {
    expect(damageAfterDefense(8, wolf, 'FISICO')).toEqual({ amount: 5, blocked: 3 })
    expect(damageAfterDefense(8, wolf, 'SOBRENATURAL')).toEqual({ amount: 7, blocked: 1 })
    expect(damageAfterDefense(8, wolf, 'IGNORA')).toEqual({ amount: 8, blocked: 0 })
  })

  it('o dano nunca fica negativo', () => {
    expect(damageAfterDefense(2, wolf, 'FISICO')).toEqual({ amount: 0, blocked: 2 })
  })

  it('sem Defesa (personagem, criatura avulsa), o dano entra inteiro', () => {
    expect(damageAfterDefense(8, NO_DEFENSES, 'FISICO')).toEqual({ amount: 8, blocked: 0 })
    expect(damageAfterDefense(8, { physical: 2, supernatural: null }, 'FISICO')).toEqual({ amount: 8, blocked: 0 })
  })

  it('reconhece os tipos (a habilidade não ignora a Defesa)', () => {
    expect(isDamageType('IGNORA')).toBe(true)
    expect(isDamageType('fogo')).toBe(false)
    expect(isSkillDamageType('FISICO')).toBe(true)
    expect(isSkillDamageType('IGNORA')).toBe(false)
  })
})
