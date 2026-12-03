import type { FieldBoxProps } from '../FieldBox/types';

export type SelectOption<T> = {
  key: string | number;
  label: string;
  value: T;
  meta?: unknown;
};

export type SelectValue<T> = SelectOption<T>;

export type SelectProps<T> = {
  options: readonly SelectOption<T>[];
  value: SelectValue<T>;
  onChange: (v: SelectValue<T>) => void;
  testId?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  label?: string;
  helper?: string;
  required?: boolean;
  error?: string;
  visibleOptions?: number;
} & Pick<FieldBoxProps, 'size'>;
