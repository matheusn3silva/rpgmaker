import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common'
import { HttpExceptionFilter } from './http-exception.filter'

const toBody = HttpExceptionFilter.toErrorBody

describe('HttpExceptionFilter.toErrorBody', () => {
  it('mantém a mensagem das exceções HTTP', () => {
    expect(toBody(new NotFoundException('Personagem não encontrado'))).toEqual({
      status: 404,
      body: { message: 'Personagem não encontrado' },
    })
  })

  it('preserva o campo `code` (usado pelo login para e-mail não verificado)', () => {
    const error = new ForbiddenException({ message: 'Email não verificado.', code: 'EMAIL_NOT_VERIFIED' })
    expect(toBody(error).body).toEqual({ message: 'Email não verificado.', code: 'EMAIL_NOT_VERIFIED' })
  })

  it('usa a primeira mensagem quando vier uma lista', () => {
    const error = new BadRequestException({ message: ['primeira', 'segunda'] })
    expect(toBody(error).body.message).toBe('primeira')
  })

  it('traduz o erro de arquivo grande do multer', () => {
    expect(toBody(new PayloadTooLargeException('File too large')).body.message).toBe(
      'Arquivo muito grande (máximo 5MB).',
    )
  })

  it('esconde detalhes de erros inesperados', () => {
    expect(toBody(new Error('senha do banco: 123'))).toEqual({
      status: 500,
      body: { message: 'Erro interno do servidor' },
    })
  })
})
