/**
 * Página que a pessoa tentou abrir antes de entrar (ex.: o link de convite /join/K7PX2QMA).
 * Fica guardada no navegador para sobreviver ao cadastro (o e-mail de confirmação abre
 * outra aba) e ao login com Google (que volta para /characters). Vale por 2 horas.
 */
export const PENDING_REDIRECT_KEY = 'pending-redirect'
export const PENDING_REDIRECT_TTL_MS = 2 * 60 * 60 * 1000

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Só caminhos internos do app (evita mandar a pessoa para outro site). */
export function isSafeAppPath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\') && !path.startsWith('/login')
}

export function savePendingRedirect(storage: KeyValueStorage, path: string, now: number): void {
  if (!isSafeAppPath(path)) return
  storage.setItem(PENDING_REDIRECT_KEY, JSON.stringify({ path, at: now }))
}

/** Devolve a página guardada (se ainda valer) e apaga: só é usada uma vez. */
export function takePendingRedirect(storage: KeyValueStorage, now: number): string | null {
  const raw = storage.getItem(PENDING_REDIRECT_KEY)
  if (raw === null) return null
  storage.removeItem(PENDING_REDIRECT_KEY)
  try {
    const { path, at } = JSON.parse(raw) as { path?: unknown; at?: unknown }
    if (typeof path !== 'string' || typeof at !== 'number') return null
    if (now - at > PENDING_REDIRECT_TTL_MS || now < at) return null
    return isSafeAppPath(path) ? path : null
  } catch {
    return null
  }
}
