import { describe, expect, it } from 'vitest'
import { countByKind, emptyNpc, filterByKind, maxSecrets, npcFromUnknown, npcPayload, npcToForm } from '@/domain/npc'
import type { NpcSheet } from '@/types/character.types'

const full = (extra: Partial<NpcSheet> = {}): NpcSheet => ({
  ...emptyNpc('IMPORTANTE'),
  location: ' Porto Velho ',
  secrets: [' Trabalha para a Ordem ', '', 'Matou o irmão'],
  storyRole: ' Informante ',
  connections: [{ name: ' Ordem ', nature: 'líder' }, { name: '', nature: 'sem nome' }],
  hooks: [{ character: 'Iris', hook: ' dívida ' }, { character: '', hook: '' }],
  arc: 'Trai o grupo',
  attacks: [{ name: ' Faca ', damage: '1d4', effect: '' }, { name: '', damage: '1d6', effect: '' }],
  ...extra,
})

describe('ficha de NPC', () => {
  it('começa Secundário, com relação desconhecida e sem combate', () => {
    expect(emptyNpc()).toMatchObject({ importance: 'SECUNDARIO', relation: 'DESCONHECIDA', defense: null, attacks: [], secrets: [] })
  })

  it('Importante: envia sem espaços e sem linhas vazias', () => {
    const payload = npcPayload(full())
    expect(payload).toMatchObject({
      location: 'Porto Velho',
      secrets: ['Trabalha para a Ordem', 'Matou o irmão'],
      storyRole: 'Informante',
      connections: [{ name: 'Ordem', nature: 'líder' }],
      hooks: [{ character: 'Iris', hook: 'dívida' }],
      attacks: [{ name: 'Faca', damage: '1d4', effect: '' }],
    })
  })

  it('Secundário: um segredo só e nada do que é do Importante', () => {
    const payload = npcPayload(full({ importance: 'SECUNDARIO' }))
    expect(payload.secrets).toEqual(['Trabalha para a Ordem'])
    expect(payload).toMatchObject({ storyRole: '', background: '', arc: '', connections: [], hooks: [] })
    expect(maxSecrets('SECUNDARIO')).toBe(1)
    expect(maxSecrets('IMPORTANTE')).toBe(5)
  })

  it('Defesa: vazia fica null; número é arredondado e nunca negativo', () => {
    expect(npcPayload(full({ defense: null })).defense).toBeNull()
    expect(npcPayload(full({ defense: 12.6 })).defense).toBe(13)
    expect(npcPayload(full({ defense: -3 })).defense).toBe(0)
    expect(npcPayload(full({ defense: Number.NaN })).defense).toBeNull()
  })

  it('formulário: cópia independente; ficha ausente vira vazia', () => {
    const saved = full()
    const form = npcToForm(saved)
    form.secrets[0] = 'outro'
    expect(saved.secrets[0]).toBe(' Trabalha para a Ordem ')
    expect(npcToForm(null)).toEqual(emptyNpc())
  })
})

describe('filtro Personagem / NPC', () => {
  const list = [
    { name: 'Iris', kind: 'PERSONAGEM' as const },
    { name: 'Tomé', kind: 'NPC' as const },
    { name: 'Antigo' }, // sem tipo = personagem
  ]

  it('filtra pelo tipo e conta cada um', () => {
    expect(filterByKind(list, 'ALL')).toHaveLength(3)
    expect(filterByKind(list, 'NPC').map((c) => c.name)).toEqual(['Tomé'])
    expect(filterByKind(list, 'PERSONAGEM').map((c) => c.name)).toEqual(['Iris', 'Antigo'])
    expect(countByKind(list)).toEqual({ ALL: 3, NPC: 1, PERSONAGEM: 2 })
  })
})

describe('npcFromUnknown (arquivo importado)', () => {
  it('tipos errados viram o padrão; listas só com objetos', () => {
    const npc = npcFromUnknown({
      importance: 'CHEFE',
      relation: 'ALIADO',
      location: 42,
      secrets: ['a', 7, ''],
      connections: [{ name: 'Ordem', nature: 'x' }, 'lixo', null],
      defense: '12',
      attacks: [{ name: 'Faca', damage: '1d4' }],
    })
    expect(npc).toMatchObject({ importance: 'SECUNDARIO', relation: 'ALIADO', location: '', secrets: ['a'], defense: null })
    expect(npc.connections).toEqual([{ name: 'Ordem', nature: 'x' }])
    expect(npc.attacks).toEqual([{ name: 'Faca', damage: '1d4', effect: '' }])
    expect(npcFromUnknown('texto')).toEqual(emptyNpc())
  })
})
