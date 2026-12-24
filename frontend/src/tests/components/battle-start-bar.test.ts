import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import BattleStartBar from '@/components/table/BattleStartBar.vue'

describe('BattleStartBar', () => {
  test('conta quem entra, rola a iniciativa e cancela', async () => {
    const bar = mount(BattleStartBar, { props: { count: 3 } })
    expect(bar.get('[data-testid="battle-start-count"]').text()).toBe('3 peças escolhidas')
    await bar.get('[data-testid="battle-start-confirm"]').trigger('click')
    expect(bar.emitted('confirm')).toHaveLength(1)
    await bar.get('[data-testid="battle-start-cancel"]').trigger('click')
    expect(bar.emitted('cancel')).toHaveLength(1)
  })

  test('sem ninguém escolhido (ou esperando o servidor), não começa', async () => {
    expect(mount(BattleStartBar, { props: { count: 0 } }).get('[data-testid="battle-start-confirm"]').attributes('disabled')).toBeDefined()
    expect(mount(BattleStartBar, { props: { count: 2, busy: true } }).get('[data-testid="battle-start-confirm"]').attributes('disabled')).toBeDefined()
  })
})
