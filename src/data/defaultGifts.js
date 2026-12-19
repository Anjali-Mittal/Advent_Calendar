export const YEAR = 2026;
export const BDAY = 21;
// Optional: set to e.g. '/assets/music.mp3' to use an MP3 instead of the built-in music box
export const BG_MUSIC = '';

export const DEFAULT_GIFTS = {
  1: {
    day: 1,
    type: 'flip',
    title: 'The first postcard, so many more to come',
    images: ['/assets/day01-drawing.jpg', '/assets/day01-letter.jpg'],
    text: '',
    sign: '',
    image: '',
    tickets: [],
    audio: '',
    video: '',
    link: null,
  },
  2: {
    day: 2,
    type: 'tickets',
    title: 'Three little tickets',
    tickets: ['/assets/day02-ticket1.png', '/assets/day02-ticket2.png', '/assets/day02-ticket3.png'],
    text: '',
    sign: '',
    image: '',
    images: [],
    audio: '',
    video: '',
    link: null,
  },
  3: {
    day: 3,
    type: 'letter',
    title: 'Movie night',
    text: 'One movie pick. Yours. I promise not to complain about your choice.',
    sign: 'Whenever you like',
  },
  4: {
    day: 4,
    type: 'letter',
    title: 'One thing I love',
    text: 'You make even the loudest rooms feel a little quieter. I feel safe being fully myself with you.',
  },
  5: {
    day: 5,
    type: 'photo',
    title: 'A little evidence',
    text: 'The Uno face. I know exactly what’s in that hand.',
    image: '',
  },
  6: {
    day: 6,
    type: 'letter',
    title: 'A long hug',
    text: 'One extra-long hug, whenever you need it. No explanation required.',
    sign: 'Good for one hug',
  },
  7: {
    day: 7,
    type: 'letter',
    title: 'The way you listen',
    text: 'You listen like what I’m saying matters. It makes me feel seen, and I hope you know I notice.',
  },
  8: {
    day: 8,
    type: 'photo',
    title: 'Caught smiling',
    text: 'Cheek. Caught. Kept.',
    image: '',
  },
  9: {
    day: 9,
    type: 'song',
    title: 'A song for us',
    text: 'Send me a song that sounds like us. I’ll send you mine. We can make our own little soundtrack.',
  },
  10: {
    day: 10,
    type: 'letter',
    title: 'Dinner date',
    text: 'One dinner date I plan from start to finish. You just show up hungry.',
    sign: 'One date, promised',
  },
  11: {
    day: 11,
    type: 'photo',
    title: 'That smile',
    text: 'The smile that wins every single time.',
    image: '',
  },
  12: {
    day: 12,
    type: 'letter',
    title: 'Halfway here',
    text: 'Twelve doors down, twelve to go. I’d choose every one of these little days with you.',
  },
  13: {
    day: 13,
    type: 'letter',
    title: 'Your laugh',
    text: 'You laugh at my worst jokes, and sometimes that’s the most romantic thing anyone has ever done.',
  },
  14: {
    day: 14,
    type: 'photo',
    title: 'A favourite day',
    text: 'Windblown hair, unbothered eyes, and my favourite person.',
    image: '',
  },
  15: {
    day: 15,
    type: 'letter',
    title: 'Dishes are mine',
    text: 'Tonight, the dishes are my job. You are officially off duty.',
    sign: 'Off duty tonight',
  },
  16: {
    day: 16,
    type: 'photo',
    title: 'Even the ordinary',
    text: 'Any waiting room is better when I get to wait with you.',
    image: '',
  },
  17: {
    day: 17,
    type: 'letter',
    title: 'Your calm',
    text: 'You stay steady when I’m all over the place. Thank you for being a soft place to land.',
  },
  18: {
    day: 18,
    type: 'song',
    title: 'Three-song mixtape',
    text: 'Make me a three-song playlist. The order matters. I’ll listen and guess why you picked each one.',
  },
  19: {
    day: 19,
    type: 'letter',
    title: 'Slow morning',
    text: 'One slow morning together, with chai made by me and absolutely nowhere to rush off to.',
    sign: 'Some weekend soon',
  },
  20: {
    day: 20,
    type: 'photo',
    title: 'A tiny snapshot',
    text: 'Metro hair. Unreal.',
    image: '',
  },
  21: {
    day: 21,
    type: 'birthday',
    title: 'Happy birthday, my love',
    text: 'Happy birthday to my favourite person. You make my life warmer, funnier, and so much more mine. Today is all yours. I love you.',
    sign: 'All my love',
  },
  22: {
    day: 22,
    type: 'letter',
    title: 'One wish',
    text: 'One wish, within reason. I’ll do my very best to make it happen.',
    sign: 'When you’re ready',
  },
  23: {
    day: 23,
    type: 'letter',
    title: 'Almost Christmas',
    text: 'One door left after today. I hope this month has made you feel a little extra loved.',
  },
  24: {
    day: 24,
    type: 'letter',
    title: 'The last little note',
    text: 'That’s all 24 little doors. I’d still pick you, on the ordinary days and every special one. Merry Christmas, love.',
    sign: 'Always yours',
  },
};

// Gift styles that no longer exist open as a love note, keeping their words and media.
const RETIRED_TYPES = ['coupon', 'musicbox', 'bottle', 'tea', 'chat'];

export function normalizeGift(day, raw = {}) {
  const base = DEFAULT_GIFTS[day] || { day, type: 'letter', title: '', text: '' };
  return {
    day,
    type: RETIRED_TYPES.includes(raw.type) ? 'letter' : raw.type || base.type || 'letter',
    title: raw.title ?? base.title ?? '',
    text: raw.text ?? base.text ?? '',
    sign: raw.sign ?? base.sign ?? '',
    image: raw.image ?? base.image ?? '',
    images: Array.isArray(raw.images) ? raw.images : (base.images || []),
    tickets: Array.isArray(raw.tickets) ? raw.tickets : (base.tickets || []),
    audio: raw.audio ?? base.audio ?? '',
    video: raw.video ?? base.video ?? '',
    link: raw.link && raw.link.url
      ? { label: raw.link.label || '', url: raw.link.url }
      : (raw.link === null || raw.link?.openAt || raw.link?.noteTimes || raw.link?.mixtape || raw.link?.bgAudio ? null : base.link || null),
    // optional custom unlock time (ISO). Stored inside the `link` jsonb column so no DB change is needed.
    openAt: raw.openAt ?? raw.link?.openAt ?? '',
    // optional per-note open times (ISO strings, same order as the notes), also packed inside `link`
    // mixtape tracks + background music, also packed inside `link` (no DB change)
    mixtape: Array.isArray(raw.mixtape) ? raw.mixtape : (Array.isArray(raw.link?.mixtape) ? raw.link.mixtape : []),
    bgAudio: raw.bgAudio ?? raw.link?.bgAudio ?? '',
    noteTimes: Array.isArray(raw.noteTimes) ? raw.noteTimes : (Array.isArray(raw.link?.noteTimes) ? raw.link.noteTimes : []),
  };
}

export function buildInitialGiftsMap() {
  const map = {};
  for (let d = 1; d <= 24; d++) {
    map[d] = normalizeGift(d, DEFAULT_GIFTS[d]);
  }
  return map;
}
