import { useFieldContext } from '../../../../form';
import { useFormFieldError } from '../../../hooks/useFormFieldError';
import { MultiSelect } from '../../MultiSelect/MultiSelect';
import type { MultiSelectProps, MultiSelectValue } from '../../MultiSelect/types';

type Props<T extends MultiSelectValue> = Omit<
  MultiSelectProps<T>,
  'value' | 'onChange' | 'onBlur' | 'error'
>;

export const FormMultiSelect = <T extends MultiSelectValue>(props: Props<T>) => {
  const field = useFieldContext<T[]>();
  const error = useFormFieldError();

  return (
    <MultiSelect
      testId={`field-${field.name}`}
      {...props}
      value={field.state.value}
      onChange={field.handleChange}
      onBlur={field.handleBlur}
      error={error}
    />
  );
};
