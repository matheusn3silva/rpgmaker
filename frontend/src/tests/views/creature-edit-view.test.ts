/**
 * Tela da criatura (bestiário). Bug de produção de 2026-12-24: "Nova criatura" e abrir uma
 * criatura ficavam carregando para sempre. O watch dos Pulsos devolvia uma lista nova a cada
 * leitura e trocava o formulário inteiro, então disparava a si mesmo sem parar (em
 * desenvolvimento o Vue corta em 100 voltas com "Maximum recursive updates"; na produção, trava).
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { emptyCreatureForm } from '@/domain/bestiary'
import type { Creature } from '@/types/creature.types'

const creature: Creature = {
  ...emptyCreatureForm('CHEFE'),
  id: 7,
  name: 'Lobo da Neblina',
  maxHp: 30,
  dexterity: 12,
  notes: '',
  imageUrl: null,
  world: null,
  onBoard: 0,
  pulses: 3,
  emberPulses: 2,
  abilities: [{ name: 'Uivo', hit: null, effect: 'Assusta', cost: 3, upgradeCost: 2, upgrade: 'Assusta todos' }],
}
const update = vi.fn((_id: number, _input: unknown) => Promise.resolve({ data: creature }))

vi.mock('@/api/worlds.api', () => ({ worldsApi: { list: vi.fn(() => Promise.resolve({ data: [] })) } }))
vi.mock('@/api/creatures.api', () => ({ creaturesApi: { get: vi.fn(() => Promise.resolve({ data: creature })), update: (id: number, input: unknown) => update(id, input) } }))

const { default: CreatureEditView } = await import('@/views/bestiary/CreatureEditView.vue')

const Empty = { template: '<div />' }
async function openAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/bestiary', name: 'bestiary', component: Empty },
      { path: '/bestiary/new', name: 'creature-new', component: CreatureEditView },
      { path: '/bestiary/:id', name: 'creature-edit', component: CreatureEditView },
    ],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(CreatureEditView, {
    global: { plugins: [router], stubs: { AppLayout: { template: '<div><slot /></div>' } } },
  })
  await flushPromises()
  return wrapper
}

let warn: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  setActivePinia(createPinia())
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => warn.mockRestore())

/** O Vue avisa (e, em desenvolvimento, desiste) quando um efeito dispara a si mesmo. */
const recursion = () => warn.mock.calls.some((args: unknown[]) => args.some((a: unknown) => String(a).includes('Unhandled error') || String(a).includes('recursive')))

describe('CreatureEditView', () => {
  test('"Nova criatura" abre o formulário, sem laço', async () => {
    const wrapper = await openAt('/bestiary/new')
    expect(recursion()).toBe(false)
    expect(wrapper.find('form').exists()).toBe(true)
    expect(wrapper.text()).toContain('Criar criatura')
  })

  test('abrir uma criatura salva mostra a ficha, sem laço', async () => {
    const wrapper = await openAt('/bestiary/7')
    expect(recursion()).toBe(false)
    expect(wrapper.text()).not.toContain('Abrindo a criatura')
    expect((wrapper.get('input[type="text"]').element as HTMLInputElement).value).toBe('Lobo da Neblina')
  })

  test('menos Pulsos: o custo da habilidade volta para dentro da faixa (o watch continua valendo)', async () => {
    const wrapper = await openAt('/bestiary/7')
    const pulses = wrapper.findAll('select').find((s) => s.findAll('option').some((o) => o.text() === '2 usos'))!
    await pulses.setValue('2')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(recursion()).toBe(false)
    const saved = update.mock.calls[update.mock.calls.length - 1]![1] as { pulses: number; abilities: { cost: number }[] }
    expect(saved.pulses).toBe(2)
    expect(saved.abilities[0]!.cost).toBe(2)
  })
})
