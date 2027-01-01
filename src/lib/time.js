import { YEAR } from '../data/defaultGifts';

// Preview only works in browsers where the admin page was opened (or in dev).
export function previewAllowed() {
  try { return import.meta.env.DEV || localStorage.getItem('ac_owner') === '1'; } catch { return false; }
}

export function getPreviewDay() {
  if (!previewAllowed()) return null;
  const params = new URLSearchParams(window.location.search);
  const p = parseInt(params.get('preview'), 10);
  return p >= 1 && p <= 31 ? p : null;
}

export function shouldResetOnLoad() {
  const params = new URLSearchParams(window.location.search);
  return Boolean(params.get('reset'));
}

export function getNow(previewDay = getPreviewDay()) {
  const real = new Date();
  if (previewDay) {
    return new Date(YEAR, 11, previewDay, real.getHours(), real.getMinutes(), real.getSeconds(), real.getMilliseconds());
  }
  return real;
}

export function getDayStart(day) {
  const d = new Date(YEAR, 11, day);
  d.setHours(0, 0, 0, 0);
  return d;
}

// When a door opens: custom time set in the admin, else midnight of that day.
export function getUnlockDate(day, gift) {
  if (gift?.openAt) {
    const d = new Date(gift.openAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return getDayStart(day);
}

export function getDayKey(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function formatCountdown(ms) {
  const totalMin = Math.max(1, Math.ceil(ms / 60000));
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days >= 1) return `Opens in ${days}d ${hours}h`;
  if (hours > 0) return `Opens in ${hours}h ${mins}m`;
  return `Opens in ${mins}m`;
}

export function prettyType(t) {
  return {
    postcard: 'postcard',
    flip: 'postcard',
    photo: 'polaroid',
    coupon: 'little promise',
    letter: 'love note',
    song: 'song for us',
    mixtape: 'mixtape',
    musicbox: 'music box',
    bottle: 'message in a bottle',
    stars: 'constellation',
    firstdate: 'our first date', pizza: 'pizza night', dance: 'slow dance', tuckin: 'goodnight', snowball: 'snowball fight', snowman: 'snowman', gingerbread: 'gingerbread house', decorate: 'decorate our home', skate: 'ice skating', cookies: 'baking cookies', bakery: 'cookie bakery', wrap: 'wrapping gifts', quiz: 'us quiz', cocoa: 'hot cocoa', reindeer: 'reindeer run', saand: 'saand dash', football: 'football', hockey: 'air hockey', bumper: 'bumper cars', golf: 'mini golf', tree: 'memory tree', wish: 'star wish', aurora: 'northern lights', heartbeat: 'heartbeat', chat: 'late-night chat', polaroid: 'developing polaroid', lanterns: 'lantern release', jar: 'jar of fireflies', snowglobe: 'snow globe', fog: 'foggy window', fireplace: 'fireplace', tea: 'cup of tea', flowers: 'pressed flowers', boats: 'paper boats', lighthouse: 'lighthouse', frost: 'frosted window',
    tickets: 'little tickets',
    birthday: 'birthday surprise',
  }[t] || 'little surprise';
}
