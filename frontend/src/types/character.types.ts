import type { TableWorld } from '@/types/world.types'
import type { SkillType } from '@/domain/labels'
import type { BasePart, SavedSheetField, SheetValues } from '@/types/system.types'
export interface RPGClass {
    id: number,
    name: string,
    description: string,
    archetype: 'ASHEN' | 'SHARD' | 'LUMEN',
    sparkFormula: string
}

export interface RPGClassWithSkills extends RPGClass {
    skills: ClassSkill[]
}

export interface ClassSkill {
    id: number
    name: string
    type: SkillType,
    description: string
    sparkCost: number
    upgradeDescription: string | null
    emberCost: number
}

export interface CharacterSkill {
    id: number
    name: string
    type: SkillType
    description: string
    sparkCost: number
    upgradeDescription: string | null
    emberCost: number
}

export interface SkillDraft {
    tempId: string
    id?: number
    type: SkillType
    name: string
    description: string
    sparkCost: number
    emberCost: number
    upgradeDescription: string
}

export interface CharacterAttributes {
    strength: number
    dexterity: number
    constitution: number
    intelligence: number
    education: number
    presence: number
    /** Tamanho (TAM) */
    size: number
    power: number
}

export interface CharacterStatus {
    vitality: number
    spark: number
    embers: number
    soul: number
    initiative: number
    movement: number
}

export type ProficiencyCategory =
    | 'COMBATE'
    | 'SOBRENATURAL'
    | 'INVESTIGACAO'
    | 'SOCIAL'
    | 'PRATICA'
    | 'ESPECIAL'

export interface Proficiency {
    id: number
    name: string
    category: ProficiencyCategory
}

export interface CharacterProficiency {
    id: number
    value: number
    proficiencyId: number
    proficiency: Proficiency
}

/** Personagem de jogador ou NPC (do Mestre). */
export type CharacterKind = 'PERSONAGEM' | 'NPC'
export type NpcImportance = 'SECUNDARIO' | 'IMPORTANTE'
export type NpcRelation = 'DESCONHECIDA' | 'NEUTRO' | 'ALIADO' | 'DESCONFIADO' | 'HOSTIL'

/** Ficha de NPC (fichas do sistema: NPC Secundário e NPC Importante). Regras em domain/npc.ts. */
export interface NpcSheet {
    importance: NpcImportance
    location: string
    appearance: string
    motivation: string
    /** Secundário: 1 (o "Segredo"). Importante: até 5. */
    secrets: string[]
    relation: NpcRelation
    storyRole: string
    background: string
    connections: { name: string; nature: string }[]
    hooks: { character: string; hook: string }[]
    arc: string
    notes: string
    /** Combate opcional. */
    defense: number | null
    attacks: { name: string; damage: string; effect: string }[]
}

/** Sistema de RPG da ficha (`key` só no oficial). */
export interface CharacterSystem {
    id: number
    name: string
    key: string | null
    /** Campos próprios da ficha do sistema (só no detalhe do personagem). */
    sheetFields?: SavedSheetField[]
    /** Partes da ficha base do RPG Maker que o sistema usa. */
    baseParts?: BasePart[]
    /** Sem os Atributos: o campo Recurso que é a Vida na mesa (só no detalhe). */
    lifeField?: string | null
}

// Versão resumida para exibição em listagem
export interface CharacterSummary {
    id: number
    name: string
    kind: CharacterKind
    occupation?: string | null
    race: string
    level: number
    /** `null` quando o sistema da ficha não usa o Arquétipo. */
    classId: number | null
    class_name: string | null
    archetype: 'ASHEN' | 'SHARD' | 'LUMEN' | null
    /** Sistema de RPG da ficha (a mesa só aceita fichas do sistema dela). */
    system?: CharacterSystem
    /** Mundo da ficha (só entra nas mesas desse mundo ou sem mundo). */
    world?: TableWorld | null
    photoUrl?: string | null
    createdAt: string
    history: string | null
    /** Recursos (Vida, Centelha, Brasa…) para o card da lista. */
    status?: CharacterStatus | null
}

// Versão detalhada para exibição na página de detalhes
export interface Character extends CharacterSummary {
    age: number
    personality: string | null
    occupation: string | null
    coins: number
    height: number | null
    weight: number | null
    photoUrl: string | null
    attributes: CharacterAttributes | null
    status: CharacterStatus | null
    proficiencies: CharacterProficiency[]
    skills: CharacterSkill[]
    sparkFormula: string | null
    /** Só em NPCs. */
    npc: NpcSheet | null
    /** Valores da ficha própria do sistema (`{}` quando o sistema não tem campos). */
    systemSheet?: SheetValues
}

export interface PaginatedCharacters {
    data: CharacterSummary[]
    pagination: {
        total: number
        page: number
        limit: number
        totalPages: number
    }
}