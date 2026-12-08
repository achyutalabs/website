// Family words by region. Table from the approved copy doc ("Regional words").
// Order of preference: shopper's own choice > delivery PIN state > IP state > default.
// Every word still needs a native-speaker check before launch.

export const WORDS = {
  te: { label: 'Telugu-style', mother: 'Amma', father: 'Nanna', grandparents: 'Ammamma, Nanamma, Thatha' },
  ta: { label: 'Tamil-style', mother: 'Amma', father: 'Appa', grandparents: 'Paati, Thatha' },
  kn: { label: 'Kannada-style', mother: 'Amma', father: 'Appa', grandparents: 'Ajji, Ajja' },
  ml: { label: 'Malayalam-style', mother: 'Amma', father: 'Achan', grandparents: 'Ammachi, Appachan' },
  mr: { label: 'Marathi-style', mother: 'Aai', father: 'Baba', grandparents: 'Aaji, Ajoba' },
  bn: { label: 'Bengali-style', mother: 'Maa', father: 'Baba', grandparents: 'Thakuma, Dadu' },
  hi: { label: 'Hindi-style', mother: 'Mummy', father: 'Papa', grandparents: 'Dadi, Nani, Dada, Nana' },
  default: { label: 'Neutral', mother: 'Mom', father: 'Dad', grandparents: 'Grandma, Grandpa' },
};

// ISO 3166-2:IN subdivision codes, as in Cloudflare's request.cf.regionCode.
const STATE_TO_SET = {
  AP: 'te', TG: 'te', TS: 'te',
  TN: 'ta', PY: 'ta',
  KA: 'kn', KL: 'ml', MH: 'mr', GA: 'mr', WB: 'bn',
  DL: 'hi', UP: 'hi', UK: 'hi', UT: 'hi', BR: 'hi', JH: 'hi', MP: 'hi', CG: 'hi', CT: 'hi',
  RJ: 'hi', HR: 'hi', PB: 'hi', CH: 'hi', HP: 'hi', JK: 'hi', GJ: 'hi', DN: 'hi', DH: 'hi',
};

// First two digits of a PIN code to a state code (approximate; PIN zones cross some borders).
const PIN2 = [
  [11, 11, 'DL'], [12, 13, 'HR'], [14, 16, 'PB'], [17, 17, 'HP'], [18, 19, 'JK'],
  [20, 28, 'UP'], [30, 34, 'RJ'], [36, 39, 'GJ'], [40, 44, 'MH'], [45, 48, 'MP'], [49, 49, 'CG'],
  [50, 50, 'TG'], [51, 53, 'AP'], [56, 59, 'KA'], [60, 64, 'TN'], [67, 69, 'KL'],
  [70, 74, 'WB'], [80, 85, 'BR'],
];

export function stateFromPin(pin) {
  if (!/^[1-9]\d{5}$/.test(String(pin || ''))) return null;
  const two = Number(String(pin).slice(0, 2));
  const hit = PIN2.find(([a, b]) => two >= a && two <= b);
  return hit ? hit[2] : null;
}

export function resolveWordSet({ choice, pin, country, regionCode } = {}) {
  if (choice && WORDS[choice]) return { set: choice, source: 'choice' };
  const fromPin = STATE_TO_SET[stateFromPin(pin)];
  if (fromPin) return { set: fromPin, source: 'pin' };
  if (country === 'IN' && STATE_TO_SET[String(regionCode || '').toUpperCase()]) {
    return { set: STATE_TO_SET[String(regionCode).toUpperCase()], source: 'ip' };
  }
  return { set: 'default', source: 'default' };
}
