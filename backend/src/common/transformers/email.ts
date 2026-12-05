import { Transform } from 'class-transformer'

/**
 * E-mail sem espaços nas pontas e em minúsculas: "Ana@X.com" e "ana@x.com" são a mesma conta.
 * (A parte antes do @ poderia, pela norma, diferenciar maiúsculas, mas nenhum provedor comum faz isso.)
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Normaliza o e-mail do payload antes da validação. */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? normalizeEmail(value) : value))
