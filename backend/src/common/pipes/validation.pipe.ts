import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common'

/**
 * Regras de "campo ausente / tipo errado" têm prioridade sobre as demais:
 * se a raça não foi enviada, a mensagem deve ser "obrigatório", não "máximo de 30 caracteres".
 */
const PRIORITY_CONSTRAINTS = ['isDefined', 'isNotEmpty', 'isString', 'isInt', 'isNumber', 'isEmail', 'isArray']

function pickMessage(constraints: Record<string, string>): string | undefined {
  const priority = PRIORITY_CONSTRAINTS.find((name) => constraints[name])
  return priority ? constraints[priority] : Object.values(constraints)[0]
}

/** Devolve a mensagem de erro mais relevante, inclusive de objetos/arrays aninhados. */
export function firstValidationMessage(errors: ValidationError[]): string {
  for (const error of errors) {
    const message = pickMessage(error.constraints ?? {})
    if (message) return message

    if (error.children?.length) {
      const nested = firstValidationMessage(error.children)
      if (nested) return nested
    }
  }
  return 'Dados inválidos'
}

/**
 * Validação global dos DTOs:
 * - `whitelist`: descarta campos que não estão no DTO (ex.: `spark`, agora calculado no servidor)
 * - `transform`: converte o payload na classe do DTO (e query strings em números)
 * - erros viram `400 { message }` com a primeira mensagem, em PT-BR
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errors) => new BadRequestException(firstValidationMessage(errors)),
  })
}
