import { brand } from './config'

export const greeting = {
  body: `Hoy tu luz se une a la de quienes construyen nuestra historia. Gracias por tu talento, tu compromiso y por ser parte de ${brand.name}.`,
  concept: 'Cada persona, una luz.',
  future: 'Juntos iluminamos el futuro.',
  closing: '¡Un próspero 2027!',
}

export const wishes = {
  Salud: 'Que el 2027 nos encuentre con salud y energía para seguir creciendo.',
  Unión: 'Que el 2027 nos reúna y fortalezca los lazos que nos hacen equipo.',
  Prosperidad: 'Que el 2027 nos traiga prosperidad y nuevos logros compartidos.',
  Crecimiento: 'Que el 2027 nos invite a aprender, crecer y acompañarnos.',
  Innovación: 'Que el 2027 nos inspire a convertir nuevas ideas en soluciones.',
  Esperanza: 'Que el 2027 renueve nuestra esperanza y nos anime a soñar juntos.',
}

export type Wish = keyof typeof wishes
