import './style.scss';
import clsx from 'clsx';
import type { HTMLProps, MouseEventHandler } from 'react';
import { isPresent } from '../../utils/isPresent';
import { Icon } from '../Icon';
import type { IconKindValue } from '../Icon/icon-types';

type ChipVariant = 'standard' | 'action';

interface Props extends Omit<HTMLProps<HTMLDivElement>, 'size'> {
  text: string;
  icon?: IconKindValue;
  active?: boolean;
  onDismiss?: MouseEventHandler<HTMLDivElement>;
  size?: 'sm' | 'lg';
  variant?: ChipVariant;
}

export const Chip = ({
  text,
  icon,
  active,
  onDismiss,
  onKeyDown,
  size = 'sm',
  variant = 'standard',
  className,
  ...containerProps
}: Props) => {
  const dismissible = isPresent(onDismiss);
  const canSelect = isPresent(active);

  return (
    <div
      className={clsx('chip', `variant-${variant}`, `size-${size}`, className, {
        dismiss: dismissible,
        selectable: canSelect,
        active: canSelect && active,
      })}
      role={canSelect ? 'button' : undefined}
      tabIndex={canSelect ? 0 : undefined}
      aria-pressed={canSelect ? active : undefined}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (canSelect && e.target === e.currentTarget && [' ', 'Enter'].includes(e.key)) {
          e.preventDefault();
          e.currentTarget.click();
        }
      }}
      {...containerProps}
    >
      {isPresent(icon) && (
        <span className="icon-track" aria-hidden>
          <Icon icon={icon} size={20} />
        </span>
      )}
      <span className="text">{text}</span>
      {dismissible && (
        <div
          className="dismiss-track"
          onClick={(e) => {
            if (canSelect) e.stopPropagation();
            onDismiss(e);
          }}
        >
          <Icon icon="clear" />
        </div>
      )}
    </div>
  );
};
