import 'reflect-metadata'
import { Module, ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'
import helmet from 'helmet'
import { databaseOptions } from './database/options'
import { apiEnv, authEnv } from './env'
import { ExperienceController } from './experience.controller'
import { ExperienceService } from './experience.service'
import { Sessions, SessionGuard } from './auth'
import { MockAuthController, mockAuthProviders } from './mock-auth'
import { rateLimit } from './security'

async function start() {
  const { mockEnabled } = authEnv()
  const { port, origins, host } = apiEnv()
  @Module({
    imports: [TypeOrmModule.forRootAsync({ useFactory: () => ({ ...databaseOptions(), retryAttempts: 1 }) })],
    controllers: mockEnabled ? [ExperienceController, MockAuthController] : [ExperienceController],
    providers: [ExperienceService, Sessions, SessionGuard, ...(mockEnabled ? mockAuthProviders : [])],
  })
  class AppModule {}

  const app = await NestFactory.create(AppModule, { logger: ['log', 'warn'], abortOnError: false })
  app.setGlobalPrefix('api')
  app.enableShutdownHooks()
  app.useGlobalPipes(new ValidationPipe({
    transform: true, whitelist: true, forbidNonWhitelisted: true, forbidUnknownValues: true,
  }))
  app.use(helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
  }))
  app.use((request: { headers: { host?: string; origin?: string } },
    response: { setHeader(name: string, value: string): void; status(code: number): { end(): void } },
    next: () => void) => {
    response.setHeader('Cache-Control', 'no-store')
    if ((mockEnabled && !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(request.headers.host ?? '')) ||
        (request.headers.origin && !origins.includes(request.headers.origin))) {
      response.status(403).end()
      return
    }
    next()
  })
  app.enableCors({ origin: origins, methods: ['GET', 'POST', 'DELETE'], allowedHeaders: ['Content-Type'], credentials: true })
  app.use(rateLimit)
  await app.listen(port, host)
}

void start().catch(() => {
  console.error('No se pudo iniciar la API. Revisa las variables de entorno y la conexión a PostgreSQL.')
  process.exitCode = 1
})
