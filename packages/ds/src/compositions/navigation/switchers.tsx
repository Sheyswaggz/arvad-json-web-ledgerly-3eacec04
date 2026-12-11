"use client";
import { useEffect, useState } from "react";
import type { Selection } from "react-aria-components";
import { Button } from "../../components/button/Button.js";
import { IconButton } from "../../components/icon-button/IconButton.js";
import { Menu, MenuItem, MenuTrigger } from "../../components/menu/Menu.js";
import {
  GlobeIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "../../icons/index.js";
import { setAppearance, system } from "../../lib/system.js";
import { navigationCopy } from "./variants.js";
import { emphasisOf, ui } from "./shared.js";

type Mode = "light" | "dark" | "system";
const MODE_ICONS = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon,
} as const;

function first(keys: Selection): string | undefined {
  return keys === "all"
    ? undefined
    : (keys.values().next().value as string | undefined);
}

/** Light, dark or the device setting. Renders nothing in a single-mode system. */
export function AppearanceSwitcher({
  label = navigationCopy.appearance,
  size = "md",
}: {
  label?: string;
  /** The trigger's size, matching the controls beside it (sm in a header's meta row). Default md. */
  size?: "sm" | "md";
}) {
  const [mode, setMode] = useState<Mode>("system");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("ds-appearance");
      if (saved === "light" || saved === "dark" || saved === "system")
        setMode(saved);
    } catch {
      // Storage can be unavailable; the switcher starts at the device setting.
    }
  }, []);
  if (system.modes.length < 2) return null;
  const names = ui.copy.appearance;
  const Current = MODE_ICONS[mode];
  return (
    <MenuTrigger>
      <IconButton size={size} label={`${label}: ${names[mode]}`}>
        <Current />
      </IconButton>
      <Menu
        aria-label={label}
        placement="bottom end"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[mode]}
        onSelectionChange={(keys) => {
          const next = first(keys) as Mode | undefined;
          if (!next) return;
          setMode(next);
          setAppearance({ mode: next });
        }}
      >
        {(["light", "dark", "system"] as const).map((m) => {
          const Glyph = MODE_ICONS[m];
          return (
            <MenuItem key={m} id={m} icon={<Glyph />}>
              {names[m]}
            </MenuItem>
          );
        })}
      </Menu>
    </MenuTrigger>
  );
}

export interface Locale {
  code: string;
  label: string;
}

/** A language menu; the trigger shows the current language. */
export function LocaleSwitcher({
  locales,
  value,
  onChange,
  label = navigationCopy.language,
  size = "md",
}: {
  locales?: Locale[];
  value?: string;
  onChange?: (code: string) => void;
  label?: string;
  /** The trigger's size, matching the controls beside it (sm in a header's meta row). Default md. */
  size?: "sm" | "md";
}) {
  const list = locales?.length ? locales : [{ code: "en", label: "English" }];
  const [current, setCurrent] = useState(value ?? list[0].code);
  const currentLabel =
    list.find((l) => l.code === current)?.label ?? list[0].label;
  return (
    <MenuTrigger>
      <Button
        emphasis={emphasisOf("text")}
        size={size}
        leadingIcon={<GlobeIcon />}
        aria-label={`${label}: ${currentLabel}`}
      >
        {currentLabel}
      </Button>
      <Menu
        aria-label={label}
        placement="bottom end"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[current]}
        onSelectionChange={(keys) => {
          const next = first(keys);
          if (!next) return;
          setCurrent(next);
          onChange?.(next);
        }}
      >
        {list.map((l) => (
          <MenuItem key={l.code} id={l.code}>
            {l.label}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
}
