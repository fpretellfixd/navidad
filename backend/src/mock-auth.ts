import { Body, Controller, ForbiddenException, Get, HttpCode, Injectable, Post, Req, Res } from '@nestjs/common'
import type { Request, Response } from 'express'
import { DataSource, In } from 'typeorm'
import { demoDirectory } from '../../shared/demo-directory'
import { Sessions, setSessionCookie } from './auth'
import { Employee } from './database/entities'
import { MockSessionDto } from './dto'

const fixtures = new Map(demoDirectory.map((person) => [
  `00000000-0000-4000-8000-${person.id.slice(4).padStart(12, '0')}`, person,
]))

@Injectable()
class MockAuthenticationProvider {
  constructor(private readonly data: DataSource) {}

  private isFixture(employee: Employee) {
    const fixture = fixtures.get(employee.id)
    return fixture?.firstName === employee.firstName && fixture.lastName === employee.lastName &&
      fixture.bulbId === employee.bulbId
  }

  async identities() {
    const people = await this.data.getRepository(Employee).findBy({ id: In([...fixtures.keys()]), active: true })
    return people.filter((person) => this.isFixture(person))
      .map(({ id, firstName, lastName }) => ({ id, firstName, lastName }))
      .sort((a, b) => a.lastName.localeCompare(b.lastName, 'es') || a.firstName.localeCompare(b.firstName, 'es'))
  }

  async authenticate(employeeId: string) {
    const employee = fixtures.has(employeeId)
      ? await this.data.getRepository(Employee).findOneBy({ id: employeeId, active: true })
      : null
    if (!employee || !this.isFixture(employee)) throw new ForbiddenException('Identidad de prueba no disponible')
    const { id, firstName, lastName, bulbId } = employee
    return { employeeId: id, firstName, lastName, bulbId }
  }
}

@Controller('auth/dev')
export class MockAuthController {
  constructor(private readonly provider: MockAuthenticationProvider, private readonly sessions: Sessions) {}

  @Get('identities')
  async identities() { return { identities: await this.provider.identities() } }

  @Post('session')
  @HttpCode(200)
  async login(@Body() body: MockSessionDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const collaborator = await this.provider.authenticate(body.employeeId)
    this.sessions.revoke(this.sessions.token(request))
    const token = this.sessions.issue(collaborator.employeeId)
    setSessionCookie(response, this.sessions.cookie(token))
    return { authenticated: true, collaborator }
  }
}

export const mockAuthProviders = [MockAuthenticationProvider]
