import {
  applyDamage,
  applyHealing,
  effectModifiers,
  EFFECT_LIMITS,
  endOfTurn,
  startOfTurn,
  tickMessage,
  modifiedMax,
  normalizeEffect,
  skipTurnEffect,
  EFFECT_ICONS,
  readEffects,
  storedAfterMaxChange,
  testEffectNames,
  testModeWithEffects,
  type TokenEffect,
} from './token-effects'

const effect = (over: Partial<TokenEffect> = {}): TokenEffect => ({ id: 'a1', name: 'Bênção', kind: 'BUFF', icon: null, maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: null, skipTurn: false, ...over })

describe('applyDamage (escudo absorve primeiro)', () => {
  it('sem escudo, tira da Vida', () => {
    expect(applyDamage({ hp: 10, shield: 0 }, 4)).toEqual({ hp: 6, shield: 0, absorbed: 0, lost: 4 })
  })

  it('o escudo absorve tudo o que puder', () => {
    expect(applyDamage({ hp: 10, shield: 5 }, 3)).toEqual({ hp: 10, shield: 2, absorbed: 3, lost: 0 })
  })

  it('o que passa do escudo sai da Vida', () => {
    expect(applyDamage({ hp: 10, shield: 5 }, 8)).toEqual({ hp: 7, shield: 0, absorbed: 5, lost: 3 })
  })

  it('a Vida não fica negativa', () => {
    expect(applyDamage({ hp: 3, shield: 0 }, 50)).toMatchObject({ hp: 0, lost: 3 })
  })

  it('dano negativo ou quebrado não cura', () => {
    expect(applyDamage({ hp: 3, shield: 1 }, -5)).toMatchObject({ hp: 3, shield: 1 })
    expect(applyDamage({ hp: 3, shield: 0 }, 1.6)).toMatchObject({ hp: 1 })
  })
})

describe('applyHealing', () => {
  it('soma até o máximo', () => {
    expect(applyHealing(4, 10, 3)).toBe(7)
    expect(applyHealing(8, 10, 9)).toBe(10)
  })

  it('não tira Vida com número negativo', () => {
    expect(applyHealing(4, 10, -3)).toBe(4)
  })
})

describe('modificadores dos efeitos', () => {
  it('somam a Vida e a Centelha máximas de todos os efeitos', () => {
    expect(effectModifiers([effect({ maxHp: 5 }), effect({ maxHp: -2, maxSpark: 3 })])).toEqual({ maxHp: 3, maxSpark: 3 })
    expect(effectModifiers([])).toEqual({ maxHp: 0, maxSpark: 0 })
  })

  it('o máximo nunca fica negativo', () => {
    expect(modifiedMax(10, 5)).toBe(15)
    expect(modifiedMax(10, -30)).toBe(0)
  })
})

describe('storedAfterMaxChange (valor atual quando o máximo muda)', () => {
  it('cheio (`null`) continua cheio', () => {
    expect(storedAfterMaxChange(null, 10, 15)).toBeNull()
    expect(storedAfterMaxChange(null, 10, 5)).toBeNull()
  })

  it('máximo maior: o atual sobe junto', () => {
    expect(storedAfterMaxChange(6, 10, 15)).toBe(11)
  })

  it('máximo menor: o atual só não passa do novo máximo', () => {
    expect(storedAfterMaxChange(6, 10, 8)).toBe(6)
    expect(storedAfterMaxChange(9, 10, 5)).toBe(5)
  })
})

describe('testModeWithEffects (vantagem e desvantagem se anulam)', () => {
  it('sem efeitos, vale o escolhido', () => {
    expect(testModeWithEffects('NORMAL', [])).toBe('NORMAL')
    expect(testModeWithEffects('VANTAGEM', [])).toBe('VANTAGEM')
  })

  it('o efeito dá vantagem ou desvantagem', () => {
    expect(testModeWithEffects('NORMAL', [effect({ test: 'VANTAGEM' })])).toBe('VANTAGEM')
    expect(testModeWithEffects('NORMAL', [effect({ test: 'DESVANTAGEM' })])).toBe('DESVANTAGEM')
  })

  it('vantagem com desvantagem = normal, venham de onde vierem', () => {
    expect(testModeWithEffects('VANTAGEM', [effect({ test: 'DESVANTAGEM' })])).toBe('NORMAL')
    expect(testModeWithEffects('NORMAL', [effect({ test: 'VANTAGEM' }), effect({ test: 'DESVANTAGEM' })])).toBe('NORMAL')
  })

  it('várias fontes iguais não somam (continua um dado a mais)', () => {
    expect(testModeWithEffects('DESVANTAGEM', [effect({ test: 'DESVANTAGEM' })])).toBe('DESVANTAGEM')
  })

  it('lista os nomes dos efeitos que mexem nos testes', () => {
    expect(testEffectNames([effect({ name: 'Cego', test: 'DESVANTAGEM' }), effect({ name: 'Escudo da Fé' })])).toEqual(['Cego'])
  })
})

