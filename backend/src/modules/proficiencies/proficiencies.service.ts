import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

/** As 31 perícias fixas do sistema (dados do seed, só leitura). */
@Injectable()
export class ProficienciesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.proficiency.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })
  }
}
