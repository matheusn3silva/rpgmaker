import { SetMetadata } from '@nestjs/common'

export const IS_PUBLIC_KEY = 'isPublic'

/**
 * Marca uma rota como pública (sem login).
 * Todas as rotas são protegidas por padrão (guard global) — é mais seguro
 * esquecer de liberar uma rota do que esquecer de protegê-la.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)
