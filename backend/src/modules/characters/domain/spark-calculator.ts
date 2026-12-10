import { ArchetypeType } from '@prisma/client'
import type { AttributeValues } from './attributes'

/** Atributo principal de cada arquétipo, que entra na fórmula da Centelha junto com o Poder. */
export const ARCHETYPE_PRIMARY_ATTRIBUTE: Record<ArchetypeType, keyof AttributeValues> = {
  ASHEN: 'constitution', // Corpo e resistência (PDF Ashen: CON + POD ÷ 2)
  SHARD: 'dexterity', // Velocidade
  LUMEN: 'intelligence', // Magia
}

/**
 * Regra de jogo: Pontos de Centelha = (ATRIBUTO DO ARQUÉTIPO + POD) / 2, arredondado para baixo.
 *
 * Antes era um campo digitado manualmente e podia divergir da regra;
 * agora o servidor sempre calcula ao criar/editar a ficha.
 */
export class SparkCalculator {
  static calculate(archetype: ArchetypeType, attributes: AttributeValues): number {
    const primary = attributes[ARCHETYPE_PRIMARY_ATTRIBUTE[archetype]]
    return Math.floor((primary + attributes.power) / 2)
  }
}
