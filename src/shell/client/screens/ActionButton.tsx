import { Button, LinkButton } from "@app/ds";
import type { ReactNode } from "react";
import { AppIcon } from "../../kit/icon";
import { t, type MessageKey } from "../i18n";
import { holds, useScreenHost, type ScreenHostValue } from "./context";
import type { CopyKey, ScreenAction } from "./spec";

/** A press as it draws: its label and icon, and where it goes or what it runs. */
export interface Press {
  label: string;
  icon?: string;
  /** An app path or, with `external`, a URL opened in a new tab. */
  href?: string;
  external?: true;
  onPress?: () => void;
}

/** The path of a custom screen. */
export const screenPath = (id: string) => `/screens/${id}`;

/**
 * A press for this person, or null when it is hidden: an owner's action without its permission, a screen whose
 * sources they may read none of, or a link the definition does not declare.
 */
export function pressOf(
  action: ScreenAction,
  host: Pick<ScreenHostValue, "actions" | "registry" | "permissions">,
): Press | null {
  switch (action.kind) {
    case "action": {
      const entry = host.actions.entry(action.action);
      if (!entry || !host.actions.allowed(action.action)) return null;
      return {
        label: t(entry.label as MessageKey),
        icon: entry.icon,
        onPress: () => host.actions.run(action.action),
      };
    }
    case "screen": {
      const entry = host.registry.screens[action.screen];
      if (!entry) return null;
      const shown =
        entry.permissions.length === 0 || entry.permissions.some((p) => holds(host.permissions, p));
      return shown
        ? {
            label: t(entry.title as MessageKey),
            icon: entry.icon,
            href: screenPath(action.screen),
          }
        : null;
    }
    case "link": {
      const entry = host.registry.links[action.link];
      return entry
        ? {
            label: t(entry.label as MessageKey),
            href: entry.url,
            external: true,
          }
        : null;
    }
  }
}

const EMPHASIS = {
  primary: "filled",
  secondary: "outlined",
  quiet: "text",
} as const;

/** Whether a press shows for this person, for a section that lays out only the presses that remain. */
export function usePress(action: ScreenAction | "none"): Press | null {
  const host = useScreenHost();
  return action === "none" ? null : pressOf(action, host);
}

/**
 * A press: hidden without its permission; an owner's action (navigate, API or dialog), another screen, or a declared
 * link (a new tab, rel="noopener noreferrer"). `label` replaces the press's own label (a composed block's button).
 */
export function ActionButton({
  action,
  emphasis,
  label,
}: {
  action: ScreenAction;
  emphasis: "primary" | "secondary" | "quiet";
  label?: CopyKey;
}): ReactNode {
  const press = usePress(action);
  if (!press) return null;
  const text = label ? t(label as MessageKey) : press.label;
  const icon = press.icon ? <AppIcon id={press.icon} size="sm" /> : undefined;
  if (press.href)
    return (
      <LinkButton
        href={press.href}
        emphasis={EMPHASIS[emphasis]}
        leadingIcon={icon}
        {...(press.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {text}
      </LinkButton>
    );
  return (
    <Button emphasis={EMPHASIS[emphasis]} leadingIcon={icon} onPress={press.onPress}>
      {text}
    </Button>
  );
}
