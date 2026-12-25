import { cn } from '../../utils/format'

interface Patron {
  name: string
  role: string
  photo: string
  framing: string
}

const programHead: Patron = {
  name: 'Prof. (Dr.) Sorabh Lakhanpal',
  role: 'Executive Dean, Student Welfare Wing, LPU',
  photo: '/images/patrons/sorabh-lakhanpal.webp',
  framing: 'object-[50%_13%]',
}

const committee: Patron[] = [
  {
    name: 'Mr. Mandeep Singh',
    role: 'Assistant Professor & Asst. Dean, LPU',
    photo: '/images/patrons/mandeep-singh.webp',
    framing: 'object-[50%_5%]',
  },
  {
    name: 'Mr. Ruhul Choudhary',
    role: 'Senior Innovation Officer, LPU',
    photo: '/images/patrons/ruhul-choudhary.png',
    framing: 'object-top',
  },
]

const groupHeading = 'mb-4 font-display text-sm font-semibold tracking-[0.14em] text-gold-300 uppercase sm:text-base'

function PatronProfile({ patron }: { patron: Patron }) {
  return (
    <figure className="panel h-full overflow-hidden">
      <div className="relative aspect-[5/4] overflow-hidden bg-ink-900">
        <img src={patron.photo} alt={patron.name} loading="lazy" decoding="async" className={cn('h-full w-full object-cover', patron.framing)} />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink-950/60 via-transparent to-transparent" aria-hidden />
      </div>
      <figcaption className="px-5 pt-5 pb-6 sm:px-6">
        <h4 className="font-display text-lg leading-snug text-parchment-50">{patron.name}</h4>
        <p className="mt-2 text-base leading-snug text-parchment-300">{patron.role}</p>
      </figcaption>
    </figure>
  )
}

export function PatronsSection() {
  return (
    <section id="patrons" aria-labelledby="patrons-title" className="container-x scroll-mt-24 pt-8 pb-20 sm:pt-12 sm:pb-24">
      <h2 id="patrons-title" className="font-display text-[clamp(1.75rem,3vw,2.6rem)] leading-tight tracking-[0.04em] text-parchment-50 uppercase">
        Patrons
      </h2>
      <div className="mt-7 grid gap-x-5 gap-y-10 lg:grid-cols-3">
        <section aria-labelledby="program-head-title" className="min-w-0">
          <h3 id="program-head-title" className={groupHeading}>Program Head</h3>
          <div className="sm:max-w-sm lg:max-w-none">
            <PatronProfile patron={programHead} />
          </div>
        </section>
        <section aria-labelledby="organizing-committee-title" className="min-w-0 lg:col-span-2">
          <h3 id="organizing-committee-title" className={groupHeading}>Organizing Committee</h3>
          <ul className="grid gap-5 sm:grid-cols-2">
            {committee.map((patron) => (
              <li key={patron.name} className="min-w-0">
                <PatronProfile patron={patron} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  )
}
