"use client";
import { useRef, useState, type ReactNode, type Ref } from "react";
import {
  Button as AriaButton,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
  VisuallyHidden,
  type Key,
  type ListBoxItemProps,
  type PopoverProps,
  type SelectProps as AriaSelectProps,
} from "react-aria-components";
import { CheckIcon, ChevronDownIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  FieldAdornment,
  FieldControl,
  FieldHelp,
  FieldLabel,
  FieldNecessity,
  type FieldTextProps,
} from "../field/FieldParts.js";
import { useFieldFrame, type FieldFrameVariants } from "../field/frame.js";
import { fieldSlots } from "../field/variants.js";
import { LoadingIndicator } from "../loading-indicator/LoadingIndicator.js";
import {
  selectAttributes,
  selectCopy,
  selectSlots,
  type SelectVariantProps,
} from "./variants.js";

const COPY = { placeholder: "Choose an option" } as const;

export interface SelectPopoverProps
  extends
    Omit<PopoverProps, "className" | "style" | "children">,
    SelectVariantProps {
  children: ReactNode;
}

/** The overlay surface of a select or combo box; holds a ListBox of SelectItem. */
export function SelectPopover({
  selection,
  children,
  ...rest
}: SelectPopoverProps) {
  const { className, ...data } = selectAttributes({ selection });
  return (
    <Popover
      offset={4}
      placement="bottom start"
      {...rest}
      {...data}
      className={className}
    >
      {children}
    </Popover>
  );
}

/** The list's row while fetched options load: a spinner and the loading label, inside a busy region. */
export function SelectLoadingRow({
  label = selectCopy.loading,
}: {
  label?: string;
}) {
  return (
    <div aria-busy="true" className={selectSlots.option}>
      <LoadingIndicator size="sm" label={label} />
    </div>
  );
}

/** The spinner a picker's field shows while its options load; decorative, the list names what is loading. */
export function SelectLoadingAdornment() {
  return (
    <FieldAdornment>
      <LoadingIndicator size="sm" hideLabel />
    </FieldAdornment>
  );
}

export interface SelectPanelProps extends SelectVariantProps {
  /** Names the list for assistive technology. */
  label: string;
  children: ReactNode;
  /** Keys of the selected options. */
  defaultSelectedKeys?: Iterable<Key>;
  onSelectionChange?: (keys: Set<Key>) => void;
  /** loading shows a loading row in place of the options while they are fetched. */
  state?: "ready" | "loading";
  /** What is loading. Default "Loading options". */
  loadingLabel?: string;
}

/** The select's list surface rendered in place, for pickers inside a page or dialog. */
export function SelectPanel({
  selection,
  label,
  children,
  defaultSelectedKeys,
  onSelectionChange,
  state = "ready",
  loadingLabel,
}: SelectPanelProps) {
  const { className, ...data } = selectAttributes({ selection });
  const loading = state === "loading";
  return (
    <div {...data} className={className}>
      <ListBox
        aria-label={label}
        selectionMode="single"
        disallowEmptySelection
        defaultSelectedKeys={defaultSelectedKeys}
        onSelectionChange={(keys) =>
          onSelectionChange?.(new Set(keys === "all" ? [] : keys))
        }
        renderEmptyState={
          loading ? () => <SelectLoadingRow label={loadingLabel} /> : undefined
        }
        className={selectSlots.list}
      >
        {loading ? [] : children}
      </ListBox>
    </div>
  );
}

export interface SelectItemProps<T extends object> extends Omit<
  ListBoxItemProps<T>,
  "className" | "style" | "children"
> {
  children: ReactNode;
  /** A second line: a level, a duration, a price. */
  detail?: ReactNode;
  /** Static states for docs: hovered, selected, focusVisible. */
  "data-ds-state"?: string;
}

/** One option of a Select or ComboBox. */
export function SelectItem<T extends object>({
  children,
  detail,
  ...rest
}: SelectItemProps<T>) {
  return (
    <ListBoxItem
      textValue={typeof children === "string" ? children : undefined}
      {...rest}
      className={selectSlots.option}
    >
      <span className={selectSlots.check} aria-hidden="true">
        <CheckIcon />
      </span>
      <span className={selectSlots.optionText}>
        <span>{children}</span>
        {detail && <span className={selectSlots.optionDetail}>{detail}</span>}
      </span>
    </ListBoxItem>
  );
}

