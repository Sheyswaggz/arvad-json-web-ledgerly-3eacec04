import {
  Button,
  Calendar,
  DialogTrigger,
  Menu,
  MenuItem,
  MenuTrigger,
  NumberField,
  Popover,
} from "@app/ds";
import { ChevronDownIcon } from "@app/ds/icons";
import type { CalendarDate } from "@internationalized/date";
import { useState } from "react";

// A draft's side-panel values, each edited in place from the value itself: a quiet button that opens a menu, a
// calendar or a number box, so the panel stays one line per property.

interface PickOption {
  id: string;
  label: string;
}

/** One property chosen from a short list. */
export function PickProperty({
  name,
  value,
  options,
  selected,
  onPick,
  isDisabled,
}: {
  /** What the property is, for the button's accessible name. */
  name: string;
  value: string;
  options: readonly PickOption[];
  selected: string;
  onPick: (id: string) => void;
  isDisabled?: boolean;
}) {
  return (
    <MenuTrigger>
      <Button
        emphasis="text"
        size="sm"
        trailingIcon={<ChevronDownIcon />}
        aria-label={`${name}: ${value}`}
        isDisabled={isDisabled}
      >
        {value}
      </Button>
      <Menu
        selectionMode="single"
        selectedKeys={[selected]}
        onAction={(key) => key !== selected && onPick(String(key))}
      >
        {options.map((o) => (
          <MenuItem key={o.id} id={o.id}>
            {o.label}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
}

/** One day, picked on a calendar; Clear sets it back to none. */
export function DateProperty({
  name,
  value,
  date,
  today,
  clearLabel,
  onPick,
}: {
  name: string;
  value: string;
  date: CalendarDate | null;
  /** The day the calendar opens on when no day is set: today on the app's clock. */
  today: CalendarDate;
  clearLabel: string;
  onPick: (date: CalendarDate | null) => void;
}) {
  return (
    <DialogTrigger>
      <Button
        emphasis="text"
        size="sm"
        trailingIcon={<ChevronDownIcon />}
        aria-label={`${name}: ${value}`}
      >
        {value}
      </Button>
      <Popover
        title={name}
        actions={(close) =>
          date && (
            <Button
              emphasis="text"
              size="sm"
              onPress={() => {
                onPick(null);
                close();
              }}
            >
              {clearLabel}
            </Button>
          )
        }
      >
        <Calendar
          aria-label={name}
          {...(date ? { defaultValue: date } : { defaultFocusedValue: today })}
          onChange={(d) => onPick(d)}
        />
      </Popover>
    </DialogTrigger>
  );
}

/** One number, typed in a small box and saved with Save. */
export function NumberProperty({
  name,
  value,
  number,
  saveLabel,
  onSave,
  minValue,
  maxValue,
  formatOptions,
}: {
  name: string;
  value: string;
  number: number;
  saveLabel: string;
  onSave: (n: number) => void;
  minValue?: number;
  maxValue?: number;
  formatOptions?: Intl.NumberFormatOptions;
}) {
  const [draft, setDraft] = useState(number);
  return (
    <DialogTrigger onOpenChange={(open) => open && setDraft(number)}>
      <Button
        emphasis="text"
        size="sm"
        trailingIcon={<ChevronDownIcon />}
        aria-label={`${name}: ${value}`}
      >
        {value}
      </Button>
      <Popover
        title={name}
        actions={(close) => (
          <Button
            emphasis="filled"
            size="sm"
            onPress={() => {
              if (Number.isFinite(draft)) onSave(draft);
              close();
            }}
          >
            {saveLabel}
          </Button>
        )}
      >
        <NumberField
          label={name}
          value={draft}
          onChange={setDraft}
          minValue={minValue}
          maxValue={maxValue}
          formatOptions={formatOptions}
          autoFocus
        />
      </Popover>
    </DialogTrigger>
  );
}
