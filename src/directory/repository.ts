import type { Collaborator } from '../../shared/contracts'
import { connected } from '../api/client'
import { apiRepository } from './apiRepository'
import { localRepository } from './localRepository'

export type { Collaborator } from '../../shared/contracts'

export interface DirectoryRepository {
  surnameInitials(): Promise<readonly string[]>
  nameInitials(surname: string): Promise<readonly string[]>
  list(surname: string, name: string): Promise<readonly Collaborator[]>
}

export const directoryRepository = import.meta.env.MODE === 'presentation' || (import.meta.env.DEV && !connected)
  ? localRepository : apiRepository