export interface SelectProps<T extends object>
  extends
    Omit<
      AriaSelectProps<T, "single">,
      "className" | "style" | "children" | "selectionMode"
    >,
    FieldFrameVariants,
    FieldTextProps,
    SelectVariantProps {
  /** SelectItem elements, or a function of each item in items. */
  children: ReactNode | ((item: T) => ReactNode);
  items?: Iterable<T>;
  /** loading: the options are being fetched; the field shows a spinner and the open list a loading row. */
  state?: "ready" | "loading";
  /** What is loading. Default "Loading options". */
  loadingLabel?: string;
  className?: string;
  "data-ds-state"?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Picks one option from a popover list, in the shared field frame. */
export function Select<T extends object>({
  label,
  labelHidden,
  description,
  errorMessage,
  necessityIndicator,
  requiredText,
  optionalText,
  placeholder,
  items,
  children,
  selection,
  appearance,
  placement,
  case: labelCase,
  size,
  state = "ready",
  loadingLabel,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: SelectProps<T>) {
  const loading = state === "loading";
  const [own, setOwn] = useState<Key | null>(
    rest.defaultValue ?? rest.defaultSelectedKey ?? null,
  );
  const [open, setOpen] = useState(Boolean(rest.defaultOpen));
  const value =
    rest.value !== undefined
      ? rest.value
      : rest.selectedKey !== undefined
        ? rest.selectedKey
        : own;
  const controlRef = useRef<HTMLDivElement>(null);
  const frame = useFieldFrame({
    labelHidden,
    appearance,
    placement,
    case: labelCase,
    size,
    dsState,
    filled: value != null,
    raised: open || rest.isOpen,
  });
  const necessity = {
    isRequired: rest.isRequired,
    necessityIndicator,
    requiredText,
    optionalText,
  };
  return (
    <AriaSelect
      ref={ref}
      {...rest}
      {...frame.rootProps}
      className={cx(frame.className, className)}
      onChange={(next) => {
        setOwn(next);
        rest.onChange?.(next);
      }}
      onOpenChange={(next) => {
        setOpen(next);
        rest.onOpenChange?.(next);
      }}
    >
      {frame.floating ? (
        <VisuallyHidden>
          <Label>{label}</Label>
        </VisuallyHidden>
      ) : (
        <FieldLabel visuallyHidden={labelHidden} {...necessity}>
          {label}
        </FieldLabel>
      )}
      <FieldControl ref={controlRef} {...frame.controlProps}>
        <AriaButton className={fieldSlots.trigger}>
          <span className={fieldSlots.inputArea}>
            {frame.floating && (
              <span className={fieldSlots.label} aria-hidden="true">
                <span>{label}</span>
                <FieldNecessity {...necessity} />
              </span>
            )}
            <SelectValue
              className={({ isPlaceholder }) =>
                cx(
                  fieldSlots.input,
                  fieldSlots.value,
                  isPlaceholder && fieldSlots.valuePlaceholder,
                )
              }
            >
              {({ isPlaceholder, selectedText }) =>
                isPlaceholder
                  ? frame.floating && !frame.raised
                    ? ""
                    : (placeholder ?? COPY.placeholder)
                  : selectedText
              }
            </SelectValue>
          </span>
          {loading && <SelectLoadingAdornment />}
          <FieldAdornment>
            <ChevronDownIcon />
          </FieldAdornment>
        </AriaButton>
      </FieldControl>
      <FieldHelp description={description} errorMessage={errorMessage} />
      <SelectPopover selection={selection} triggerRef={controlRef}>
        <ListBox
          items={loading ? [] : items}
          renderEmptyState={
            loading
              ? () => <SelectLoadingRow label={loadingLabel} />
              : undefined
          }
          className={selectSlots.list}
        >
          {loading ? [] : children}
        </ListBox>
      </SelectPopover>
    </AriaSelect>
  );
}
