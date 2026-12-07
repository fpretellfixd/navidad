import { Transform } from 'class-transformer'
import { BadRequestException } from '@nestjs/common'
import { IsIn, IsUUID } from 'class-validator'
import { alphabet, initial } from '../../shared/initials'

function normalizeInitial(value: unknown) {
  if (typeof value !== 'string') return value
  const letter = value.trim().normalize('NFC')
  return /^\p{L}$/u.test(letter) ? initial(letter) : value
}

export class SurnameQuery {
  @Transform(({ value }) => normalizeInitial(value))
  @IsIn(alphabet)
  surnameInitial!: string
}

export class DirectoryQuery extends SurnameQuery {
  @Transform(({ value }) => normalizeInitial(value))
  @IsIn(alphabet)
  nameInitial!: string
}

export class MockSessionDto {
  @IsUUID('4')
  employeeId!: string
}

export function emptyInput(value: unknown) {
  if (value === undefined) return
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length) {
    throw new BadRequestException('La activación no acepta parámetros')
  }
}
