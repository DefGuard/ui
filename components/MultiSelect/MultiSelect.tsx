import './style.scss';
import { measureNaturalWidth, prepareWithSegments } from '@chenglou/pretext';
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
  useListNavigation,
  useMergeRefs,
  useRole,
} from '@floating-ui/react';
import clsx from 'clsx';
import {
  type ChangeEvent,
  type HTMLProps,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  type RefObject,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isPresent } from '../../utils/isPresent';
import { Chip } from '../Chip/Chip';
import { FieldBox } from '../FieldBox/FieldBox';
import { FieldError } from '../FieldError/FieldError';
import { FieldLabel } from '../FieldLabel/FieldLabel';
import type { SelectOption } from '../Select/types';
import type { MultiSelectProps, MultiSelectValue } from './types';

export const MultiSelect = <T extends MultiSelectValue>({
  options,
  value,
  onChange,
  onBlur,
  label,
  helper,
  error,
  placeholder,
  noResultsText,
  allSelectedText,
  visibleOptions,
  testId,
  required = false,
  disabled = false,
}: MultiSelectProps<T>) => {
  const labelId = useId();
  const [isOpen, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<Array<HTMLElement | null>>([]);

  const selectedValues = useMemo(() => new Set(value), [value]);

  const selectedOptions = useMemo(() => {
    const byValue = new Map(options.map((option) => [option.value, option]));
    return value.map((v) => byValue.get(v)).filter(isPresent);
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return options.filter(
      (option) =>
        !selectedValues.has(option.value) && option.label.toLowerCase().includes(query),
    );
  }, [options, search, selectedValues]);

  const searchWidth = useMemo(() => {
    if (!inputRef.current) return 2;
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(inputRef.current);
    const font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const textWidth = measureNaturalWidth(prepareWithSegments(search, font));
    return Math.ceil(Math.max(textWidth + 4, 2));
  }, [search]);

  const floatingVars = useMemo(() => {
    const res: Record<string, number> = {};
    if (isPresent(visibleOptions)) {
      res['--visible-options'] = visibleOptions;
    }
    return res;
  }, [visibleOptions]);

  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    if (!open) {
      setSearch('');
      setActiveIndex(null);
    }
  };

  const { refs, context, floatingStyles } = useFloating({
    open: isOpen,
    onOpenChange: handleOpenChange,
    placement: 'bottom-start',
    middleware: [
      offset(4),
      flip(),
      shift(),
      floatingSize({
        apply({ rects, elements, availableHeight }) {
          elements.floating.style.minWidth = `${rects.reference.width}px`;
          elements.floating.style.setProperty(
            '--available-height',
            `${availableHeight - 10}px`,
          );
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });

  const mergedBoxRef = useMergeRefs([boxRef, refs.setPositionReference]);
  const mergedInputRef = useMergeRefs([inputRef, refs.setReference]);

  const click = useClick(context, {
    toggle: false,
    enabled: !disabled,
  });

  const dismiss = useDismiss(context, {
    ancestorScroll: true,
    escapeKey: true,
    outsidePress: (event) =>
      !(event.target instanceof Node && boxRef.current?.contains(event.target)),
  });

  const role = useRole(context, { role: 'combobox' });

  const listNavigation = useListNavigation(context, {
    listRef,
    activeIndex,
    onNavigate: setActiveIndex,
    virtual: true,
    loop: true,
    enabled: !disabled,
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    click,
    dismiss,
    role,
    listNavigation,
  ]);

  const selectOption = (option: SelectOption<T>) => {
    onChange([...value, option.value]);
    setSearch('');
    setActiveIndex(null);
  };

  const removeValue = (removed: T) => {
    onChange(value.filter((v) => v !== removed));
  };

  const openAndFocus = () => {
    if (disabled) return;
    inputRef.current?.focus();
    handleOpenChange(true);
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    setActiveIndex(null);
    if (!isOpen) handleOpenChange(true);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'Enter': {
        event.preventDefault();
        const activeOption = isPresent(activeIndex)
          ? filteredOptions[activeIndex]
          : undefined;
        if (isOpen && isPresent(activeOption)) {
          selectOption(activeOption);
        }
        break;
      }
      case 'Backspace': {
        const lastOption = selectedOptions.at(-1);
        if (search.length === 0 && isPresent(lastOption)) {
          removeValue(lastOption.value);
        }
        break;
      }
    }
  };

  const handleSearchBlur = () => {
    handleOpenChange(false);
    onBlur?.();
  };

  const keepSearchFocus = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== inputRef.current) {
      event.preventDefault();
    }
  };

  const allSelected =
    options.length > 0 && options.every((option) => selectedValues.has(option.value));
  const emptyText =
    allSelected && isPresent(allSelectedText) ? allSelectedText : noResultsText;
  const showNoResults = filteredOptions.length === 0 && isPresent(emptyText);

  return (
    <>
      <div className="multi-select">
        {isPresent(label) && (
          <FieldLabel required={required} id={labelId} text={label} helper={helper} />
        )}
        <FieldBox
          className={clsx({
            'has-chips': selectedOptions.length > 0,
          })}
          boxRef={mergedBoxRef}
          data-testid={testId}
          disabled={disabled}
          error={isPresent(error)}
          iconRight="arrow-small"
          forceFocusState={isOpen}
          onMouseDown={keepSearchFocus}
          onClick={openAndFocus}
          onInteractionClick={(event) => {
            event.stopPropagation();
            if (isOpen) {
              handleOpenChange(false);
            } else {
              openAndFocus();
            }
          }}
        >
          <div className="chips-container">
            {selectedOptions.map((option) => (
              <Chip
                key={option.key}
                text={option.label}
                onDismiss={
                  disabled
                    ? undefined
                    : (event) => {
                        event.stopPropagation();
                        removeValue(option.value);
                      }
                }
              />
            ))}
            <input
              type="text"
              ref={mergedInputRef}
              value={search}
              disabled={disabled}
              placeholder={selectedOptions.length === 0 ? placeholder : undefined}
              aria-labelledby={isPresent(label) ? labelId : undefined}
              style={{
                minWidth: `${searchWidth}px`,
              }}
              {...getReferenceProps({
                onChange: handleSearchChange,
                onKeyDown: handleSearchKeyDown,
                onBlur: handleSearchBlur,
              })}
            />
          </div>
        </FieldBox>
        <FieldError error={error} />
      </div>
      {isOpen && (filteredOptions.length > 0 || showNoResults) && (
        <FloatingPortal>
          <MultiSelectFloating
            ref={refs.setFloating}
            boxProps={getFloatingProps({
              // a press on the list scrollbar would otherwise blur the search input, which closes the list
              onMouseDown: (event) => {
                event.preventDefault();
              },
              style: {
                position: 'absolute',
                ...floatingStyles,
                ...floatingVars,
              },
            })}
            options={filteredOptions}
            activeIndex={activeIndex}
            listRef={listRef}
            getItemProps={getItemProps}
            noResultsText={showNoResults ? emptyText : undefined}
            onSelect={selectOption}
          />
        </FloatingPortal>
      )}
    </>
  );
};

type FloatingProps<T extends MultiSelectValue> = {
  ref: Ref<HTMLDivElement>;
  boxProps: HTMLProps<HTMLDivElement>;
  options: readonly SelectOption<T>[];
  activeIndex: number | null;
  listRef: RefObject<Array<HTMLElement | null>>;
  getItemProps: ReturnType<typeof useInteractions>['getItemProps'];
  noResultsText?: string;
  onSelect: (option: SelectOption<T>) => void;
};

const MultiSelectFloating = <T extends MultiSelectValue>({
  ref,
  boxProps,
  options,
  activeIndex,
  listRef,
  getItemProps,
  noResultsText,
  onSelect,
}: FloatingProps<T>) => {
  return (
    <div {...boxProps} ref={ref} className="multi-select-floating">
      {options.map((option, index) => {
        const isActive = index === activeIndex;
        return (
          <div
            key={option.key}
            className={clsx('option', {
              active: isActive,
            })}
            ref={(element) => {
              listRef.current[index] = element;
              return () => {
                listRef.current[index] = null;
              };
            }}
            {...getItemProps({
              active: isActive,
              onClick: () => {
                onSelect(option);
              },
            })}
          >
            <span>{option.label}</span>
          </div>
        );
      })}
      {isPresent(noResultsText) && (
        <div className="empty">
          <span>{noResultsText}</span>
        </div>
      )}
    </div>
  );
};
