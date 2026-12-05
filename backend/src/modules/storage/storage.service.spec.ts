import { ConfigService } from '@nestjs/config'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AppConfigService } from '../../config/app-config.service'
import { StorageService } from './storage.service'

function makeService(env: Record<string, string>): StorageService {
  return new StorageService(new AppConfigService(new ConfigService(env)))
}

describe('StorageService (disco local)', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'rpgmaker-uploads-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('usa o disco local quando o Supabase não está configurado', () => {
    expect(makeService({ UPLOAD_DIR: dir }).usesLocalDisk).toBe(true)
    expect(
      makeService({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' }).usesLocalDisk,
    ).toBe(false)
  })

  it('salva a foto em disco e devolve a URL pública com versão', async () => {
    const service = makeService({ UPLOAD_DIR: dir, PUBLIC_API_URL: 'http://api.test/' })
    const buffer = Buffer.from('fake-image')

    const url = await service.uploadCharacterPhoto(7, 42, { buffer, mimetype: 'image/png' })

    expect(url).toMatch(/^http:\/\/api\.test\/uploads\/characters\/7\/42\/photo\.png\?v=\d+$/)
    await expect(readFile(join(dir, 'characters/7/42/photo.png'))).resolves.toEqual(buffer)
  })

  it('salva a imagem da criatura na pasta do dono', async () => {
    const service = makeService({ UPLOAD_DIR: dir, PUBLIC_API_URL: 'http://api.test' })

    const url = await service.uploadCreatureImage(3, 11, { buffer: Buffer.from('lobo'), mimetype: 'image/png' })

    expect(url).toMatch(/^http:\/\/api\.test\/uploads\/creatures\/3\/11\/image\.png\?v=\d+$/)
  })

  it('salva o mapa de cada cena na pasta da cena', async () => {
    const service = makeService({ UPLOAD_DIR: dir, PUBLIC_API_URL: 'http://api.test' })
    const buffer = Buffer.from('mapa')

    const url = await service.uploadSceneBackground(9, 4, { buffer, mimetype: 'image/webp' })

    expect(url).toMatch(/^http:\/\/api\.test\/uploads\/tables\/9\/scenes\/4\/background\.webp\?v=\d+$/)
    await expect(readFile(join(dir, 'tables/9/scenes/4/background.webp'))).resolves.toEqual(buffer)
  })

  it('sem PUBLIC_API_URL, monta a URL com localhost e a porta da API', async () => {
    const service = makeService({ UPLOAD_DIR: dir, PORT: '4000' })

    const url = await service.uploadCharacterPhoto(1, 2, { buffer: Buffer.from('x'), mimetype: 'image/jpeg' })

    expect(url).toMatch(/^http:\/\/localhost:4000\/uploads\/characters\/1\/2\/photo\.jpeg\?v=\d+$/)
  })
})
