import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { DataSource } from 'typeorm'
import type { ActivationResult, ParticipationStatus, TreeStatus } from '../../shared/contracts'
import { Employee, Participation } from './database/entities'

@Injectable()
export class ExperienceService {
  constructor(private readonly data: DataSource) {}

  async health() {
    try {
      await this.data.query('SELECT 1')
      return { status: 'ok' }
    } catch {
      throw new ServiceUnavailableException('Base de datos no disponible')
    }
  }

  async tree(): Promise<TreeStatus> {
    const rows = await this.data.createQueryBuilder(Employee, 'e')
      .leftJoin(Participation, 'p', 'p.employee_id = e.id')
      .where('e.active = true')
      .select('e.bulb_id', 'bulbId').addSelect('p.id IS NOT NULL', 'lit')
      .orderBy('e.bulb_id').getRawMany<{ bulbId: string; lit: boolean }>()
    const total = rows.length
    const litBulbIds = rows.filter(({ lit }) => lit).map(({ bulbId }) => bulbId)
    const litCount = litBulbIds.length
    return {
      total, litCount, litBulbIds,
      percentage: total ? Math.round(10000 * litCount / total) / 100 : 0,
      celebration: total > 0 && litCount === total,
    }
  }

  private participation(employee: Employee, record: Participation | null): ParticipationStatus {
    return {
      employeeId: employee.id, bulbId: employee.bulbId,
      participated: Boolean(record), activatedAt: record?.activatedAt.toISOString() ?? null,
    }
  }

  async employeeParticipation(id: string) {
    const employee = await this.data.getRepository(Employee).findOneBy({ id, active: true })
    if (!employee) throw new NotFoundException('Colaborador activo no encontrado')
    const record = await this.data.getRepository(Participation).findOneBy({ employeeId: id })
    return this.participation(employee, record)
  }

  async activate(employeeId: string): Promise<ActivationResult> {
    const result = await this.data.transaction('READ COMMITTED', async (transaction) => {
      const employee = await transaction.getRepository(Employee).findOne({
        where: { id: employeeId, active: true }, lock: { mode: 'pessimistic_read' },
      })
      if (!employee) throw new NotFoundException('Colaborador activo no encontrado')

      const insert = await transaction.createQueryBuilder().insert().into(Participation)
        .values({ id: randomUUID(), employeeId }).onConflict('("employee_id") DO NOTHING')
        .returning('id').execute()
      // En READ COMMITTED la segunda sentencia puede ver la fila ganadora de otra transacción.
      const record = await transaction.getRepository(Participation).findOneByOrFail({ employeeId })
      return { created: insert.raw.length === 1, participation: this.participation(employee, record) }
    })
    return { ...result, tree: await this.tree() }
  }
}
