import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { AppConfigService } from '../../config/app-config.service'

const BUCKET = 'rpg-assets'

/** Prefixo HTTP em que os arquivos locais são servidos (ver app.setup.ts). */
export const LOCAL_UPLOADS_ROUTE = '/uploads'

export interface UploadedImage {
  buffer: Buffer
  mimetype: string
}

/**
 * Armazenamento de arquivos.
 * - Com SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY: Supabase Storage (produção atual).
 * - Sem eles: disco local (UPLOAD_DIR), servido pela própria API em /uploads.
 *   Usado no ambiente de teste e base para o on-premise da Fase 5.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name)
  private client: SupabaseClient | null = null

  constructor(private readonly config: AppConfigService) {}

  get usesLocalDisk(): boolean {
    return this.config.supabase === null
  }

  /** Caminho absoluto da pasta de uploads locais. */
  get localDir(): string {
    return resolve(this.config.uploadDir)
  }

  uploadCharacterPhoto(userId: number, characterId: number, file: UploadedImage): Promise<string> {
    return this.upload(`characters/${userId}/${characterId}/photo`, file, 'Erro ao enviar foto')
  }

  /** Imagem de uma criatura do bestiário (aparece na peça). */
  uploadCreatureImage(userId: number, creatureId: number, file: UploadedImage): Promise<string> {
    return this.upload(`creatures/${userId}/${creatureId}/image`, file, 'Erro ao enviar a imagem')
  }

  /** Imagem de um NPC do Mestre (aparece na peça). */
  uploadNpcImage(userId: number, npcId: number, file: UploadedImage): Promise<string> {
    return this.upload(`npcs/${userId}/${npcId}/image`, file, 'Erro ao enviar a imagem')
  }

  /** Imagem de fundo (mapa) do tabuleiro de uma mesa. */
  /** Mapa de fundo de uma cena (cada cena tem o seu arquivo). */
  uploadSceneBackground(tableId: number, sceneId: number, file: UploadedImage): Promise<string> {
    return this.upload(`tables/${tableId}/scenes/${sceneId}/background`, file, 'Erro ao enviar a imagem')
  }

  /** Imagem de um conteúdo da mesa (carta, pista, retrato…). */
  uploadTableContentImage(tableId: number, contentId: number, file: UploadedImage): Promise<string> {
    return this.upload(`tables/${tableId}/contents/${contentId}`, file, 'Erro ao enviar a imagem')
  }

  /**
   * Salva em `<base>.<ext>` e devolve a URL pública.
   * O caminho é sempre o mesmo; o parâmetro de versão evita que o navegador
   * continue mostrando a imagem antiga em cache após a troca.
   */
  private async upload(base: string, file: UploadedImage, failure: string): Promise<string> {
    const path = `${base}.${file.mimetype.split('/')[1]}`
    const url = this.usesLocalDisk ? await this.saveLocally(path, file, failure) : await this.saveToSupabase(path, file, failure)
    return `${url}?v=${Date.now()}`
  }

  private async saveLocally(path: string, file: UploadedImage, failure: string): Promise<string> {
    const target = join(this.localDir, path)
    try {
      await mkdir(join(target, '..'), { recursive: true })
      await writeFile(target, file.buffer)
    } catch (err) {
      this.logger.error(`Falha ao salvar ${path} em disco: ${(err as Error).message}`)
      throw new ServiceUnavailableException(failure)
    }
    return `${this.config.publicApiUrl}${LOCAL_UPLOADS_ROUTE}/${path}`
  }

  private async saveToSupabase(path: string, file: UploadedImage, failure: string): Promise<string> {
    const supabase = this.getClient()
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file.buffer, { contentType: file.mimetype, upsert: true })

    if (error) {
      this.logger.error(`Falha no upload de ${path}: ${error.message}`)
      throw new ServiceUnavailableException(failure)
    }

    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  }

  /** Cliente criado sob demanda: o servidor sobe mesmo sem Supabase configurado. */
  private getClient(): SupabaseClient {
    if (this.client) return this.client

    const supabase = this.config.supabase!
    this.client = createClient(supabase.url, supabase.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    return this.client
  }
}
