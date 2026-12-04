import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

/** Arquétipos (Ashen, Shard, Lumen) e suas habilidades fixas — dados do seed, só leitura. */
@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.rPGClass.findMany({ orderBy: { id: 'asc' } })
  }

  async findOne(id: number) {
    const rpgClass = await this.prisma.rPGClass.findUnique({
      where: { id },
      include: { skills: { orderBy: { id: 'asc' } } },
    })
    // Antes respondia 200 com `null`
    if (!rpgClass) throw new NotFoundException('Classe não encontrada')
    return rpgClass
  }
}
