/**
 * Gallery items. For now these are stills from the Cognitia '27 film (thumbnails in
 * public/images/gallery, full size from the film set). Replace with fest photos when they
 * exist: drop files in public/images/gallery and list them here.
 */
export interface GalleryItem {
  id: string
  src: string
  full: string
  chapter: string
  caption: string
  /** 2 to 4 words */
  title: string
  /** the longer story, shown when the photo is opened */
  story: string
}

export const GALLERY: GalleryItem[] = [
  { id: 'g1', src: '/images/gallery/006.webp', full: '/film/hd/006.webp', chapter: 'The Crimson Tree', title: 'Under the Weirwood', caption: 'A cloaked watcher waits beneath the crimson tree.', story: 'Snow falls on the old tree as a lone figure and a white wolf keep watch over the ruins. Every story of Cognitia starts here, in the quiet before the call.' },
  { id: 'g2', src: '/images/gallery/024.webp', full: '/film/hd/024.webp', chapter: 'The Crimson Tree', title: 'The Watcher', caption: 'The wolf never leaves his side.', story: 'The watcher turns towards the gates, the white wolf at his heel. Somewhere beyond the snow, the realm is gathering.' },
  { id: 'g3', src: '/images/gallery/042.webp', full: '/film/hd/042.webp', chapter: 'The Crimson Tree', title: 'Into the White', caption: 'Eyes on the horizon, snow at his back.', story: 'Hood up, he faces the frozen plain. What waits on the other side is three days of building, breaking and reimagining.' },
  { id: 'g4', src: '/images/gallery/060.webp', full: '/film/hd/060.webp', chapter: 'The Summons', title: 'The Summons', caption: 'A sealed scroll bearing the realm’s name.', story: 'Gloved hands unroll the summons: the crest of Cognitia above the citadel, sealed in red wax. Every builder in the realm is called.' },
  { id: 'g5', src: '/images/gallery/078.webp', full: '/film/hd/078.webp', chapter: 'The Summons', title: 'The Seal Breaks', caption: 'The citadel drawn on the parchment.', story: 'The map shows the citadel where it will all happen. The seal holds the promise: one fest, every school of LPU, one realm.' },
  { id: 'g6', src: '/images/gallery/096.webp', full: '/film/hd/096.webp', chapter: 'The Summons', title: 'Fire Takes the Map', caption: 'The summons begins to burn.', story: 'Flame eats through the parchment from the middle out. Once the call is read, there is no going back.' },
  { id: 'g7', src: '/images/gallery/114.webp', full: '/film/hd/114.webp', chapter: 'The Summons', title: 'Ashes and Embers', caption: 'The scroll burns to reveal the war.', story: 'Through the burning parchment the real citadel appears: smoke, banners and a battle already under way.' },
  { id: 'g8', src: '/images/gallery/132.webp', full: '/film/hd/132.webp', chapter: 'The Summons', title: 'The Charge', caption: 'Riders storm the hill under red banners.', story: 'Cavalry races towards the citadel walls as the first fires catch. The siege of Cognitia has begun.' },
  { id: 'g9', src: '/images/gallery/150.webp', full: '/film/hd/150.webp', chapter: 'The Siege', title: 'Banners Forward', caption: 'The lion banner leads the line.', story: 'A rider raises the crimson banner as the host pours over the field. Every house brings its colours to the fight.' },
  { id: 'g10', src: '/images/gallery/168.webp', full: '/film/hd/168.webp', chapter: 'The Siege', title: 'Smoke on the Field', caption: 'The host closes on the walls.', story: 'Smoke rolls across the battlefield and the riders push on. Teams that start fast set the pace for the whole fest.' },
  { id: 'g11', src: '/images/gallery/186.webp', full: '/film/hd/186.webp', chapter: 'The Siege', title: 'Into the Fray', caption: 'Fire along the hillside.', story: 'Flames run along the slope below the walls. The closer you get to the citadel, the hotter it burns.' },
  { id: 'g12', src: '/images/gallery/204.webp', full: '/film/hd/204.webp', chapter: 'The Siege', title: 'The Citadel', caption: 'Towers rise above the smoke.', story: 'The citadel stands over the battle, its towers wrapped in smoke. This is where the hackathons, robowars and duels are fought.' },
  { id: 'g13', src: '/images/gallery/222.webp', full: '/film/hd/222.webp', chapter: 'The Siege', title: 'Under Siege', caption: 'Arrows and embers in the sky.', story: 'Fire arrows streak past the battlements. The citadel holds, for now.' },
  { id: 'g14', src: '/images/gallery/240.webp', full: '/film/hd/240.webp', chapter: 'The Burning Tower', title: 'The Tower Burns', caption: 'Flames break through the keep.', story: 'Fire bursts from the top of the keep as the storm rolls in. Some ideas only come out under pressure.' },
  { id: 'g15', src: '/images/gallery/258.webp', full: '/film/hd/258.webp', chapter: 'The Burning Tower', title: 'Last Light', caption: 'Smoke swallows the battlements.', story: 'A wall of black smoke rises from the parapet. Night falls over the citadel and the hardest rounds begin.' },
  { id: 'g16', src: '/images/gallery/276.webp', full: '/film/hd/276.webp', chapter: 'The Throne', title: 'The Throne', caption: 'The Queen and her dragons.', story: 'On a throne of blades, the Queen sits wrapped in her dragons. The prize at the end of three days is a seat at this table.' },
  { id: 'g17', src: '/images/gallery/294.webp', full: '/film/hd/294.webp', chapter: 'The Throne', title: 'Wings of the Realm', caption: 'Dragons coil around the throne.', story: 'Red wings spread over the throne room as the dragons stir. Only one house will be crowned at the end.' },
  { id: 'g18', src: '/images/gallery/312.webp', full: '/film/hd/312.webp', chapter: 'The Throne', title: 'The Spark', caption: 'A crimson flame kindles in her hand.', story: 'A ring of fire lights in the Queen’s hand. Every great project starts with one small spark.' },
  { id: 'g19', src: '/images/gallery/330.webp', full: '/film/hd/330.webp', chapter: 'The Throne', title: 'Dragonfire', caption: 'The flame grows into a blaze.', story: 'The spark becomes a storm of fire that fills the throne room. This is the moment a good idea becomes a great one.' },
  { id: 'g20', src: '/images/gallery/348.webp', full: '/film/hd/348.webp', chapter: 'The Throne', title: 'Inferno', caption: 'The throne vanishes in red fire.', story: 'Dragonfire swallows the throne and lights the whole realm. The fest is at its peak.' },
  { id: 'g21', src: '/images/gallery/366.webp', full: '/film/hd/366.webp', chapter: 'The Storm', title: 'Wings Over the Walls', caption: 'Dragons circle the citadel.', story: 'Dragons wheel over the walls as lightning splits the sky. Three days in, the realm is on its feet.' },
  { id: 'g22', src: '/images/gallery/384.webp', full: '/film/hd/384.webp', chapter: 'The Storm', title: 'The Firestorm', caption: 'A cyclone of fire rises.', story: 'A column of fire spins up from the citadel under a storm of dragons. Nothing at Cognitia is done quietly.' },
  { id: 'g23', src: '/images/gallery/402.webp', full: '/film/hd/402.webp', chapter: 'The Storm', title: 'Eye of the Storm', caption: 'Lightning meets the flame.', story: 'At the heart of the storm the fire turns to light. This is where the final rounds are won.' },
  { id: 'g24', src: '/images/gallery/420.webp', full: '/film/hd/420.webp', chapter: 'The Storm', title: 'The Storm Breaks', caption: 'Dragons and fire fill the sky.', story: 'The firestorm reaches the clouds and the dragons scatter. The winners are about to be named.' },
  { id: 'g25', src: '/images/gallery/438.webp', full: '/film/hd/438.webp', chapter: 'The Storm', title: 'Ember Crown', caption: 'The fire settles into a crown.', story: 'The storm burns down into a ring of embers around the throne. The realm holds its breath.' },
  { id: 'g26', src: '/images/gallery/456.webp', full: '/film/hd/456.webp', chapter: 'The Crest', title: 'The Crest', caption: 'The dragon coils around the sword.', story: 'The Cognitia crest takes shape: a red dragon wound around a blade, under the iron crown. The sigil every participant carries home.' },
  { id: 'g27', src: '/images/gallery/474.webp', full: '/film/hd/474.webp', chapter: 'The Crest', title: 'The Sigil', caption: 'Banners rise beside the blade.', story: 'Two golden-star banners unfurl on either side of the crest. Seven houses, one realm.' },
  { id: 'g28', src: '/images/gallery/492.webp', full: '/film/hd/492.webp', chapter: 'The Crest', title: 'Cognitia', caption: 'Build. Break. Reimagine.', story: 'The crest stands over the storm, the realm complete. See you at Cognitia.' },
]
