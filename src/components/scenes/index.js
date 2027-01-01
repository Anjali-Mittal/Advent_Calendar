import { lazy } from 'react';

// Scenes load on demand (code-split) and are prefetched when the browser is idle.
const loaders = {
  Lanterns: () => import('./Lanterns'),
  Heartbeat: () => import('./Heartbeat'),
  FirstDate: () => import('./FirstDate'),
  PizzaNight: () => import('./PizzaNight'),
  SlowDance: () => import('./SlowDance'),
  TuckIn: () => import('./TuckIn'),
  Snowball: () => import('./Snowball'),
  Snowman: () => import('./Snowman'),
  Gingerbread: () => import('./Gingerbread'),
  DecorateHome: () => import('./DecorateHome'),
  IceSkating: () => import('./IceSkating'),
  CookieBake: () => import('./CookieBake'),
  CookieDuo: () => import('./CookieDuo'),
  GiftWrap: () => import('./GiftWrap'),
  UsQuiz: () => import('./UsQuiz'),
  CocoaRush: () => import('./CocoaRush'),
  ReindeerRun: () => import('./ReindeerRun'),
  MemoryTree: () => import('./MemoryTree'),
  StarWish: () => import('./StarWish'),
  FairyJar: () => import('./FairyJar'),
  SnowGlobe: () => import('./SnowGlobe'),
  FoggyWindow: () => import('./FoggyWindow'),
  Fireplace: () => import('./Fireplace'),
  PressedFlowers: () => import('./PressedFlowers'),
  PaperBoats: () => import('./PaperBoats'),
  Lighthouse: () => import('./Lighthouse'),
  Constellation: () => import('./Constellation'),
  Aurora: () => import('./Aurora'),
  Polaroid: () => import('./Polaroid'),
  TimeCapsule: () => import('./TimeCapsule'),
  SaandRun: () => import('./SaandRun'),
  FootballDuo: () => import('./FootballDuo'),
  AirHockey: () => import('./AirHockey'),
  BumperCars: () => import('./BumperCars'),
  MiniGolf: () => import('./MiniGolf'),
};
const scene = (f, n) => lazy(() => loaders[f]().then(m => ({ default: m[n] })));


// type -> { label, component, hint for admin }
export const SCENES = {
  firstdate: { label: 'Our First Date (café)', Component: scene('FirstDate', 'FirstDate') },
  pizza: { label: 'Make Our Pizza', Component: scene('PizzaNight', 'PizzaNight') },
  dance: { label: 'Slow Dance', Component: scene('SlowDance', 'SlowDance') },
  tuckin: { label: 'Tuck Me In', Component: scene('TuckIn', 'TuckIn') },
  snowball: { label: 'Snowball Fight', Component: scene('Snowball', 'Snowball') },
  snowman: { label: 'Build a Snowman', Component: scene('Snowman', 'Snowman') },
  decorate: { label: 'Decorate Our Home', Component: scene('DecorateHome', 'DecorateHome') },
  skate: { label: 'Ice Skating (collect your notes)', Component: scene('IceSkating', 'IceSkating') },
  cookies: { label: 'Bake Cookies (tap a cookie to read a note)', Component: scene('CookieBake', 'CookieBake') },
  wrap: { label: 'Wrap the Gifts (3 tags = first 3 notes)', Component: scene('GiftWrap', 'GiftWrap') },
  quiz: { label: 'Us Quiz (each note = a question, format in Admin hint)', Component: scene('UsQuiz', 'UsQuiz') },
  gingerbread: { label: 'Gingerbread House', Component: scene('Gingerbread', 'Gingerbread') },
  cocoa: { label: 'Hot Cocoa Rush', Component: scene('CocoaRush', 'CocoaRush') },
  reindeer: { label: 'Reindeer Run', Component: scene('ReindeerRun', 'ReindeerRun') },
  bakery: { label: 'Cookie Bakery (race for points, solo or two players)', Component: scene('CookieDuo', 'CookieDuo') },
  golf: { label: 'Mini Golf (3-9 holes, solo or two players)', Component: scene('MiniGolf', 'MiniGolf') },
  bumper: { label: 'Bumper Cars (two players, or vs bot)', Component: scene('BumperCars', 'BumperCars') },
  hockey: { label: 'Air Hockey (two players, or vs bot)', Component: scene('AirHockey', 'AirHockey') },
  football: { label: 'Football (two players, or vs bot)', Component: scene('FootballDuo', 'FootballDuo') },
  saand: { label: 'Saand Dash (dodge the bull, hearts reveal notes, 2 players online)', Component: scene('SaandRun', 'SaandRun') },
  tree: { label: 'Memory Tree', Component: scene('MemoryTree', 'MemoryTree') },
  wish: { label: 'Falling Star Wish', Component: scene('StarWish', 'StarWish') },
  stars: { label: 'Constellation (starry sky)', Component: scene('Constellation', 'Constellation') },
  aurora: { label: 'Northern Lights', Component: scene('Aurora', 'Aurora') },
  polaroid: { label: 'Developing Polaroid (add photos)', Component: scene('Polaroid', 'Polaroid') },
  capsule: { label: '2027 Wish Capsule (sealed 1 year)', Component: scene('TimeCapsule', 'TimeCapsule') },
  heartbeat: { label: 'Heartbeat', Component: scene('Heartbeat', 'Heartbeat') },
  lanterns: { label: 'Lantern Release', Component: scene('Lanterns', 'Lanterns') },
  jar: { label: 'Fairy-light Jar', Component: scene('FairyJar', 'FairyJar') },
  snowglobe: { label: 'Snow Globe', Component: scene('SnowGlobe', 'SnowGlobe') },
  fog: { label: 'Foggy Window (wipe)', Component: scene('FoggyWindow', 'FoggyWindow') },
  fireplace: { label: 'Fireplace', Component: scene('Fireplace', 'Fireplace') },
  flowers: { label: 'Pressed Flowers', Component: scene('PressedFlowers', 'PressedFlowers') },
  boats: { label: 'Paper Boats', Component: scene('PaperBoats', 'PaperBoats') },
  lighthouse: { label: 'Lighthouse', Component: scene('Lighthouse', 'Lighthouse') },
};

// Every scene opens full screen. (Types left out of this list used to fall back to the music box.)
export const FULLSCREEN_TYPES = Object.keys(SCENES);

// Warm the chunks after first paint so opening a door has no delay.
export function prefetchScenes() {
  const run = () => Object.values(loaders).forEach(load => load().catch(() => {}));
  if (typeof window === 'undefined') return;
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 6000 });
  else setTimeout(run, 3000);
}
