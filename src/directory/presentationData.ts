import type { Collaborator } from '../../shared/contracts'

export const demoCollaboratorId = 'presentacion-1'

const firstNames = ['Alma', 'Bruno', 'Clara', 'Diego', 'Elena', 'Felipe', 'Gala', 'Hugo', 'Inés', 'Julia']
const lastNames = [
  'Altoluz', 'Brisaclara', 'Cendaluna', 'Doralba', 'Estelrío',
  'Floraviento', 'Girasenda', 'Horizalba', 'Islavela', 'Jardisur',
]

// Personajes inventados para la presentación pública.
export const demoDirectory: readonly Collaborator[] = lastNames.flatMap((lastName, surnameIndex) =>
  firstNames.map((firstName, nameIndex) => {
    const number = surnameIndex * firstNames.length + nameIndex + 1
    return { id: `presentacion-${number}`, firstName, lastName, bulbId: `luz-${number}` }
  }),
)
