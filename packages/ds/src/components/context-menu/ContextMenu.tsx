"use client";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Menu as AriaMenu, Popover, type Key } from "react-aria-components";
import { MenuItem } from "../menu/Menu.js";
import { menuAttributes, menuSlots } from "../menu/variants.js";

export interface ContextMenuAction {
  id: string;
  label: string;
  icon?: ReactNode;
  /** "danger" for destructive actions. */
  tone?: "default" | "danger";
}

export interface ContextMenuProps {
  /** The element the menu belongs to: a row, a card, a file. It must be focusable, so the keyboard can open the menu. */
  children: ReactNode;
  /** Names the menu ("Actions for March receipt.pdf"). */
  label: string;
  actions: ContextMenuAction[];
  onAction: (id: string) => void;
}

/**
 * The actions for an element, opened by right-click or long-press, or by Shift+F10 or the Menu key when
 * the element has focus. The menu opens beside the element and returns focus to it. A context menu is
 * hidden by nature: the same actions must also be reachable from a visible control. See GUIDE.md.
 */
export function ContextMenu({ children, label, actions, onAction }: ContextMenuProps) {
  const target = useRef<HTMLSpanElement>(null);
  // The element inside the target that had focus (or was pressed) when the menu opened; focus returns to it.
  const origin = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const show = () => {
    origin.current = document.activeElement instanceof HTMLElement && target.current?.contains(document.activeElement) ? document.activeElement : null;
    setOpen(true);
  };
  const change = (next: boolean) => {
    setOpen(next);
    if (!next) requestAnimationFrame(() => origin.current?.focus());
  };
  const { className: root, ...data } = menuAttributes({});
  return (
    <>
      <span
        ref={target}
        onContextMenu={(e: MouseEvent) => {
          e.preventDefault();
          show();
        }}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
            e.preventDefault();
            show();
          }
        }}
      >
        {children}
      </span>
      <Popover triggerRef={target} isOpen={open} onOpenChange={change} placement="bottom start" offset={4} {...data} className={root}>
        <AriaMenu
          aria-label={label}
          autoFocus="first"
          className={menuSlots.list}
          onAction={(key: Key) => onAction(String(key))}
          onClose={() => change(false)}
        >
          {actions.map((a) => (
            <MenuItem key={a.id} id={a.id} icon={a.icon} tone={a.tone}>
              {a.label}
            </MenuItem>
          ))}
        </AriaMenu>
      </Popover>
    </>
  );
}
