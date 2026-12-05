/** The only images the site uses: the Cognitia emblem (landing strike), and the share card. */
export const IMG = {
  brand: {
    /** Official emblem (gold dragon, sword through the T) and its sword cut out as a separate layer. */
    emblem: '/images/brand/cognitia-emblem.webp',
    /** the silver dragon emblem embossed on the sliding page-transition doors */
    doorEmblem: '/images/brand/door-emblem.webp',
    swordLayer: '/images/brand/cognitia-sword-layer.webp',
    ogImage: '/images/brand/og-image.jpg',
    /** the artwork on the left of the sign-in page */
    signinArt: '/images/brand/signin-art.webp',
  },
  sponsors: {
    /** the picture behind the sponsor logos (a moonlit tree over a poppy field) */
    backdrop: '/images/sponsors/backdrop.webp' as string,
  },
  gallery: {
    /** the gallery background: clouds cropped to landscape and darkened, with the big
     *  dragon painted out (it has its own layer below, so the clouds can drift behind it) */
    backdrop: '/images/gallery/clouds-bg.webp' as string,
    dragon: '/images/gallery/clouds-dragon.webp' as string,
  },
} as const
