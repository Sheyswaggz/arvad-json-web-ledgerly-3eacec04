"use client";
import {
  createContext,
  isValidElement,
  useContext,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  Button as AriaButton,
  Input,
  ListBox,
  Select as AriaSelect,
  SelectValue,
  TextField,
  type Key,
} from "react-aria-components";
import { ChevronDownIcon, PlusIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { Button } from "../button/Button.js";
import { buttonOptions } from "../button/variants.js";
import { SelectItem, SelectPopover } from "../select/Select.js";
import { selectSlots } from "../select/variants.js";
import { Tag, TagGroup } from "../tag/TagGroup.js";
import {
  propertyListAttributes,
  propertyListCopy,
  propertyListSlots as slots,
} from "./variants.js";

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
const textEmphasis =
  buttonOptions.emphasis.find((e) => e === "text") ?? buttonOptions.emphasis[0];

/** The property a value belongs to: its label's id and text, which name the value's control. */
const PropertyContext = createContext<{
  labelId: string;
  label: string;
} | null>(null);

export interface PropertyListProps {
  /** Property elements. */
  children: ReactNode;
  /** Names the list when no heading does ("Ticket details"). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
  ref?: Ref<HTMLDListElement>;
}

/** A record's properties, one line each: the label, then the value, edited in place. See GUIDE.md. */
export function PropertyList({
  children,
  className,
  ref,
  ...rest
}: PropertyListProps) {
  const { className: root, ...data } = propertyListAttributes({});
  return (
    <dl ref={ref} {...rest} {...data} className={cx(root, className)}>
      {children}
    </dl>
  );
}

export interface PropertyProps {
  /** One or two words: Status, Assignee, Due. */
  label: string;
  /** Plain text, a PropertySelect or PropertyTags. */
  children: ReactNode;
}

/** One line of a property list. Every value but a quiet select or tags sits where a quiet select's text starts. */
export function Property({ label, children }: PropertyProps) {
  const labelId = useId();
  return (
    <div className={slots.row}>
      <dt id={labelId} className={slots.label}>
        {label}
      </dt>
      <dd className={slots.value}>
        <PropertyContext.Provider value={{ labelId, label }}>
          {/* A quiet select and tags pad themselves; every other value (text, a link, a time, an avatar, a
              stack) takes the text inset, so all values start at one edge. */}
          {isValidElement(children) && (children.type === PropertySelect || children.type === PropertyTags) ? (
            children
          ) : (
            <span className={slots.text}>{children}</span>
          )}
        </PropertyContext.Provider>
      </dd>
    </div>
  );
}

export interface PropertyOption {
  id: string;
  label: string;
  /** A second line in the list: a team, an email. */
  detail?: string;
}

export interface PropertySelectProps {
  options: PropertyOption[];
  /** The chosen option's id; null for none. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (id: string) => void;
  /** Shown when nothing is chosen. Default "None". */
  placeholder?: string;
  isDisabled?: boolean;
  /** Static states for docs: hovered, focusVisible. */
  "data-ds-state"?: string;
}

/** A property's value as a quiet select: a borderless small trigger that opens the select's list. Named by its property's label. */
export function PropertySelect({
  options,
  value,
  defaultValue,
  onChange,
  placeholder = propertyListCopy.choose,
  isDisabled,
  "data-ds-state": dsState,
}: PropertySelectProps) {
  const property = useContext(PropertyContext);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <AriaSelect
      aria-labelledby={property?.labelId}
      selectedKey={value}
      defaultSelectedKey={defaultValue ?? undefined}
      onSelectionChange={(key: Key | null) =>
        key !== null && onChange?.(String(key))
      }
      placeholder={placeholder}
      isDisabled={isDisabled}
    >
      <AriaButton
        ref={triggerRef}
        className={slots.trigger}
        data-ds-state={dsState}
      >
        <SelectValue
          className={({ isPlaceholder }) =>
            cx(slots.triggerValue, isPlaceholder && slots.placeholder)
          }
        >
          {({ isPlaceholder, selectedText }) => (isPlaceholder ? placeholder : selectedText)}
        </SelectValue>
        <span className={slots.chevron} aria-hidden="true">
          <ChevronDownIcon />
        </span>
      </AriaButton>
      <SelectPopover triggerRef={triggerRef}>
        <ListBox items={options} className={selectSlots.list}>
          {(o) => (
            <SelectItem id={o.id} textValue={o.label} detail={o.detail}>
              {o.label}
            </SelectItem>
          )}
        </ListBox>
      </SelectPopover>
    </AriaSelect>
  );
}

export interface PropertyTagsProps {
  values: string[];
  /** Removes a tag. Without it the tags are read-only. */
  onRemove?: (value: string) => void;
  /** Adds a tag the person typed. Without it there is no Add control. */
  onAdd?: (value: string) => void;
  /** The Add control's label. Default "Add". */
  addLabel?: string;
  /** The remove buttons' accessible name. Default "Remove". */
  removeLabel?: string;
}

/** A property's value as small chips with an inline Add control that becomes a small input; Enter adds, Escape cancels. */
export function PropertyTags({
  values,
  onRemove,
  onAdd,
  addLabel = propertyListCopy.add,
  removeLabel = propertyListCopy.remove,
}: PropertyTagsProps) {
  const property = useContext(PropertyContext);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const addRef = useRef<HTMLButtonElement>(null);
  // Enter and Escape return focus to Add; leaving the input (Tab, a click elsewhere) only closes it.
  const close = (refocus: boolean) => {
    setAdding(false);
    setDraft("");
    if (refocus) requestAnimationFrame(() => addRef.current?.focus());
  };
  const name = fill(propertyListCopy.addTo, {
    label: property?.label ?? "",
  }).trim();
  return (
    <div className={slots.tags}>
      {values.length > 0 && (
        <TagGroup
          aria-labelledby={property?.labelId}
          size="sm"
          removeLabel={removeLabel}
          onRemove={
            onRemove
              ? (keys) => [...keys].forEach((k) => onRemove(String(k)))
              : undefined
          }
        >
          {values.map((v) => (
            <Tag key={v} id={v}>
              {v}
            </Tag>
          ))}
        </TagGroup>
      )}
      {onAdd &&
        (adding ? (
          <TextField
            aria-label={name}
            value={draft}
            onChange={setDraft}
            autoFocus
            onBlur={() => close(false)}
          >
            <Input
              className={slots.input}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const next = draft.trim();
                  if (next && !values.includes(next)) onAdd(next);
                  close(true);
                } else if (e.key === "Escape") close(true);
              }}
            />
          </TextField>
        ) : (
          <Button
            ref={addRef}
            emphasis={textEmphasis}
            size="sm"
            leadingIcon={<PlusIcon />}
            aria-label={name}
            onPress={() => setAdding(true)}
          >
            {addLabel}
          </Button>
        ))}
    </div>
  );
}
