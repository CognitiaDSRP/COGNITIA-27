/** The only images the site uses: the Cognitia emblem (landing strike), and the share card. */
export const IMG = {
  brand: {
    webLogo: '/images/brand/cognitiawebhead.webp',
    universityLogo: '/images/brand/lpulogo.webp',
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
    /** the gallery background: the throne hall, upscaled from 1672px. Landscape at two widths,
     *  and a portrait crop around the throne for phones */
    hall: '/images/gallery/throne-hall-2560.webp' as string,
    hall1920: '/images/gallery/throne-hall-1920.webp' as string,
    hallPhone: '/images/gallery/throne-hall-phone.webp' as string,
  },
} as const
