export interface SessionCharacterToken {
  id: number
  characterId: number
  characterName: string
  ownerId: number
  positionX: number | null
  positionY: number | null
  visible: boolean
}