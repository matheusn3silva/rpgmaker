import { parseRuler } from './ruler'

describe('parseRuler', () => {
  const ruler = { sceneId: 3, from: { x: 0.5, y: 0.5 }, to: { x: 4.5, y: -2.5 } }

  it('aceita uma régua válida e só devolve os campos conhecidos', () => {
    expect(parseRuler({ ruler: { ...ruler, extra: 'x' } })).toEqual(ruler)
  })

  it('null = parou de medir', () => {
    expect(parseRuler({ ruler: null })).toBeNull()
    expect(parseRuler(null)).toBeNull()
  })

  it('arredonda os pontos para centésimos de casa', () => {
    expect(parseRuler({ ruler: { ...ruler, to: { x: 1.23456, y: 2 } } })?.to).toEqual({ x: 1.23, y: 2 })
  })

  it('ignora o que não for uma régua', () => {
    expect(parseRuler(undefined)).toBeUndefined()
    expect(parseRuler('x')).toBeUndefined()
    expect(parseRuler({})).toBeUndefined()
    expect(parseRuler({ ruler: { ...ruler, sceneId: 0 } })).toBeUndefined()
    expect(parseRuler({ ruler: { ...ruler, sceneId: 1.5 } })).toBeUndefined()
    expect(parseRuler({ ruler: { ...ruler, from: { x: '1', y: 2 } } })).toBeUndefined()
    expect(parseRuler({ ruler: { ...ruler, to: { x: Infinity, y: 2 } } })).toBeUndefined()
    expect(parseRuler({ ruler: { ...ruler, to: { x: 99999, y: 2 } } })).toBeUndefined()
  })
})
