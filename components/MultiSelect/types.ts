import type { SelectOption } from '../Select/types';

export type MultiSelectValue = string | number;

export interface MultiSelectProps<T extends MultiSelectValue> {
  options: readonly SelectOption<T>[];
  value: T[];
  onChange: (value: T[]) => void;
  onBlur?: () => void;
  label?: string;
  helper?: string;
  error?: string;
  placeholder?: string;
  noResultsText?: string;
  allSelectedText?: string;
  visibleOptions?: number;
  testId?: string;
  required?: boolean;
  disabled?: boolean;
}
