export interface SessionCharacterToken {
  id: number
  characterId: number
  characterName: string
  ownerId: number
  positionX: number | null
  positionY: number | null
  visible: boolean
  avatarUrl?: string
}

export interface SessionData {
  id: number
  code: string
  bgImageUrl?: string
}