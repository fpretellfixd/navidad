function required(key: string) {
  const value = process.env[key]
  if (!value?.trim()) throw new Error(`Falta la variable ${key}`)
  return value
}

function port(key: string, fallback: number) {
  const value = Number(process.env[key] ?? fallback)
  if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error(`${key} no es un puerto válido`)
  return value
}

export function assertDevelopment() {
  if (process.env.NODE_ENV !== 'development' || process.env.ENABLE_DEMO_API !== 'true') {
    throw new Error('Esta etapa requiere NODE_ENV=development y ENABLE_DEMO_API=true')
  }
}

export function authEnv() {
  const requested = process.env.ENABLE_MOCK_AUTH === 'true'
  const allowed = ['development', 'test'].includes(process.env.NODE_ENV ?? '')
  if (requested && !allowed) {
    throw new Error('ENABLE_MOCK_AUTH requiere NODE_ENV=development o test')
  }
  const ttlSeconds = Number(process.env.SESSION_TTL_SECONDS ?? 1800)
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1 || ttlSeconds > 86400) {
    throw new Error('SESSION_TTL_SECONDS debe estar entre 1 y 86400')
  }
  const cookieName = process.env.SESSION_COOKIE_NAME ?? 'intexa_session'
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(cookieName)) throw new Error('SESSION_COOKIE_NAME no es válido')
  return { mockEnabled: requested && allowed, ttlMs: ttlSeconds * 1000, cookieName }
}

export function databaseEnv() {
  return {
    host: process.env.POSTGRES_HOST ?? '127.0.0.1',
    port: port('POSTGRES_PORT', 55432),
    username: required('POSTGRES_USER'),
    database: required('POSTGRES_DB'),
    password: required('POSTGRES_PASSWORD'),
  }
}

export function apiEnv() {
  const origins = (process.env.CORS_ORIGINS ?? 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',').map((value) => value.trim()).filter(Boolean)
  if (origins.some((origin) => {
    const url = new URL(origin)
    return url.origin !== origin || !['http:', 'https:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  })) throw new Error('CORS_ORIGINS solo admite orígenes loopback explícitos')
  const host = process.env.API_HOST ?? '127.0.0.1'
  if (!['127.0.0.1', '::1'].includes(host)) throw new Error('API_HOST debe ser loopback')
  return { port: port('API_PORT', 3001), origins, host }
}
