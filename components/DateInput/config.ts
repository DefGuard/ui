import type { DateRangePreset } from './types';

export const daysInWeek = 7;
export const weeksInGrid = 6;
export const yearSpan = 10;
export const hoursInDay = 24;
export const dateFormat = 'YYYY-MM-DD';
export const timeFormat = 'HH:mm';
export const dayStartTime = '00:00';

export const dateRangePresets: DateRangePreset[] = [
  { key: 'last24Hours', amount: 24, unit: 'hour' },
  { key: 'last7Days', amount: 7, unit: 'day' },
  { key: 'last30Days', amount: 30, unit: 'day' },
  { key: 'last3Months', amount: 3, unit: 'month' },
];
