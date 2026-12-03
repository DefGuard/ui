import type { ReactNode } from 'react';

export type TableFilterMessages = {
  searchPlaceholder: string;
  clearButton: string;
  applyButton: string;
  emptyState: string;
  noOptions: string;
};

export type TableHeaderMetrics = {
  font: string;
  spacing: number;
};

export type TextWidthMeasurer = (text: string, font: string) => number | undefined;

// keyed by column id, laid out in the table's current visible column order
export type TableExpandedRowCells = Partial<Record<string, ReactNode>>;

export type TableExpandedRowHeaders = Partial<Record<string, string>>;
