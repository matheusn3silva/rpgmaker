import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common'

/** Converte parâmetros de rota em id inteiro positivo; caso contrário, 400 "ID inválido". */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value)
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('ID inválido')
    }
    return id
  }
}
