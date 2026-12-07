import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn, Unique } from 'typeorm'

@Entity('employees')
@Unique('uq_employees_bulb_id', ['bulbId'])
export class Employee {
  @PrimaryColumn('uuid')
  id!: string

  @Column({ name: 'first_name', type: 'varchar', length: 120 })
  firstName!: string

  @Column({ name: 'last_name', type: 'varchar', length: 120 })
  lastName!: string

  @Column({ name: 'bulb_id', type: 'varchar', length: 32 })
  bulbId!: string

  @Column({ type: 'boolean', default: true })
  active!: boolean

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}

@Entity('participations')
@Unique('uq_participations_employee_id', ['employeeId'])
export class Participation {
  @PrimaryColumn('uuid')
  id!: string

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string

  @ManyToOne(() => Employee, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'employee_id', foreignKeyConstraintName: 'fk_participations_employee' })
  employee!: Employee

  @CreateDateColumn({ name: 'activated_at', type: 'timestamptz' })
  activatedAt!: Date
}
