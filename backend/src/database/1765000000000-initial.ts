import type { MigrationInterface, QueryRunner } from 'typeorm'

export class Initial1765000000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      CREATE TABLE employees (
        id uuid PRIMARY KEY,
        first_name varchar(120) NOT NULL,
        last_name varchar(120) NOT NULL,
        bulb_id varchar(32) NOT NULL,
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_employees_bulb_id UNIQUE (bulb_id)
      )
    `)
    await runner.query(`
      CREATE TABLE participations (
        id uuid PRIMARY KEY,
        employee_id uuid NOT NULL,
        activated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT fk_participations_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE RESTRICT,
        CONSTRAINT uq_participations_employee_id UNIQUE (employee_id)
      )
    `)
  }

  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE participations')
    await runner.query('DROP TABLE employees')
  }
}
