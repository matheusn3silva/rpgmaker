/** Dados do usuário extraídos do JWT e anexados em `req.user`. */
export interface AuthenticatedUser {
  id: number
  email: string
}

/** Payload assinado no JWT do cookie `token`. */
export interface JwtPayload {
  id: number
  email: string
}
