import { Body, Controller, Delete, Get, Header, HttpCode, Post, Query, Req, Res, UseGuards } from '@nestjs/common'
import type { Request, Response } from 'express'
import { CurrentIdentity, type AuthenticatedCollaborator, Sessions, SessionGuard, setSessionCookie } from './auth'
import { DirectoryQuery, emptyInput, SurnameQuery } from './dto'
import { initial } from '../../shared/initials'
import { ExperienceService } from './experience.service'

@Controller()
export class ExperienceController {
  constructor(private readonly experience: ExperienceService, private readonly auth: Sessions) {}

  @Get('health')
  health() { return this.experience.health() }

  @Get('tree/status')
  @Header('Cache-Control', 'no-store')
  tree() { return this.experience.tree() }

  @Get('auth/session')
  @UseGuards(SessionGuard)
  session(@CurrentIdentity() identity: AuthenticatedCollaborator) {
    return { authenticated: true, collaborator: identity }
  }

  @Delete('auth/session')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.auth.revoke(this.auth.token(request))
    setSessionCookie(response, this.auth.expiredCookie())
  }

  @Get('directory/surname-initials')
  @UseGuards(SessionGuard)
  surnameInitials(@CurrentIdentity() identity: AuthenticatedCollaborator) {
    return { initials: [initial(identity.lastName)] }
  }

  @Get('directory/name-initials')
  @UseGuards(SessionGuard)
  nameInitials(@Query() query: SurnameQuery, @CurrentIdentity() identity: AuthenticatedCollaborator) {
    return { initials: query.surnameInitial === initial(identity.lastName) ? [initial(identity.firstName)] : [] }
  }

  @Get('directory/employees')
  @UseGuards(SessionGuard)
  employees(@Query() query: DirectoryQuery, @CurrentIdentity() identity: AuthenticatedCollaborator) {
    const { employeeId: id, firstName, lastName, bulbId } = identity
    const matches = query.surnameInitial === initial(lastName) && query.nameInitial === initial(firstName)
    return { employees: matches ? [{ id, firstName, lastName, bulbId }] : [] }
  }

  @Get('participation')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  participation(@CurrentIdentity() identity: AuthenticatedCollaborator) {
    return this.experience.employeeParticipation(identity.employeeId)
  }

  @Post('participations')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  activate(@CurrentIdentity() identity: AuthenticatedCollaborator, @Body() body: unknown, @Query() query: unknown) {
    emptyInput(body)
    emptyInput(query)
    return this.experience.activate(identity.employeeId)
  }
}
