import { BadRequestException } from '@nestjs/common'
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface'

export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024

/**
 * Até 5MB, só JPG/PNG/WebP (mesmas regras do middleware antigo).
 * Sem `dest`/`storage`, o Nest mantém o arquivo em memória (file.buffer).
 */
export const photoUploadOptions: MulterOptions = {
  limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_PHOTO_TYPES.includes(file.mimetype)) {
      return callback(new BadRequestException('Formato de imagem não suportado. Use JPG, PNG ou WebP'), false)
    }
    callback(null, true)
  },
}
