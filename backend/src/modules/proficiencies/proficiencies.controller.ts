import { Controller, Get } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import { ProficienciesService } from './proficiencies.service'

@ApiTags('Perícias')
@ApiCookieAuth()
@Controller('proficiencies')
export class ProficienciesController {
  constructor(private readonly proficiencies: ProficienciesService) {}

  /** Lista as perícias ordenadas por categoria e nome. */
  @Get()
  findAll() {
    return this.proficiencies.findAll()
  }
}
