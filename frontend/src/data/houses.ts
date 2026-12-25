/**
 * The four houses of Cognitia 2027, one per fest, as the brochure presents them ("Houses of the Realm").
 * Crests were cut from the brochure and upscaled: public/images/houses/crest-<house>.webp (1024px tall)
 * and crest-<house>-sm.webp (256px tall, for chips and filters).
 */
export type House = { name: string; crest: string; crestSm: string; blurb: string }

const crest = (id: string) => ({ crest: `/images/houses/crest-${id}.webp`, crestSm: `/images/houses/crest-${id}-sm.webp` })

const HOUSES: Record<string, House> = {
  aerion: { name: 'Aerion', ...crest('aerion'), blurb: 'Challengers rule the skies with racing drones, rockets and soaring RC craft.' },
  aurelia: { name: 'Aurelia', ...crest('aurelia'), blurb: 'Artists, storytellers and designers weave creativity with technology, from the film frame to the runway.' },
  cognis: { name: 'Cognis', ...crest('cognis'), blurb: 'Strategists and builders are tested through a hackathon, idea pitches, case study duels and a siege of puzzles.' },
  mechatron: { name: 'Mechatron', ...crest('mechatron'), blurb: 'Machines of steel and circuitry clash in the arena: sumo bots battle, racers tear across the track.' },
}

/** The house for a fest name (case-insensitive), or null for anything that is not one of the four. */
export const houseOf = (fest: string | null | undefined): House | null => (fest ? HOUSES[fest.trim().toLowerCase()] ?? null : null)
