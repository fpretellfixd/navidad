import { demoDirectory } from '@local-directory'
import { availableInitials, initial, sortCollaborators } from '../../shared/initials'
import type { DirectoryRepository } from './repository'

export const localRepository: DirectoryRepository = {
  async surnameInitials() {
    return availableInitials(demoDirectory, 'lastName')
  },
  async nameInitials(surname) {
    return availableInitials(demoDirectory.filter((person) => initial(person.lastName) === surname), 'firstName')
  },
  async list(surname, name) {
    return sortCollaborators(demoDirectory.filter((person) =>
      initial(person.lastName) === surname && initial(person.firstName) === name,
    ))
  },
}
