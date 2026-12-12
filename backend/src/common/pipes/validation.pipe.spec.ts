import { BadRequestException } from '@nestjs/common'
import { CharacterInputDto, REQUIRED_FIELDS_MESSAGE } from '../../modules/characters/dto/character-input.dto'
import { ParseIdPipe } from './parse-id.pipe'
import { createValidationPipe } from './validation.pipe'

const pipe = createValidationPipe()
const validate = (body: unknown) =>
  pipe.transform(body, { type: 'body', metatype: CharacterInputDto }) as Promise<CharacterInputDto>

async function messageOf(body: unknown): Promise<string> {
  try {
    await validate(body)
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException)
    return ((error as BadRequestException).getResponse() as { message: string }).message
  }
  throw new Error('esperava erro de validação')
}

describe('createValidationPipe', () => {
  it('prioriza a mensagem de campo obrigatório sobre a de tamanho', async () => {
    expect(await messageOf({ name: 'Aragorn' })).toBe(REQUIRED_FIELDS_MESSAGE)
  })

  it('valida itens aninhados (perícias)', async () => {
    const message = await messageOf({
      name: 'A',
      race: 'B',
      classId: 1,
      proficiencies: [{ proficiencyId: 1, value: -1 }],
    })
    expect(message).toBe('O valor da perícia não pode ser negativo')
  })

  it('remove espaços e descarta campos fora do DTO (ex.: userId)', async () => {
    const dto = await validate({ name: '  Aragorn ', race: 'Humano', classId: 1, userId: 999 })
    expect(dto.name).toBe('Aragorn')
    expect((dto as unknown as Record<string, unknown>).userId).toBeUndefined()
  })

  it('não aceita nome só com espaços', async () => {
    expect(await messageOf({ name: '   ', race: 'Humano', classId: 1 })).toBe(REQUIRED_FIELDS_MESSAGE)
  })
})

describe('ParseIdPipe', () => {
  const parse = new ParseIdPipe()

  it('converte ids válidos', () => {
    expect(parse.transform('42')).toBe(42)
  })

  it.each(['abc', '0', '-1', '1.5', ''])('recusa "%s"', (value) => {
    expect(() => parse.transform(value)).toThrow('ID inválido')
  })
})
