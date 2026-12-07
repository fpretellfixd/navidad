import type { Collaborator } from './contracts'

export const alphabet = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ']

export function initial(value: string) {
  const letter = value.normalize('NFC').trim().match(/\p{L}/u)?.[0].toLocaleUpperCase('es')
  return letter === 'Ñ' ? letter : letter?.normalize('NFD').replace(/\p{M}/gu, '') ?? ''
}

export function availableInitials(people: readonly Collaborator[], field: 'firstName' | 'lastName') {
  const letters = new Set(people.map((person) => initial(person[field])))
  return alphabet.filter((letter) => letters.has(letter))
}

const spanishOrder = new Intl.Collator('es', { sensitivity: 'base' })

export function sortCollaborators<T extends Collaborator>(people: readonly T[]) {
  return [...people].sort((a, b) => spanishOrder.compare(a.lastName, b.lastName) ||
    spanishOrder.compare(a.firstName, b.firstName) || a.id.localeCompare(b.id))
}
