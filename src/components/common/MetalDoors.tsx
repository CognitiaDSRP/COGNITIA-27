import { IMG } from '../../config/images'

/**
 * Two brushed-metal doors that meet at the centre, the Cognitia emblem embossed across the seam.
 * Pure CSS: layered gradients for the brushed grain and the raking light, an SVG noise for the
 * metal's tooth, and the emblem split in two halves (one on each door) so it parts when they open.
 */

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

const metal = (side: 'left' | 'right'): React.CSSProperties => ({
  backgroundColor: '#17181b',
  backgroundImage: [
    // raking light: a soft diagonal sheen, brighter towards the top right
    side === 'left'
      ? 'linear-gradient(115deg, transparent 20%, rgba(255,255,255,.05) 38%, rgba(255,255,255,.10) 46%, transparent 62%)'
      : 'linear-gradient(115deg, transparent 8%, rgba(255,255,255,.16) 28%, rgba(255,255,255,.06) 40%, transparent 55%)',
    // vignette towards the edges
    'radial-gradient(ellipse 90% 80% at 50% 45%, transparent 40%, rgba(0,0,0,.55) 100%)',
    // brushed grain: fine horizontal streaks
    'repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 1px, rgba(0,0,0,.05) 1px 2px, transparent 2px 4px)',
    NOISE,
    'linear-gradient(180deg, #24262a, #121315 60%, #0b0c0d)',
  ].join(','),
  backgroundSize: 'auto, auto, auto, 220px 220px, auto',
  backgroundBlendMode: 'screen, normal, overlay, soft-light, normal',
})

/** One door. `side` decides which half of the emblem it carries and where its edge trim sits. */
export function Door({ side }: { side: 'left' | 'right' }) {
  return (
    <div className="absolute inset-y-0 w-1/2 overflow-hidden" style={{ [side]: 0, ...metal(side) } as React.CSSProperties}>
      {/* frame trim on the outer edge and top/bottom */}
      <div className="absolute inset-0 border-y-[6px] border-[#3a3530]" style={{ [side === 'left' ? 'borderLeft' : 'borderRight']: '6px solid #3a3530' } as React.CSSProperties} />
      <div className="absolute inset-[6px] border border-white/[.06]" />
      {/* the meeting edge: a bevel that catches light */}
      <div className={`absolute inset-y-0 w-[3px] ${side === 'left' ? 'right-0 bg-gradient-to-l' : 'left-0 bg-gradient-to-r'} from-black via-white/25 to-transparent`} />
      {/* scattered crimson petals and claw-scratch lines */}
      {(side === 'left'
        ? [
            [26, 23, -30],
            [11, 50, 20],
            [17, 58, -10],
            [33, 77, 35],
          ]
        : [
            [66, 23, 25],
            [80, 70, -20],
          ]
      ).map(([x, y, r], i) => (
        <span key={i} className="absolute h-[0.7vw] min-h-2 w-[1.1vw] min-w-3 rounded-[60%_10%] bg-blood-500 shadow-[0_0_6px_rgba(214,18,31,.6)]" style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${r}deg)` }} />
      ))}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {side === 'left' ? (
          <>
            <path d="M4 43 Q 30 33 56 29" stroke="rgba(255,255,255,.22)" strokeWidth=".15" fill="none" />
            <path d="M6 46 Q 30 37 52 33" stroke="rgba(255,255,255,.12)" strokeWidth=".12" fill="none" />
          </>
        ) : (
          <>
            <path d="M50 63 Q 72 56 96 55" stroke="rgba(255,255,255,.2)" strokeWidth=".15" fill="none" />
            <path d="M54 66 Q 74 60 94 59" stroke="rgba(255,255,255,.1)" strokeWidth=".12" fill="none" />
          </>
        )}
      </svg>
      {/* this door's half of the embossed emblem, plus the motto under it */}
      <div
        className="absolute top-1/2 size-[min(46vh,46vw)] -translate-y-[62%]"
        style={{ [side === 'left' ? 'right' : 'left']: 'calc(min(46vh, 46vw) / -2)' } as React.CSSProperties}
      >
        <img
          src={IMG.brand.doorEmblem}
          alt=""
          draggable={false}
          className="h-full w-full object-contain"
          style={{ filter: 'contrast(1.1) drop-shadow(0 2px 0 rgba(255,255,255,.12)) drop-shadow(0 -2px 1px rgba(0,0,0,.9)) drop-shadow(0 8px 18px rgba(0,0,0,.8))' }}
        />
      </div>
      <div
        className="absolute top-1/2 mt-[min(19vh,19vw)] flex w-[min(40vw,420px)] items-center gap-4 font-display text-[clamp(.9rem,1.6vw,1.5rem)] tracking-[0.32em] text-[#bfbab2] uppercase"
        style={{ [side === 'left' ? 'right' : 'left']: 'calc(min(40vw, 420px) / -2)', textShadow: '0 1px 0 rgba(255,255,255,.15), 0 -1px 0 rgba(0,0,0,.9)' } as React.CSSProperties}
      >
        <span className="h-px flex-1 bg-white/30" />
        <span className="whitespace-nowrap">Cognitia · MMXXVII</span>
        <span className="h-px flex-1 bg-white/30" />
      </div>
    </div>
  )
}
