import './style.scss';
import clsx from 'clsx';
import { Icon } from '../Icon/Icon';
import type { IconButtonProps } from './types';

export const IconButton = ({
  icon,
  variant = 'standard',
  ref,
  iconRotation,
  className,
  disabled = false,
  testId,
  onClick,
}: IconButtonProps) => {
  return (
    <div
      ref={ref}
      data-testid={testId}
      data-variant={variant}
      className={clsx('icon-button', `variant-${variant}`, className, {
        disabled,
      })}
      onClick={(e) => {
        if (!disabled) {
          onClick?.(e);
        }
      }}
    >
      <Icon icon={icon} size={20} rotationDirection={iconRotation} />
    </div>
  );
};
