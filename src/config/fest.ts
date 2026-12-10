/**
 * Single source of truth for fest-wide facts.
 * Everything marked `TO CONFIRM` is a placeholder to be confirmed before launch.
 */
export const FEST = {
  name: 'Cognitia',
  edition: '2027',
  tagline: 'Enter the Realm of Innovation',
  organiser: 'DSRP',
  organiserFull: 'Department of Student Research and Project, Student Welfare Wing, LPU',
  editionTitle: "Cognitia '27",
  institution: 'Lovely Professional University',
  shortInstitution: 'LPU',
  description:
    'Cognitia is the inter-school techfest of Lovely Professional University, organised by DSRP. Four houses, twenty events and three days of building, breaking and reimagining with technology.',
  // TO CONFIRM: fest dates
  startDate: '2027-02-18T09:00:00+05:30',
  endDate: '2027-02-20T21:00:00+05:30',
  // TO CONFIRM: general registration deadline
  registrationDeadline: '2027-02-15T23:59:00+05:30',
  venue: 'Lovely Professional University, Phagwara, Punjab',
  mapLink: 'https://maps.google.com/?q=Lovely+Professional+University',
  // TO CONFIRM: the mailbox (the brochure gives no email); the phone is the brochure's first contact (Mr. Mandeep Singh)
  contact: {
    email: 'cognitia@lpu.example',
    sponsorEmail: 'sponsors.cognitia@lpu.example',
    phone: '+91 98881 21794',
  },
  social: {
    instagram: 'https://instagram.com/',
    linkedin: 'https://linkedin.com/',
    youtube: 'https://youtube.com/',
  },
} as const

/** How paid events and stays are paid for. TO CONFIRM: the real UPI ID and payee name. */
export const PAYMENT = {
  upiId: 'cognitia@upi',
  payee: 'DSRP LPU',
} as const

