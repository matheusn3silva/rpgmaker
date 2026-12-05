import { createHash, randomBytes } from 'node:crypto'

/**
 * Códigos dos links de e-mail (confirmar a conta, trocar a senha).
 * O código vai só no e-mail; o banco guarda o hash SHA-256 dele. Assim, quem
 * lesse o banco (um backup vazado, por exemplo) não conseguiria usar os links.
 * SHA-256 sem sal basta aqui: o código tem 256 bits aleatórios (não dá para adivinhar).
 */
export function hashEmailToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Novo código: `token` vai no link do e-mail, `hash` vai para o banco. */
export function newEmailToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('hex')
  return { token, hash: hashEmailToken(token) }
}
