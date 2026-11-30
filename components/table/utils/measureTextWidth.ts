import { measureNaturalWidth, prepareWithSegments } from '@chenglou/pretext';
import type { TextWidthMeasurer } from '../types';

export const measureTextWidth: TextWidthMeasurer = (text, font) => {
  try {
    return measureNaturalWidth(prepareWithSegments(text, font));
  } catch {
    // pretext throws without a 2d canvas context, as in jsdom
    return undefined;
  }
};
