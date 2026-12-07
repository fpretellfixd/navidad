import type { Collaborator } from './repository'

export { alphabet } from '../../shared/initials'

export function fullName(person: Collaborator) {
  return `${person.firstName} ${person.lastName}`
}