describe('perde a vez', () => {
  it('guarda só um sim de verdade (efeitos antigos não perdem a vez)', () => {
    const base = { name: 'Atordoado', kind: 'DEBUFF' as const, maxHp: 0, maxSpark: 0, test: null }
    expect(normalizeEffect('x1', { ...base, skipTurn: true }).skipTurn).toBe(true)
    expect(normalizeEffect('x1', { ...base, skipTurn: 'sim' as never }).skipTurn).toBe(false)
    expect(normalizeEffect('x1', base).skipTurn).toBe(false)
    expect(readEffects([{ id: 'c', name: 'Caído', kind: 'DEBUFF' }])[0]!.skipTurn).toBe(false)
  })

  it('diz qual efeito tira a vez (o primeiro)', () => {
    expect(skipTurnEffect([effect(), effect({ name: 'Atordoado', skipTurn: true }), effect({ name: 'Congelado', skipTurn: true })])).toBe('Atordoado')
    expect(skipTurnEffect([effect()])).toBeNull()
    expect(skipTurnEffect([])).toBeNull()
  })

  it('o turno pulado conta na duração', () => {
    const { effects, expired } = endOfTurn([effect({ name: 'Atordoado', skipTurn: true, turns: 1 })])
    expect(effects).toEqual([])
    expect(expired).toEqual(['Atordoado'])
  })
})

describe('normalizeEffect e readEffects', () => {
  it('apara o nome e limita os números', () => {
    const e = normalizeEffect('x1', { name: '  Fúria  ', kind: 'BUFF', maxHp: 5000, maxSpark: -5000, test: 'VANTAGEM' })
    expect(e).toEqual({ id: 'x1', name: 'Fúria', kind: 'BUFF', icon: null, maxHp: EFFECT_LIMITS.modifier, maxSpark: -EFFECT_LIMITS.modifier, test: 'VANTAGEM', perTurn: 0, turns: null, skipTurn: false })
  })

  it('guarda o ícone da lista; ícone desconhecido vira nenhum (a bolinha mostra a inicial)', () => {
    const base = { name: 'Sangrando', kind: 'DEBUFF' as const, maxHp: 0, maxSpark: 0, test: null }
    expect(normalizeEffect('x1', { ...base, icon: 'bleed' }).icon).toBe('bleed')
    expect(normalizeEffect('x1', { ...base, icon: 'bomba' as never }).icon).toBeNull()
    expect(normalizeEffect('x1', base).icon).toBeNull()
    expect(EFFECT_ICONS).toHaveLength(new Set(EFFECT_ICONS).size)
  })

  it('tipo ou teste desconhecidos viram ruim / nenhum', () => {
    const e = normalizeEffect('x1', { name: 'X', kind: 'OUTRO' as never, maxHp: 0, maxSpark: 0, test: 'TALVEZ' as never })
    expect(e).toMatchObject({ kind: 'DEBUFF', test: null })
  })

  it('lê do banco só o que tem id e nome', () => {
    expect(readEffects([effect(), { id: 'b', name: '' }, { name: 'sem id' }, null, 'x'])).toEqual([effect()])
    expect(readEffects({ nada: true })).toEqual([])
  })

  it('números faltando viram 0', () => {
    expect(readEffects([{ id: 'c', name: 'Caído', kind: 'DEBUFF' }])).toEqual([{ id: 'c', name: 'Caído', kind: 'DEBUFF', icon: null, maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: null, skipTurn: false }])
  })
})

describe('efeitos por turno (início do turno do alvo)', () => {
  const bleed = effect({ id: 'b', name: 'Sangrando', kind: 'DEBUFF', perTurn: -3, turns: 2 })
  const regen = effect({ id: 'r', name: 'Regenerando', perTurn: 2 })

  it('normaliza dano/cura por turno e a duração', () => {
    expect(normalizeEffect('x', { name: 'Veneno', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null, perTurn: -5000, turns: 0 })).toMatchObject({
      perTurn: -EFFECT_LIMITS.perTurn,
      turns: 1,
    })
    expect(normalizeEffect('x', { name: 'Veneno', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null, turns: 500 }).turns).toBe(EFFECT_LIMITS.turns)
    expect(normalizeEffect('x', { name: 'Veneno', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null })).toMatchObject({ perTurn: 0, turns: null })
  })

  it('o dano passa pelo escudo; a cura não passa do máximo; em ordem', () => {
    expect(startOfTurn({ hp: 8, shield: 1, maxHp: 10, dead: false }, [bleed, regen])).toEqual({
      hp: 8,
      shield: 0,
      ticks: [
        { name: 'Sangrando', amount: -3 },
        { name: 'Regenerando', amount: 2 },
      ],
    })
    expect(startOfTurn({ hp: 9, shield: 0, maxHp: 10, dead: false }, [regen]).hp).toBe(10)
  })

  it('efeito sem dano/cura por turno e peça morta não fazem nada', () => {
    expect(startOfTurn({ hp: 5, shield: 0, maxHp: 10, dead: false }, [effect()]).ticks).toEqual([])
    expect(startOfTurn({ hp: 0, shield: 0, maxHp: 10, dead: true }, [regen])).toEqual({ hp: 0, shield: 0, ticks: [] })
  })

  it('no fim do turno a duração cai; quem chega a 0 acaba; sem duração fica', () => {
    const first = endOfTurn([bleed, regen])
    expect(first.effects).toEqual([{ ...bleed, turns: 1 }, regen])
    expect(first.expired).toEqual([])
    const second = endOfTurn(first.effects)
    expect(second.effects).toEqual([regen])
    expect(second.expired).toEqual(['Sangrando'])
  })

  it('mensagem do chat (sem números quando a Vida é segredo)', () => {
    const ticks = [
      { name: 'Sangrando', amount: -3 },
      { name: 'Regenerando', amount: 2 },
    ]
    expect(tickMessage('Iris', ticks, true)).toBe('Iris: Sangrando, 3 de dano; Regenerando, 2 de cura.')
    expect(tickMessage('Lobo', ticks, false)).toBe('Lobo: Sangrando; Regenerando.')
    expect(tickMessage('Lobo', [], true)).toBeNull()
  })
})
