import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import { DataSource } from 'typeorm'
import { demoCollaboratorId, demoDirectory } from '../../../shared/demo-directory'
import { initialLights } from '../../../shared/initial-lights'
import { assertDevelopment } from '../env'
import { Employee, Participation } from './entities'
import { databaseOptions } from './options'

async function seed(data: DataSource) {
  const employees = demoDirectory.map(({ id, firstName, lastName, bulbId }) => ({
    id: `00000000-0000-4000-8000-${id.slice(4).padStart(12, '0')}`,
    firstName, lastName, bulbId, active: true,
  }))
  const bulbOrder = employees.map(({ bulbId }) => bulbId).sort((a, b) =>
    Number(a.slice(4)) - Number(b.slice(4)),
  )
  const demoBulb = demoDirectory.find(({ id }) => id === demoCollaboratorId)?.bulbId
  const lit = new Set(initialLights(bulbOrder, demoBulb, 36))
  await data.transaction(async (transaction) => {
    await transaction.createQueryBuilder().insert().into(Employee).values(employees)
      .onConflict('("id") DO NOTHING').execute()
    await transaction.createQueryBuilder().insert().into(Participation)
      .values(employees.filter(({ bulbId }) => lit.has(bulbId))
        .map(({ id }) => ({ id: randomUUID(), employeeId: id })))
      .onConflict('("employee_id") DO NOTHING').execute()
  })
}

async function run() {
  assertDevelopment()
  const operation = process.argv[2]
  if (!['migrate', 'revert', 'seed'].includes(operation ?? '')) throw new Error('Operación no reconocida')
  const data = await new DataSource(databaseOptions()).initialize()
  try {
    if (operation === 'migrate') await data.runMigrations()
    if (operation === 'revert') await data.undoLastMigration()
    if (operation === 'seed') await seed(data)
    console.log(`Operación completada: ${operation}`)
  } finally {
    await data.destroy()
  }
}

void run().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})
