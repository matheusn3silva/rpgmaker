import { shallowRef } from 'vue'
import {
  MAX_CHARACTER_FILE_BYTES,
  parseCharacterFile,
  type CharacterFile,
  type ParseResult,
} from '@/domain/character-transfer'

/**
 * Personagem lido de um arquivo, esperando a tela de "novo personagem" abrir.
 * Fica em memória (não em localStorage): se a página for recarregada, some,
 * e a tela abre vazia como um "novo personagem" comum.
 */
const pending = shallowRef<CharacterFile | null>(null)

export function setPendingImport(file: CharacterFile) {
  pending.value = file
}

/** Entrega o personagem pendente uma única vez. */
export function takePendingImport(): CharacterFile | null {
  const file = pending.value
  pending.value = null
  return file
}

/** Lê o arquivo escolhido pelo jogador (com limite de tamanho) e valida o conteúdo. */
export async function readCharacterFile(file: File): Promise<ParseResult> {
  if (file.size > MAX_CHARACTER_FILE_BYTES) {
    return { ok: false, error: 'Arquivo grande demais para ser um personagem (máximo de 512 KB).' }
  }
  return parseCharacterFile(await file.text())
}
