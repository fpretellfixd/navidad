import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions'
import { databaseEnv } from '../env'
import { Initial1765000000000 } from './1765000000000-initial'
import { Employee, Participation } from './entities'

export function databaseOptions(): PostgresConnectionOptions {
  return {
    type: 'postgres',
    ...databaseEnv(),
    entities: [Employee, Participation],
    migrations: [Initial1765000000000],
    synchronize: false,
    migrationsRun: false,
    connectTimeoutMS: 3000,
    extra: { statement_timeout: 4500 },
  }
}
