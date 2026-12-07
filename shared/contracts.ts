export interface Collaborator {
  readonly id: string
  readonly firstName: string
  readonly lastName: string
  readonly bulbId: string
}

export interface TreeStatus {
  total: number
  litCount: number
  litBulbIds: string[]
  percentage: number
  celebration: boolean
}

export interface ParticipationStatus {
  employeeId: string
  bulbId: string
  participated: boolean
  activatedAt: string | null
}

export interface ActivationResult {
  created: boolean
  participation: ParticipationStatus
  tree: TreeStatus
}

export interface SessionIdentity {
  readonly employeeId: string
  readonly firstName: string
  readonly lastName: string
  readonly bulbId: string
}

export interface SessionStatus {
  authenticated: true
  collaborator: SessionIdentity
}

export interface DevelopmentIdentity {
  readonly id: string
  readonly firstName: string
  readonly lastName: string
}
