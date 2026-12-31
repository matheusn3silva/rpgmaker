import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import type { Response } from 'express'

export interface ErrorBody {
  message: string
  code?: string
}

const INTERNAL_ERROR_MESSAGE = 'Erro interno do servidor'

/** Erros gerados pelo próprio Nest/multer vêm em inglês; estes status recebem mensagem em PT-BR. */
const MESSAGE_OVERRIDES: Partial<Record<number, string>> = {
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'Arquivo muito grande (máximo 5MB).',
}

const BODY_TOO_LARGE_MESSAGE = 'O texto é grande demais para salvar. Encurte um pouco e tente de novo.'

/**
 * Corpo JSON acima do limite (`JSON_BODY_LIMIT`, app.setup.ts). O body-parser recusa o pedido
 * antes de chegar ao Nest, com um erro próprio que não é `HttpException`.
 */
function isBodyTooLarge(exception: unknown): boolean {
  return exception instanceof Error && (exception as Error & { type?: unknown }).type === 'entity.too.large'
}

/**
 * Garante que TODO erro da API tenha o formato `{ message: string, code?: string }`,
 * contrato que o frontend (interceptor do axios) já espera.
 * Erros inesperados viram 500 com mensagem genérica (sem vazar detalhes) e são logados.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>()
    const { status, body } = HttpExceptionFilter.toErrorBody(exception)

    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception))
    }

    response.status(status).json(body)
  }

  static toErrorBody(exception: unknown): { status: number; body: ErrorBody } {
    if (isBodyTooLarge(exception)) {
      return { status: HttpStatus.PAYLOAD_TOO_LARGE, body: { message: BODY_TOO_LARGE_MESSAGE } }
    }

    if (!(exception instanceof HttpException)) {
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, body: { message: INTERNAL_ERROR_MESSAGE } }
    }

    const status = exception.getStatus()

    const override = MESSAGE_OVERRIDES[status]
    if (override) return { status, body: { message: override } }

    const raw = exception.getResponse()
    if (typeof raw === 'string') return { status, body: { message: raw } }

    const { message, code } = raw as { message?: string | string[]; code?: string }
    const text = Array.isArray(message) ? message[0] : message

    return {
      status,
      body: { message: text ?? exception.message, ...(code ? { code } : {}) },
    }
  }
}
