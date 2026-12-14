import type { TableWorld } from '@/types/world.types'
import type { SkillType } from '@/domain/labels'
import type { SkillTargeting } from '@/domain/skill-targeting'
import type { BasePart, SavedSheetField, SheetValues } from '@/types/system.types'
/** As 3 classes oficiais do RPG Maker. */
export type Archetype = 'ASHEN' | 'SHARD' | 'LUMEN'
/** Atributo que entra na Centelha com o POD (RPG Maker). */
export type SparkAttribute = 'constitution' | 'dexterity' | 'intelligence'

/**
 * Classe de personagem: as 3 oficiais do RPG Maker (Ashen, Shard e Lumen) ou uma criada por um
 * usuário, para o RPG Maker ou para outro sistema (`GET /classes`).
 */
export interface RPGClass {
    id: number
    name: string
    description: string
    /** Só nas 3 oficiais. */
    archetype: Archetype | null
    /** RPG Maker: atributo da Centelha; `null` nos outros sistemas. */
    sparkAttribute: SparkAttribute | null
    sparkFormula: string | null
    /** O sistema tem Centelha e Brasa (só o RPG Maker): as habilidades têm custo e aprimoramento. */
    usesSpark: boolean
    isPublic: boolean
    official: boolean
    isMine: boolean
    ownerName: string | null
    system: { id: number; name: string; key: string | null }
    skillCount: number
    /** Em quantas fichas a classe está (só para o dono). */
    characterCount: number | null
}

export interface RPGClassWithSkills extends RPGClass {
    skills: ClassSkill[]
    /** Recursos da ficha do sistema que as habilidades podem gastar (vazio no RPG Maker). */
    resources: { id: string; label: string }[]
    canEdit: boolean
}

/** Corpo do POST/PATCH /classes. Na edição, `skills` substitui a lista inteira. */
export interface ClassInput {
    systemId?: number
    name: string
    description: string
    sparkAttribute?: SparkAttribute
    isPublic: boolean
    skills: Omit<ClassSkill, 'id'>[]
}

export interface ClassSkill {
    id: number
    name: string
    type: SkillType,
    description: string
    sparkCost: number
    upgradeDescription: string | null
    emberCost: number
    /** Fora do RPG Maker: o Recurso da ficha do sistema que a habilidade gasta (id do campo) e quanto. */
    resourceField: string | null
    resourceCost: number
    /** Alvos e efeito na mesa (`null` = sem alvos: só a rolagem no chat). */
    targeting: SkillTargeting | null
}

export interface CharacterSkill {
    id: number
    name: string
    type: SkillType
    description: string
    sparkCost: number
    upgradeDescription: string | null
    emberCost: number
    /** Fora do RPG Maker: o Recurso da ficha do sistema que a habilidade gasta (id do campo) e quanto. */
    resourceField: string | null
    resourceCost: number
    /** Alvos e efeito na mesa (`null` = sem alvos: só a rolagem no chat). */
    targeting: SkillTargeting | null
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
    /** Fora do RPG Maker: o Recurso da ficha do sistema que a habilidade gasta (id do campo) e quanto. */
    resourceField: string | null
    resourceCost: number
    /** Alvos e efeito na mesa (`null` = sem alvos: só a rolagem no chat). */
    targeting: SkillTargeting | null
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
    occupation?: string | null
    race: string
    level: number
    /** `null` quando o sistema da ficha não usa o Arquétipo. */
    classId: number | null
    class_name: string | null
    archetype: Archetype | null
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
    /** RPG Maker: atributo da Centelha da classe (`null` sem classe ou em outro sistema). */
    sparkAttribute?: SparkAttribute | null
    sparkFormula: string | null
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