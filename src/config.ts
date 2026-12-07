export const brand = {
  name: 'Intexa',
  descriptor: 'Ingeniería',
  orange: '#e5680c',
  charcoal: '#505155',
  amber: '#f5ac00',
  green: '#82a50b',
}

const rotationSeconds = Number(import.meta.env.VITE_TREE_ROTATION_SECONDS)

export const experience = {
  totalLights: 100,
  initialLit: 36,
  showDemo: true,
  treeRotationSeconds: Number.isFinite(rotationSeconds) && rotationSeconds > 0 ? rotationSeconds : 30,
}
