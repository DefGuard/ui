import { clearCache } from '@chenglou/pretext';
import { useSyncExternalStore } from 'react';
import type { TableHeaderMetrics } from '../types';

const headerFontToken = '--t-body-xs-600';
const headerSpacingToken = '--spacing-sm';
const fallbackMetrics: TableHeaderMetrics = { font: '600 12px Geist', spacing: 8 };

const listeners = new Set<() => void>();
let metrics: TableHeaderMetrics | null = null;
let fontReadyOnFirstRead = true;
let fontLoadRequested = false;

const isFontLoaded = (font: string) => {
  try {
    return document.fonts.check(font);
  } catch {
    return true;
  }
};

const readMetrics = (): TableHeaderMetrics => {
  const rootStyle = getComputedStyle(document.documentElement);
  return {
    font: rootStyle.getPropertyValue(headerFontToken).trim() || fallbackMetrics.font,
    spacing:
      Number.parseFloat(rootStyle.getPropertyValue(headerSpacingToken)) ||
      fallbackMetrics.spacing,
  };
};

const getSnapshot = (): TableHeaderMetrics => {
  if (!metrics) {
    metrics = readMetrics();
    fontReadyOnFirstRead = isFontLoaded(metrics.font);
  }
  return metrics;
};

// a fresh object makes tables re-measure, clearCache drops widths taken with the fallback font
const refreshMetrics = () => {
  clearCache();
  metrics = readMetrics();
  for (const listener of listeners) listener();
};

const requestFontLoad = (font: string) => {
  if (fontLoadRequested || fontReadyOnFirstRead) return;
  fontLoadRequested = true;
  document.fonts.load(font).then(refreshMetrics, () => undefined);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  requestFontLoad(getSnapshot().font);
  return () => {
    listeners.delete(listener);
  };
};

export const useTableHeaderMetrics = () =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
