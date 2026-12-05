import { Controller, Get, Param } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { ClassesService } from './classes.service'

@ApiTags('Classes')
@ApiCookieAuth()
@Controller('classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  /** Lista os arquétipos. */
  @Get()
  findAll() {
    return this.classes.findAll()
  }

  /** Arquétipo com suas habilidades de classe. */
  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number) {
    return this.classes.findOne(id)
  }
}
