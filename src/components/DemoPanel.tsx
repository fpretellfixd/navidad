import { useState } from 'react'

interface Props {
  startingCount: number
  total: number
  busy: boolean
  full: boolean
  onSimulate: (amount: number) => void
  onReset: (count?: number) => void
}

export function DemoPanel({
  startingCount, total, busy, full, onSimulate, onReset,
}: Props) {
  const [count, setCount] = useState(String(startingCount))
  return (
    <details className="demo">
      <summary>Panel de demostración</summary>
      <div className="demo-body">
        <div className="demo-actions flex flex-wrap gap-2">
          <button type="button" onClick={() => onSimulate(1)} disabled={busy || full}>Simular 1 participación</button>
          <button type="button" onClick={() => onSimulate(10)} disabled={busy || full}>Simular 10 participaciones</button>
          <button type="button" onClick={() => onSimulate(total)} disabled={busy || full}>Completar los {total} focos</button>
          <button type="button" onClick={() => { setCount(String(startingCount)); onReset() }}>Reiniciar la experiencia</button>
        </div>
        <form className="demo-settings" onSubmit={(event) => {
          event.preventDefault()
          onReset(Number(count))
        }}>
          <label>Luces iniciales
            <input type="number" min="0" max={total} step="1" required value={count} onChange={(event) => setCount(event.target.value)} />
          </label>
          <button type="submit">Aplicar número inicial</button>
        </form>
      </div>
    </details>
  )
}
