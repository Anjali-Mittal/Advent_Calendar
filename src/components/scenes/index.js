import { lazy } from 'react';

// Scenes load on demand (code-split) and are prefetched when the browser is idle.
const loaders = {
  Lanterns: () => import('./Lanterns'),
  FairyJar: () => import('./FairyJar'),
  SnowGlobe: () => import('./SnowGlobe'),
  FoggyWindow: () => import('./FoggyWindow'),
  Fireplace: () => import('./Fireplace'),
  TeaCup: () => import('./TeaCup'),
  PressedFlowers: () => import('./PressedFlowers'),
  PaperBoats: () => import('./PaperBoats'),
  Lighthouse: () => import('./Lighthouse'),
  FrostPanes: () => import('./FrostPanes'),
  Constellation: () => import('./Constellation'),
  Aurora: () => import('./Aurora'),
  Heartbeat: () => import('./Heartbeat'),
  ChatThread: () => import('./ChatThread'),
  Polaroid: () => import('./Polaroid'),
};
const scene = (f, n) => lazy(() => loaders[f]().then(m => ({ default: m[n] })));


// type -> { label, component, hint for admin }
export const SCENES = {
  stars: { label: 'Constellation (starry sky)', Component: scene('Constellation', 'Constellation') },
  aurora: { label: 'Northern Lights', Component: scene('Aurora', 'Aurora') },
  heartbeat: { label: 'Heartbeat', Component: scene('Heartbeat', 'Heartbeat') },
  chat: { label: 'Late-night Chat', Component: scene('ChatThread', 'ChatThread') },
  polaroid: { label: 'Developing Polaroid (add photos)', Component: scene('Polaroid', 'Polaroid') },
  lanterns: { label: 'Lantern Release', Component: scene('Lanterns', 'Lanterns') },
  jar: { label: 'Fairy-light Jar', Component: scene('FairyJar', 'FairyJar') },
  snowglobe: { label: 'Snow Globe', Component: scene('SnowGlobe', 'SnowGlobe') },
  fog: { label: 'Foggy Window (wipe)', Component: scene('FoggyWindow', 'FoggyWindow') },
  fireplace: { label: 'Fireplace', Component: scene('Fireplace', 'Fireplace') },
  tea: { label: 'Tea Cup', Component: scene('TeaCup', 'TeaCup') },
  flowers: { label: 'Pressed Flowers', Component: scene('PressedFlowers', 'PressedFlowers') },
  boats: { label: 'Paper Boats', Component: scene('PaperBoats', 'PaperBoats') },
  lighthouse: { label: 'Lighthouse', Component: scene('Lighthouse', 'Lighthouse') },
  frost: { label: 'Frost Panes', Component: scene('FrostPanes', 'FrostPanes') },
};

// Scenes rebuilt as realistic full-screen canvas experiences
export const FULLSCREEN_TYPES = ['lanterns', 'jar', 'fog', 'stars', 'snowglobe', 'aurora', 'heartbeat', 'chat', 'polaroid'];

// Warm the chunks after first paint so opening a door has no delay.
export function prefetchScenes() {
  const run = () => Object.values(loaders).forEach(load => load().catch(() => {}));
  if (typeof window === 'undefined') return;
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 6000 });
  else setTimeout(run, 3000);
}
