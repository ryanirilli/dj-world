import { drawSky } from '../../../art/sky';
import type { View } from '../../../core/View';
import type { G } from '../../../ui/pixels';
import { avenue } from './avenue';
import { plan, type StreetLayout } from './layout';
import { crossRoad, pavement } from './road';
import { corners } from './shops';

const SKY = ['#8ccfcb', '#a9dccc', '#c4e6c9', '#dceec6', '#eff2c4', '#fbeeb8', '#ffe2a6'];

/** The street with nobody on it: an avenue running off into the haze. Drawn once per screen size. */
export function drawStreet(g: G, view: Pick<View, 'w' | 'h'>, l: StreetLayout): void {
  const { w, h } = view;
  const p = plan(w, l);
  drawSky(g, 0, 0, w, p.hy, { ramp: SKY, puff: ['#fffbe6', '#e4f0d4', '#b4dccb'], seed: 9, clouds: 0.8 });
  avenue(g, p, l);
  corners(g, w, p, l);
  crossRoad(g, w, p, l);
  pavement(g, w, h, l);
}

export { laneFloor, laneTop, type StreetLayout } from './layout';
export { drawShadow, drawTraffic } from './traffic';
