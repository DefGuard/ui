import './style.scss';
import clsx from 'clsx';
import type { HTMLAttributes, Ref } from 'react';
import { useClipboard } from '../../hooks/useClipboard';
import { isPresent } from '../../utils/isPresent';
import { ActionTooltip } from '../ActionTooltip/ActionTooltip';
import { Icon } from '../Icon';

type Props = {
  text: string;
  label?: string;
  copyTooltip: string;
  ref?: Ref<HTMLDivElement>;
} & HTMLAttributes<HTMLDivElement>;

export const CopyField = ({
  text,
  label,
  ref,
  className,
  copyTooltip,
  ...props
}: Props) => {
  const { writeToClipboard } = useClipboard();

  return (
    <div className="copy-field spacer">
      <div className="inner">
        {isPresent(label) && (
          <div className="label-track">
            <p>{label}</p>
          </div>
        )}
        <div className={clsx('track', className)} {...props} ref={ref}>
          <p>{text}</p>
          <ActionTooltip text={copyTooltip}>
            {({ show, isOpen }) => (
              <button
                type="button"
                onClick={() => {
                  void writeToClipboard(text).then((copied) => {
                    if (copied) show();
                  });
                }}
              >
                <Icon icon={!isOpen ? 'copy' : 'check-filled'} size={20} />
              </button>
            )}
          </ActionTooltip>
        </div>
      </div>
    </div>
  );
};
