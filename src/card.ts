import { brand } from './config'
import { greeting, wishes, type Wish } from './greeting'
import { bulbLayout } from './tree/layout'

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No se pudo abrir el lienzo de la tarjeta.')
  return { canvas, context }
}

function backdrop(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#141617')
  gradient.addColorStop(.55, '#1b1c1e')
  gradient.addColorStop(1, '#252528')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = brand.charcoal
  ctx.lineWidth = 1.5
  ctx.strokeRect(28, 28, width - 56, height - 56)
  for (let index = 1; index <= 220; index++) {
    ctx.fillStyle = index % 3 === 0 ? brand.green : brand.amber
    ctx.globalAlpha = (index % 7 + 1) / 36
    ctx.beginPath()
    ctx.arc(35 + (index * 347 % (width - 70)), 35 + (index * 241 % (height - 70)), 1 + index % 3 / 2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  const aura = ctx.createRadialGradient(0, -180, 10, 0, -180, 265)
  aura.addColorStop(0, `${brand.amber}28`)
  aura.addColorStop(1, `${brand.amber}00`)
  ctx.fillStyle = aura
  ctx.fillRect(-270, -450, 540, 540)
  ctx.strokeStyle = `${brand.amber}54`
  ctx.lineWidth = 1.4
  for (const phase of [0, Math.PI]) {
    ctx.beginPath()
    for (let index = 0; index <= 135; index++) {
      const t = index / 135
      const angle = phase + t * 8 * Math.PI
      const radius = 145 * (1 - t)
      const px = Math.sin(angle) * radius
      const py = -t * 329 + Math.cos(angle) * radius * .17
      if (index === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }
  for (const bulb of bulbLayout(100).sort((a, b) => a.position[2] - b.position[2])) {
    const [bx, by, bz] = bulb.position
    const px = bx * 85 + bz * 6
    const py = 19 - by * 71 + bz * 13
    ctx.shadowBlur = 17
    ctx.shadowColor = bulb.color
    ctx.fillStyle = bulb.color
    ctx.beginPath()
    ctx.arc(px, py, 3 + bulb.radius * 17, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffffff55'
    ctx.beginPath()
    ctx.arc(px - 1, py - 1, 1.65, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.shadowBlur = 27
  ctx.shadowColor = brand.amber
  ctx.fillStyle = brand.amber
  ctx.beginPath()
  ctx.moveTo(0, -394)
  ctx.quadraticCurveTo(4, -365, 27, -367)
  ctx.quadraticCurveTo(5, -360, 0, -339)
  ctx.quadraticCurveTo(-5, -360, -27, -367)
  ctx.quadraticCurveTo(-4, -365, 0, -394)
  ctx.fill()
  ctx.restore()
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, font: string, color: string, width = 880) {
  ctx.font = font
  ctx.fillStyle = color
  ctx.fillText(value, x, y, width)
}

function paragraph(ctx: CanvasRenderingContext2D, value: string, y: number, maxWidth: number, lineHeight: number) {
  const lines: string[] = []
  for (const word of value.split(' ')) {
    const previous = lines.at(-1)
    const current = previous ? `${previous} ${word}` : word
    if (previous && ctx.measureText(current).width <= maxWidth) lines[lines.length - 1] = current
    else lines.push(word)
  }
  lines.forEach((line, index) => ctx.fillText(line, 540, y + index * lineHeight, maxWidth))
  return y + lines.length * lineHeight
}

export function drawCard(name: string, wish?: Wish) {
  const { canvas, context: ctx } = surface(1080, 1080)
  backdrop(ctx, 1080, 1080)
  ctx.textAlign = 'center'
  text(ctx, `${brand.name} ${brand.descriptor}  ·  Navidad 2026`, 540, 102, '600 28px system-ui', '#f2f2f2')
  tree(ctx, 540, 460, .85)
  text(ctx, '¡Feliz Navidad,', 540, 555, '55px Georgia', brand.amber)
  text(ctx, `${name}!`, 540, 630, 'italic 69px Georgia', brand.orange)
  ctx.font = '27px system-ui'
  ctx.fillStyle = '#e2e2e2'
  paragraph(ctx, greeting.body, 696, 790, 37)
  text(ctx, greeting.concept, 540, 841, 'italic 35px Georgia', brand.amber)
  text(ctx, greeting.future, 540, 888, '28px system-ui', '#e2e2e2')
  if (wish) {
    ctx.font = '23px system-ui'
    ctx.fillStyle = brand.green
    paragraph(ctx, wishes[wish], 940, 805, 29)
  }
  text(ctx, greeting.closing, 540, 1019, '31px Georgia', brand.amber)
  return canvas
}

export function drawPreview() {
  const { canvas, context: ctx } = surface(1200, 630)
  backdrop(ctx, 1200, 630)
  tree(ctx, 895, 521, .99)
  text(ctx, `${brand.name} ${brand.descriptor}  ·  Navidad 2026`, 84, 145, '600 25px system-ui', '#f2f2f2')
  text(ctx, 'Cada persona,', 80, 303, '74px Georgia', brand.amber)
  text(ctx, 'una luz.', 80, 387, 'italic 91px Georgia', brand.orange)
  text(ctx, greeting.future, 85, 462, '29px system-ui', brand.green)
  return canvas
}

export function cardFile(name: string, wish?: Wish) {
  return new Promise<File>((resolve, reject) => {
    drawCard(name, wish).toBlob((blob) => {
      if (!blob) {
        reject(new Error('No se pudo generar el PNG.'))
        return
      }
      resolve(new File([blob], 'navidad-intexa-2026.png', { type: 'image/png' }))
    }, 'image/png')
  })
}

export function downloadCard(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
