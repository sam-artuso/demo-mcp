export interface JwtPayload {
  sub: string // Subject (user email or client ID)
  type: 'user' | 'client' // Authentication type
  iat?: number // Issued at
  exp?: number // Expiration time
}
