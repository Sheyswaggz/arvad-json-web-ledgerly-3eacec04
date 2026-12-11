"use client";
import type { ReactNode } from "react";
import type { Key } from "react-aria-components";
import { ChevronDownIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { Button } from "../button/Button.js";
import type { ButtonVariantProps } from "../button/variants.js";
import { IconButton } from "../icon-button/IconButton.js";
import { Menu, MenuItem, MenuTrigger } from "../menu/Menu.js";
import { splitButtonAttributes, splitButtonCopy } from "./variants.js";

export interface SplitButtonAction {
  id: string;
  label: string;
  icon?: ReactNode;
}

export interface SplitButtonProps extends Pick<ButtonVariantProps, "emphasis" | "size"> {
  /** The main action's label. */
  children: string;
  onPress?: () => void;
  /** The related actions in the menu. */
  actions: SplitButtonAction[];
  onAction?: (id: string) => void;
  isDisabled?: boolean;
  className?: string;
}

/** The main action beside a menu of related ones; the menu button is named after the action. See GUIDE.md. */
export function SplitButton({ children, onPress, actions, onAction, emphasis, size, isDisabled, className }: SplitButtonProps) {
  const { className: root, ...data } = splitButtonAttributes({});
  return (
    <span {...data} className={cx(root, className)}>
      <Button emphasis={emphasis} size={size} onPress={onPress} isDisabled={isDisabled}>
        {children}
      </Button>
      <MenuTrigger>
        <IconButton label={splitButtonCopy.more.replace("{action}", children)} isDisabled={isDisabled}>
          <ChevronDownIcon />
        </IconButton>
        <Menu placement="bottom end" onAction={(key: Key) => onAction?.(String(key))}>
          {actions.map((a) => (
            <MenuItem key={a.id} id={a.id} icon={a.icon}>
              {a.label}
            </MenuItem>
          ))}
        </Menu>
      </MenuTrigger>
    </span>
  );
}
