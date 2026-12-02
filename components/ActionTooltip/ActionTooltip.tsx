import type { Placement } from '@floating-ui/react';
import { useIsPresent } from 'motion/react';
import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { TooltipContent } from '../../providers/tooltip/TooltipContent';
import { TooltipProvider } from '../../providers/tooltip/TooltipContext';
import { TooltipTrigger } from '../../providers/tooltip/TooltipTrigger';

const actionTooltipDurationMs = 2_000;

type ActionTooltipRenderProps = {
  show: () => void;
  isOpen: boolean;
};

type Props = {
  text: string;
  placement?: Placement;
  children: (props: ActionTooltipRenderProps) => ReactElement;
};

export const ActionTooltip = ({ text, placement, children }: Props) => {
  const [isOpen, setOpen] = useState(false);
  // Modals keep their content mounted during the exit animation, so the tooltip
  // has to close as soon as the enclosing presence starts leaving.
  const isPresent = useIsPresent();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const show = useCallback(() => {
    clearHideTimeout();
    setOpen(true);
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      setOpen(false);
    }, actionTooltipDurationMs);
  }, [clearHideTimeout]);

  const handleOpenChange = useCallback(
    (value: boolean) => {
      if (!value) {
        clearHideTimeout();
      }
      setOpen(value);
    },
    [clearHideTimeout],
  );

  useEffect(() => {
    return () => {
      clearHideTimeout();
    };
  }, [clearHideTimeout]);

  const visible = isOpen && isPresent;

  return (
    <TooltipProvider open={visible} onOpenChange={handleOpenChange} placement={placement}>
      <TooltipTrigger>{children({ show, isOpen: visible })}</TooltipTrigger>
      <TooltipContent>
        <p>{text}</p>
      </TooltipContent>
    </TooltipProvider>
  );
};
