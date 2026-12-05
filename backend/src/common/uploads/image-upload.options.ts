import { BadRequestException } from '@nestjs/common'
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface'

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
/** O filtro de erros avisa "máximo 5MB": mudar aqui exige mudar lá também. */
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024

/**
 * Upload de imagem (foto do personagem, fundo do tabuleiro): até 5MB, só JPG/PNG/WebP.
 * Sem `dest`/`storage`, o Nest mantém o arquivo em memória (file.buffer).
 */
export const imageUploadOptions: MulterOptions = {
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return callback(new BadRequestException('Formato de imagem não suportado. Use JPG, PNG ou WebP'), false)
    }
    callback(null, true)
  },
}
