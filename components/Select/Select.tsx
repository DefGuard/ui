import './style.scss';
import {
  autoUpdate,
  FloatingPortal,
  flip,
  size as floatingSize,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
} from '@floating-ui/react';
import clsx from 'clsx';
import { useId, useMemo, useState } from 'react';
import { isPresent } from '../../utils/isPresent';
import { FieldBox } from '../FieldBox/FieldBox';
import { FieldError } from '../FieldError/FieldError';
import { FieldLabel } from '../FieldLabel/FieldLabel';
import type { SelectOption, SelectProps } from './types';

export const Select = <T,>({
  label,
  helper,
  options,
  value,
  onChange,
  className,
  placeholder,
  testId,
  error,
  visibleOptions,
  size = 'default',
  disabled = false,
  required = false,
}: SelectProps<T>) => {
  const labelId = useId();

  const [floatingOpen, setFloatingOpen] = useState(false);

  const { refs, context, floatingStyles } = useFloating({
    open: floatingOpen,
    onOpenChange: setFloatingOpen,
    middleware: [
      offset(4),
      flip(),
      shift(),
      floatingSize({
        apply({ rects, elements, availableHeight }) {
          const refWidth = `${rects.reference.width}px`;
          elements.floating.style.minWidth = refWidth;
          elements.floating.style.setProperty(
            '--available-height',
            `${availableHeight - 10}px`,
          );
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });

  const selectedLabel = value?.label ?? null;

  const floatingVars = useMemo(() => {
    const res: Record<string, number> = {};
    if (isPresent(visibleOptions)) {
      res['--visible-options'] = visibleOptions;
    }
    return res;
  }, [visibleOptions]);

  const handleChange = (option: SelectOption<T>, isSelected: boolean) => {
    if (isSelected) return;
    onChange(option);
    setFloatingOpen(false);
  };

  const click = useClick(context, {
    toggle: true,
    enabled: !disabled,
  });

  const dismiss = useDismiss(context, {
    ancestorScroll: true,
    escapeKey: true,
    outsidePress: true,
  });

  const { getFloatingProps, getReferenceProps } = useInteractions([click, dismiss]);

  return (
    <>
      <div className="select spacer">
        <div className="inner">
          {isPresent(label) && (
            <FieldLabel required={required} id={labelId} text={label} helper={helper} />
          )}
          <FieldBox
            className={clsx(className, {
              open: floatingOpen,
            })}
            disabled={disabled}
            size={size}
            boxRef={refs.setReference}
            data-testid={testId}
            iconRight="arrow-small"
            forceFocusState={floatingOpen}
            aria-labelledby={labelId}
            {...getReferenceProps()}
          >
            <div className="box-track">
              {isPresent(placeholder) && !isPresent(selectedLabel) && (
                <span className="placeholder">{placeholder}</span>
              )}
              {isPresent(selectedLabel) && <span className="value">{selectedLabel}</span>}
            </div>
          </FieldBox>
          <FieldError error={error} />
        </div>
      </div>
      {floatingOpen && (
        <FloatingPortal>
          <div
            role="list"
            className="select-floating"
            ref={refs.setFloating}
            style={{
              position: 'absolute',
              ...floatingStyles,
              ...floatingVars,
            }}
            {...getFloatingProps()}
          >
            {options.map((option) => {
              const isSelected = option.key === value?.key;
              return (
                <div
                  className={clsx('select-option', {
                    selected: isSelected,
                  })}
                  key={option.key}
                  onClick={() => {
                    handleChange(option, isSelected);
                  }}
                  role="listitem"
                >
                  <span>{option.label}</span>
                </div>
              );
            })}
          </div>
        </FloatingPortal>
      )}
    </>
  );
};
