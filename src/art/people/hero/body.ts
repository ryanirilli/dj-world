import type { DJ } from '../../../core/dj';
import { COLOURS, SKINS, TINTS } from '../../palette';
import { CLOTH } from '../cloth';
import { DYE } from '../crowd/looks';
import type { Body } from '../sprites/clothes';

/** The DJ from the neck down, as a small sprite. */
export const heroBody = (d: DJ): Body => ({
  skin: SKINS[d.skin],
  fit: 'jacket',
  print: d.cloth,
  top: COLOURS[d.colour],
  inner: CLOTH[d.cloth].shirt.base,
  legs: d.colour === 'ink' ? DYE.denim : DYE.ink,
  shoes: TINTS[d.tint][1],
  build: d.build,
});
