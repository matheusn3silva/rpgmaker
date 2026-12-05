import { describe, expect, it } from 'vitest'
import { PENDING_REDIRECT_TTL_MS, isSafeAppPath, savePendingRedirect, takePendingRedirect } from '@/domain/pending-redirect'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  }
}

describe('página pendente (convite que sobrevive ao cadastro e ao Google)', () => {
  it('guarda e devolve uma vez só', () => {
    const storage = memoryStorage()
    savePendingRedirect(storage, '/join/K7PX2QMA', 1000)
    expect(takePendingRedirect(storage, 2000)).toBe('/join/K7PX2QMA')
    expect(takePendingRedirect(storage, 2000)).toBeNull()
  })

  it('expira depois de 2 horas', () => {
    const storage = memoryStorage()
    savePendingRedirect(storage, '/join/K7PX2QMA', 0)
    expect(takePendingRedirect(storage, PENDING_REDIRECT_TTL_MS + 1)).toBeNull()
    expect(storage.data.size).toBe(0)
  })

  it('só caminhos internos do app', () => {
    expect(isSafeAppPath('/join/ABC')).toBe(true)
    expect(isSafeAppPath('//site-malicioso.com')).toBe(false)
    expect(isSafeAppPath('https://site-malicioso.com')).toBe(false)
    expect(isSafeAppPath('/login?redirect=/x')).toBe(false)
    const storage = memoryStorage()
    savePendingRedirect(storage, '//site-malicioso.com', 0)
    expect(storage.data.size).toBe(0)
  })

  it('conteúdo estragado é ignorado e apagado', () => {
    const storage = memoryStorage()
    storage.setItem('pending-redirect', '{quebrado')
    expect(takePendingRedirect(storage, 0)).toBeNull()
    expect(storage.data.size).toBe(0)
  })
})
