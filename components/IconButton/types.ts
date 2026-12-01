import type { MouseEventHandler, Ref } from 'react';
import type { Direction } from '../../types';
import type { IconKindValue } from '../Icon/icon-types';

type IconButtonVariant = 'standard' | 'outlined';

export type IconButtonProps = {
  icon: IconKindValue;
  variant?: IconButtonVariant;
  iconRotation?: Direction;
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
  className?: string;
  testId?: string;
  onClick?: MouseEventHandler<HTMLDivElement>;
};
