import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Shield } from 'lucide-react'
import type { FestEvent } from '../../data/events'
import { houseInsignia } from '../../data/houseInsignia'
import './house-gallery.css'

type House = { name: string; events: FestEvent[] }

export function HouseGallery({ houses }: { houses: House[] }) {
  const [selection, setSelection] = useState<string>()
  const active = houses.find((house) => house.name === selection) ?? houses[0]
  if (!active) return null

  return (
    <section id="houses" className="house-gallery container-x" aria-labelledby="houses-heading">
      <header className="house-heading">
        <h2 id="houses-heading">Houses of Cognitia</h2>
        <p>Choose a crest to explore its events.</p>
      </header>

      <div className="house-standards" role="group" aria-label="Choose a house">
        {houses.map(({ name }) => {
          const crest = houseInsignia[name]
          return (
            <button key={name} type="button" className="house-standard" data-house={name}
              aria-pressed={active.name === name} aria-controls="house-program" onClick={() => setSelection(name)}>
              <span className="house-standard-field">
                {crest
                  ? <img src={crest.image} alt="" width="180" height="190" loading="lazy" decoding="async" />
                  : <Shield aria-hidden className="house-fallback" />}
                <span className="house-standard-name">{name}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div id="house-program" className="house-program" aria-labelledby="house-program-title" role="region">
        <div className="house-program-intro">
          <h3 id="house-program-title" aria-live="polite">House {active.name}</h3>
          {houseInsignia[active.name] && <p>{houseInsignia[active.name].description}</p>}
          <Link to={`/events?category=${encodeURIComponent(active.name)}`} className="house-program-link btn-crimson">
            All {active.name} events <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <ul className="house-event-list" aria-label={`${active.name} events`}>
          {active.events.map((event) => (
            <li key={event.event_id}>
              <Link to={`/events?category=${encodeURIComponent(event.category)}&e=${event.event_id}`}>
                <img src={event.poster_sm} alt="" width="60" height="44" loading="lazy" decoding="async" />
                <span>{event.name}</span><ArrowUpRight size={15} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
