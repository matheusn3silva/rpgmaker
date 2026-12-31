import { HISTORY_SUMMARY_MAX, historySummary } from './history'

describe('historySummary', () => {
  it('manda só o começo de uma história longa', () => {
    const history = 'Nasci em Lensy.\n'.repeat(10_000)
    const summary = historySummary(history)
    expect(summary).toHaveLength(HISTORY_SUMMARY_MAX)
    expect(history.startsWith(summary!)).toBe(true)
  })

  it('história curta vai inteira; sem história, null', () => {
    expect(historySummary('# Origem\nNasci no Terreno.')).toBe('# Origem\nNasci no Terreno.')
    expect(historySummary(null)).toBeNull()
  })
})
