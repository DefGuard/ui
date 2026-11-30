export type TableFilterMessages = {
  searchPlaceholder: string;
  clearButton: string;
  applyButton: string;
  emptyState: string;
};

export type TableHeaderMetrics = {
  font: string;
  spacing: number;
};

export type TextWidthMeasurer = (text: string, font: string) => number | undefined;
