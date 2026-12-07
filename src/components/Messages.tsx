import { greeting as copy } from '../greeting'
import { HolidayCard } from './HolidayCard'

export function Messages({ greeting, name }: { greeting: boolean; name: string }) {
  return (
    <div className="messages">
      {greeting && (
        <section className="message message--greeting">
          <div aria-live="polite" aria-atomic="true">
            <h2>¡Feliz Navidad, <em>{name}</em>!</h2>
            <p>{copy.body}</p>
            <p className="greeting-motto">{copy.concept}<br />{copy.future}</p>
            <p className="greeting-closing">{copy.closing}</p>
          </div>
          <HolidayCard key={name} name={name} />
        </section>
      )}
    </div>
  )
}

export function CollectiveMessage({ visible, total }: { visible: boolean; total: number }) {
  return (
    <div aria-live="polite">
      {visible && (
        <section className="message message--collective">
          <h2>¡Juntos hemos iluminado nuestra Navidad!</h2>
          <p>{total} personas. {total} luces. Un mismo propósito.</p>
        </section>
      )}
    </div>
  )
}
