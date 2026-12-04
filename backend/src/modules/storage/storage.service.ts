import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { AppConfigService } from '../../config/app-config.service'

const BUCKET = 'rpg-assets'

export interface UploadedImage {
  buffer: Buffer
  mimetype: string
}

/**
 * Armazenamento de arquivos (hoje: Supabase Storage).
 * Isolado num service para poder trocar por armazenamento local na Fase 5 (on-premise)
 * sem mexer nas regras de personagem.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name)
  private client: SupabaseClient | null = null

  constructor(private readonly config: AppConfigService) {}

  async uploadCharacterPhoto(userId: number, characterId: number, file: UploadedImage): Promise<string> {
    const supabase = this.getClient()
    const extension = file.mimetype.split('/')[1]
    const path = `characters/${userId}/${characterId}/photo.${extension}`

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file.buffer, { contentType: file.mimetype, upsert: true })

    if (error) {
      this.logger.error(`Falha no upload da foto: ${error.message}`)
      throw new ServiceUnavailableException('Erro ao enviar foto')
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)

    // O caminho é sempre o mesmo (photo.<ext>); o parâmetro de versão evita que o
    // navegador continue mostrando a foto antiga em cache após a troca.
    return `${data.publicUrl}?v=${Date.now()}`
  }

  /** Cliente criado sob demanda: o servidor sobe mesmo sem Supabase configurado. */
  private getClient(): SupabaseClient {
    if (this.client) return this.client

    const supabase = this.config.supabase
    if (!supabase) {
      throw new ServiceUnavailableException('Upload de fotos não configurado no servidor')
    }

    this.client = createClient(supabase.url, supabase.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    return this.client
  }
}
