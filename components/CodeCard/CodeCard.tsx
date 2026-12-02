import './style.scss';
import clsx from 'clsx';
import { useClipboard } from '../../hooks/useClipboard';
import { ThemeVariable } from '../../types';
import { downloadText } from '../../utils/download';
import { ActionTooltip } from '../ActionTooltip/ActionTooltip';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton/IconButton';
import type { CodeCardProps } from './types';

const sanitizeFilename = (title: string) => {
  const sanitized = title
    .trim()
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/g, '');

  return sanitized.length > 0 ? sanitized : 'code-card';
};

export const CodeCard = ({
  title,
  value,
  copy,
  copyTooltip,
  download,
  downloadTooltip,
}: CodeCardProps) => {
  const { writeToClipboard } = useClipboard();

  return (
    <div className={clsx('code-card')}>
      <div className="top">
        <div className="track">
          <Icon icon="code" staticColor={ThemeVariable.FgMuted} />
          <p className="card-title">{title}</p>
          <div className="actions">
            {copy && (
              <ActionTooltip text={copyTooltip}>
                {({ show, isOpen }) => (
                  <IconButton
                    onClick={() => {
                      void writeToClipboard(value).then((copied) => {
                        if (copied) show();
                      });
                    }}
                    icon={!isOpen ? 'copy' : 'check-filled'}
                    className={clsx({ copied: isOpen })}
                  />
                )}
              </ActionTooltip>
            )}
            {download && (
              <ActionTooltip text={downloadTooltip}>
                {({ show }) => (
                  <IconButton
                    onClick={() => {
                      downloadText(value, sanitizeFilename(title));
                      show();
                    }}
                    icon="download"
                  />
                )}
              </ActionTooltip>
            )}
          </div>
        </div>
      </div>
      <div className="card-content">
        <div className="scroll-container">
          <p>{value}</p>
        </div>
      </div>
    </div>
  );
};
