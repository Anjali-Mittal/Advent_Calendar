import { Lanterns } from './Lanterns';
import { FairyJar } from './FairyJar';
import { SnowGlobe } from './SnowGlobe';
import { FoggyWindow } from './FoggyWindow';
import { Fireplace } from './Fireplace';
import { TeaCup } from './TeaCup';
import { PressedFlowers } from './PressedFlowers';
import { PaperBoats } from './PaperBoats';
import { Lighthouse } from './Lighthouse';
import { FrostPanes } from './FrostPanes';
import { Constellation } from './Constellation';
import { Aurora } from './Aurora';
import { Heartbeat } from './Heartbeat';
import { ChatThread } from './ChatThread';
import { Polaroid } from './Polaroid';

// type -> { label, component, hint for admin }
export const SCENES = {
  stars: { label: 'Constellation (starry sky)', Component: Constellation },
  aurora: { label: 'Northern Lights', Component: Aurora },
  heartbeat: { label: 'Heartbeat', Component: Heartbeat },
  chat: { label: 'Late-night Chat', Component: ChatThread },
  polaroid: { label: 'Developing Polaroid (add photos)', Component: Polaroid },
  lanterns: { label: 'Lantern Release', Component: Lanterns },
  jar: { label: 'Fairy-light Jar', Component: FairyJar },
  snowglobe: { label: 'Snow Globe', Component: SnowGlobe },
  fog: { label: 'Foggy Window (wipe)', Component: FoggyWindow },
  fireplace: { label: 'Fireplace', Component: Fireplace },
  tea: { label: 'Tea Cup', Component: TeaCup },
  flowers: { label: 'Pressed Flowers', Component: PressedFlowers },
  boats: { label: 'Paper Boats', Component: PaperBoats },
  lighthouse: { label: 'Lighthouse', Component: Lighthouse },
  frost: { label: 'Frost Panes', Component: FrostPanes },
};

// Scenes rebuilt as realistic full-screen canvas experiences
export const FULLSCREEN_TYPES = ['lanterns', 'jar', 'fog', 'stars', 'snowglobe', 'aurora', 'heartbeat', 'chat', 'polaroid'];
