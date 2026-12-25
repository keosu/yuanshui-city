import { station } from './station.js';
import { campus } from './campus.js';
import { riverside } from './riverside.js';
import { canal } from './canal.js';
import { lake } from './lake.js';
import { tunnel } from './tunnel.js';
import { xinxili } from './xinxili.js';
import { south } from './south.js';
import { parks } from './parks.js';
export function buildLandmarks(w) { w.spot = {}; tunnel(w); xinxili(w); station(w); campus(w); riverside(w); lake(w); canal(w); parks(w); south(w); }
