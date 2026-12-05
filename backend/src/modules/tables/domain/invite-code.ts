import { randomInt } from 'node:crypto'

/**
 * Código do convite da mesa (vai no link /join/CODIGO).
 * Sem letras/números que se confundem ao ditar ou ler (0/O, 1/I/L), para o
 * Mestre poder passar o código por voz ou mensagem.
 */
export const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const INVITE_CODE_LENGTH = 8

/** Gera um código aleatório (criptograficamente seguro: o código dá acesso à mesa). */
export function generateInviteCode(random: (max: number) => number = randomInt): string {
  let code = ''
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) code += INVITE_ALPHABET[random(INVITE_ALPHABET.length)]
  return code
}

/** Aceita o que o jogador digitar: minúsculas, espaços e hífens ("k7px-2qma"). */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '')
}
