type Note = readonly [pitch: number, time: number, strength: number]

// Motivo original en 6/8, sintetizado con campanas suaves y un acompañamiento grave.
const melody = [76, 79, 83, 81, 79, 76, 74, 78, 81, 79, 78, 74, 72, 76, 79, 84, 83, 79, 77, 76, 74, 71, 74, 72]
const accompaniment = [48, 55, 50, 57, 53, 48, 55, 48]
const bar = 2.16
const phraseLength = bar * accompaniment.length
const phrase: Note[] = [
  ...melody.map((pitch, index): Note => [pitch, index * .72, .047]),
  ...accompaniment.flatMap((pitch, index): Note[] => [
    [pitch, index * bar, .035],
    [pitch + 7, index * bar + 1.08, .022],
  ]),
]
const light: Note[] = [[79, 0, .085], [84, .095, .085], [91, .24, .055]]
const celebration: Note[] = [[72, 0, .085], [76, .13, .09], [79, .26, .1], [84, .42, .09], [88, .53, .07], [91, .65, .06]]

export function createHolidayAudio() {
  const context = new AudioContext()
  const volume = context.createGain()
  volume.gain.value = .48
  volume.connect(context.destination)
  let timer: number | undefined
  let phraseStart = 0
  let nextNote = 0
  const ordered = [...phrase].sort((a, b) => a[1] - b[1])

  function tone(pitch: number, time: number, strength: number) {
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = 'sine'
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
    gain.gain.setValueAtTime(.0001, time)
    gain.gain.exponentialRampToValueAtTime(strength, time + .028)
    gain.gain.exponentialRampToValueAtTime(.0001, time + 1.08)
    osc.connect(gain).connect(volume)
    osc.start(time)
    osc.stop(time + 1.1)
  }

  function tick() {
    if (phraseStart + ordered[nextNote][1] < context.currentTime - 1) {
      phraseStart = context.currentTime
      nextNote = 0
    }
    while (phraseStart + ordered[nextNote][1] < context.currentTime + .25) {
      const [pitch, time, strength] = ordered[nextNote]
      tone(pitch, Math.max(context.currentTime, phraseStart + time), strength)
      nextNote++
      if (nextNote === ordered.length) { nextNote = 0; phraseStart += phraseLength }
    }
  }

  async function start() {
    await context.resume()
    if (context.state !== 'running') return
    phraseStart = context.currentTime + .05
    timer = window.setInterval(tick, 100)
    tick()
  }

  return {
    start,
    play(kind: 'light' | 'celebration') {
      const now = context.currentTime + .02
      for (const [pitch, offset, strength] of kind === 'light' ? light : celebration) {
        tone(pitch, now + offset, strength)
      }
    },
    close() {
      window.clearInterval(timer)
      if (context.state !== 'closed') void context.close().catch(() => {})
    },
  }
}
