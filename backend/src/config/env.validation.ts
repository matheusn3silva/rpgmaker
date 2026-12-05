/**
 * Valida as variáveis de ambiente na inicialização.
 * Falhar cedo (ao subir) é melhor do que descobrir em produção, na primeira
 * requisição, que o JWT_SECRET não foi definido.
 */
const REQUIRED = ['DATABASE_URL', 'JWT_SECRET'] as const

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const missing = REQUIRED.filter((key) => !config[key])

  if (missing.length > 0) {
    throw new Error(`Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}`)
  }

  return config
}
