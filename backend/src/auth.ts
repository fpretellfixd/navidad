import {
  CanActivate, ExecutionContext, Injectable, ServiceUnavailableException, UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common'
import { createHash, randomBytes } from 'node:crypto'
import { DataSource } from 'typeorm'
import { authEnv } from './env'
import { Employee } from './database/entities'
import type { SessionIdentity as AuthenticatedCollaborator } from '../../shared/contracts'
export type { SessionIdentity as AuthenticatedCollaborator } from '../../shared/contracts'

type RequestLike = {
  headers: { cookie?: string }
  identity?: AuthenticatedCollaborator
}

type ResponseLike = { setHeader(name: string, value: string): void }

interface SessionRecord {
  employeeId: string
  expiresAt: number
}

function cookieValue(header: string | undefined, name: string) {
  return header?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)
}

@Injectable()
export class Sessions {
  private readonly sessions = new Map<string, SessionRecord>()
  private readonly config = authEnv()

  constructor(private readonly data: DataSource) {}

  private key(token: string) {
    return createHash('sha256').update(token).digest('base64url')
  }

  private async identity(employeeId: string) {
    const employee = await this.data.getRepository(Employee).findOneBy({ id: employeeId, active: true })
    if (!employee) return null
    return { employeeId: employee.id, firstName: employee.firstName, lastName: employee.lastName, bulbId: employee.bulbId }
  }

  // Solo los adaptadores de identidad del servidor pueden emitir una sesión.
  issue(employeeId: string) {
    const now = Date.now()
    for (const [key, session] of this.sessions) {
      if (session.expiresAt <= now) this.sessions.delete(key)
    }
    if (this.sessions.size >= 5000) throw new ServiceUnavailableException('No se pudo iniciar la sesión')
    const token = randomBytes(32).toString('base64url')
    this.sessions.set(this.key(token), { employeeId, expiresAt: now + this.config.ttlMs })
    return token
  }

  async resolve(token: string | undefined) {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null
    const key = this.key(token)
    const session = this.sessions.get(key)
    if (!session || session.expiresAt <= Date.now()) {
      this.sessions.delete(key)
      return null
    }
    const identity = await this.identity(session.employeeId)
    if (!identity) this.sessions.delete(key)
    return session.expiresAt > Date.now() && this.sessions.has(key) ? identity : null
  }

  revoke(token: string | undefined) {
    if (token) this.sessions.delete(this.key(token))
  }

  token(request: RequestLike) {
    return cookieValue(request.headers.cookie, this.config.cookieName)
  }

  cookie(token: string) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    return `${this.config.cookieName}=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(this.config.ttlMs / 1000)}${secure}`
  }

  expiredCookie() {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    return `${this.config.cookieName}=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0${secure}`
  }
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: Sessions) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<RequestLike>()
    const identity = await this.auth.resolve(this.auth.token(request))
    if (!identity) throw new UnauthorizedException('Se requiere una sesión válida')
    request.identity = identity
    return true
  }
}

export const CurrentIdentity = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const identity = context.switchToHttp().getRequest<RequestLike>().identity
  if (!identity) throw new UnauthorizedException('Se requiere una sesión válida')
  return identity
})

export function setSessionCookie(response: ResponseLike, cookie: string) {
  response.setHeader('Set-Cookie', cookie)
}
