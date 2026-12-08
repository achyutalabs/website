// Shop structure: shelves, people, occasions and budgets. Products point at these by key
// from the Sheet (category, recipients, occasions). Words for family members come from regions.js.

export const SHELVES = [
  { key: 'figurines', name: 'Figurines', sub: 'From your photo', tint: 'rose', img: '/img/real-mini-figurine.webp', href: '/figurines',
    headline: 'Your people, made small.', intro: 'Couples, families and pets, made from your photo. Free preview before you pay.' },
  { key: 'decor', name: 'Home décor', sub: 'Vases, shelves', tint: 'butter', img: '/img/vase.webp',
    headline: 'Small things for a new home.', intro: 'Vases, wall pieces and showpieces, in the colour you pick. Good for housewarmings.' },
  { key: 'desk', name: 'Desk and workspace', short: 'Desk', sub: 'Stands, holders', tint: 'sky', img: '/img/real-laptop-stand.webp',
    headline: 'A desk they\'ll enjoy.', intro: 'Pen stands, laptop stands and organisers for a first job or a new office.' },
  { key: 'fidget', name: 'Fidgets and desk toys', short: 'Fidgets', sub: 'From ₹249', tint: 'mint', img: '/img/fidget-trio.webp',
    headline: 'Something for restless hands.', intro: 'Fidgets, puzzles and flexi pieces for desks and grown-ups.' },
  { key: 'return-gift', name: 'Keychains', sub: 'With a name', tint: 'peach', img: '/img/namekeys.webp',
    headline: 'Keychains with a name.', intro: 'Name keychains for one person or a whole party, from 1 to 500 pieces.' },
];

// word: key into the regional word set (mother/father) or a plain label.
export const PEOPLE = [
  { key: 'mother', word: 'mother', tint: 'rose', img: '/img/keychain.webp', intro: 'She\'s kept everything you ever made her. Here\'s one more.' },
  { key: 'father', word: 'father', tint: 'sky', img: '/img/penstand.webp', intro: 'For the one who says "don\'t buy me anything".' },
  { key: 'her', label: 'For her', tint: 'lilac', img: '/img/real-knot-vases.webp', intro: 'Her favourite things, wrapped as a gift.' },
  { key: 'him', label: 'For him', tint: 'mint', img: '/img/dragon.webp', intro: 'Something for his desk or his shelf.' },
  { key: 'couple', label: 'For a couple', tint: 'butter', img: '/img/couple.webp', intro: 'For the two of you, or two people you love.' },
  { key: 'kids', label: 'For kids', tint: 'peach', img: '/img/fidget-octopus.webp', intro: 'Things of their own, with their name on.' },
  { key: 'pet', label: 'For pet parents', tint: 'rose', img: '/img/pet.webp', intro: 'Their best friend, on the shelf.' },
  { key: 'team', label: 'For your team', tint: 'sky', img: '/img/real-snail-tape.webp', intro: 'Gifts for a new joiner, a big launch or the end of a long year.' },
];

export const OCCASIONS = [
  { key: 'birthday', name: 'Birthday', intro: 'A gift for the one day that\'s theirs.' },
  { key: 'anniversary', name: 'Anniversary', intro: 'The two of you, in something you\'ll both keep.' },
  { key: 'wedding', name: 'Wedding', intro: 'For the couple, and keepsakes for the home.' },
  { key: 'new-home', name: 'New home', intro: 'Something for the shelf, the window or the door.' },
  { key: 'thank-you', name: 'Thank you', intro: 'For a teacher, a mentor, a neighbour. Small, personal, kept.' },
  { key: 'christmas', name: 'Christmas', intro: 'Ornaments, candle holders and table pieces, made for the season.' },
];

export const BUDGETS = [
  { key: '299', label: 'Under ₹299', max: 29900 },
  { key: '599', label: 'Under ₹599', max: 59900 },
  { key: '999', label: 'Under ₹999', max: 99900 },
  { key: '1000plus', label: '₹1,000 and up', min: 100000 },
];

export const COLOUR_HEX = {
  white: '#F4F2EE', black: '#1E1E1E', grey: '#9A9A9A', jamun: '#7A1F4E', red: '#C8371F', pink: '#F1B8C8',
  rose: '#E8A0A8', orange: '#E8833A', yellow: '#F2C94C', butter: '#F6E7B5', green: '#3C8D5A', mint: '#A8DCC5',
  teal: '#1F7A7A', blue: '#2F5DA8', sky: '#9CC3E6', purple: '#7E5BA6', lilac: '#C9B6E4', gold: '#C9A227',
  silver: '#C0C0C0', copper: '#B87333', natural: '#E7D9C0', marble: '#E9E6E1', wood: '#A87A4D',
};

// Plain-text policies, used on the help pages and before payment.
export const POLICIES = {
  returns: { title: 'Returns', short: 'Every gift is checked by hand before it ships, so we don\'t take returns. If it arrives damaged, send us a photo and the unboxing video on WhatsApp within 48 hours and we\'ll take it up with the courier.' },
  cancellation: { title: 'Cancellations', short: 'Everything is made to order, so orders can\'t be cancelled once paid: we start on your gift straight away. Figurines are paid only after you approve the preview, so you can stop before paying. Spotted a mistake? Message us on WhatsApp at once and we\'ll see if it\'s not too late.' },
  shipping: { title: 'Delivery', short: 'We deliver across India. Each gift is made after you order, then sent by courier. You see the expected date before you pay.' },
  privacy: { title: 'Privacy', short: 'We use your details and photos only to make and deliver your gift. We never sell them. Figurine photos are deleted 7 days after your preview unless you order, and 90 days after delivery if you do.' },
  terms: { title: 'Terms', short: 'The plain rules for buying from us: what you get, what we promise, and what we need from you. Full text to be reviewed by our CA before launch.' },
};
