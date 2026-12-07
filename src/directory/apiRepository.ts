import type { Collaborator } from '../../shared/contracts'
import { request } from '../api/client'
import type { DirectoryRepository } from './repository'

export const apiRepository: DirectoryRepository = {
  async surnameInitials() {
    return (await request<{ initials: string[] }>('/directory/surname-initials')).initials
  },
  async nameInitials(surnameInitial) {
    const query = new URLSearchParams({ surnameInitial })
    return (await request<{ initials: string[] }>(`/directory/name-initials?${query}`)).initials
  },
  async list(surnameInitial, nameInitial) {
    const query = new URLSearchParams({ surnameInitial, nameInitial })
    return (await request<{ employees: Collaborator[] }>(`/directory/employees?${query}`)).employees
  },
}
