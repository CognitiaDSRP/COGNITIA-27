import { useId, useState, type ReactNode } from 'react'
import { ArrowUpRight, BookOpen, X } from 'lucide-react'
import './reading-morph-card.css'

type Props = {
  title: string
  artwork: ReactNode
  crest: ReactNode
  track: string
  details: ReactNode
  facts: ReactNode
  actions: ReactNode
  onOpen: () => void
}

export default function ReadingMorphCard({ title, artwork, crest, track, details, facts, actions, onOpen }: Props) {
  const id = useId()
  const [preview, setPreview] = useState(false)

  return (
    <article
      className="morph-card"
      aria-labelledby={id}
      data-open={preview}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPreview(true) }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && !e.currentTarget.contains(document.activeElement)) setPreview(false)
      }}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setPreview(true) }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPreview(false) }}
      onKeyDown={(e) => { if (e.key === 'Escape') setPreview(false) }}
      onClick={(e) => {
        if (!(e.target instanceof Element) || e.target.closest('a, button')) return
        if (window.matchMedia('(hover: none)').matches) setPreview(!preview)
        else onOpen()
      }}
    >
      <div className="morph-media">
        <div className="morph-frame">{artwork}</div>
        <div className="morph-masthead">
          <span className="morph-crest">{crest}</span>
          <button type="button" className="morph-preview" aria-label={`Preview ${title}`} aria-expanded={preview}
            aria-controls={id + '-details'} onClick={() => setPreview(!preview)}>
            {preview ? <X size={14} /> : <BookOpen size={14} />}
            {preview ? 'Close' : 'Preview'}
          </button>
        </div>
      </div>
      <div className="morph-body">
        <div className="morph-track">{track}</div>
        <h3 id={id} className="morph-heading">
          <button type="button" onClick={onOpen}>
            {title}<ArrowUpRight size={19} aria-hidden />
          </button>
        </h3>
        <div className="morph-reveal" id={id + '-details'} aria-hidden={!preview}>
          <div>{details}</div>
        </div>
        <div className="morph-facts">{facts}</div>
      </div>
      <div className="morph-actions">{actions}</div>
    </article>
  )
}
