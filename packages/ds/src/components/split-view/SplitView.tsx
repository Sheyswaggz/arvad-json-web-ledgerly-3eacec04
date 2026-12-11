"use client";
import type { ReactNode, Ref } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "../../icons/index.js";
import { useLocale } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { Button } from "../button/Button.js";
import { buttonOptions } from "../button/variants.js";
import { splitViewAttributes, splitViewCopy, splitViewSlots as slots } from "./variants.js";

export interface SplitViewProps {
  /** The list (a GridList, a ListBox, a Table). */
  list: ReactNode;
  /** The open item's detail; null or undefined when nothing is open. */
  detail?: ReactNode;
  /** Names the list's region ("Tickets"). */
  listLabel: string;
  /** Names the detail's region (the open item's title). */
  detailLabel?: string;
  /** Closes the detail on phones (Back); the app clears the open item and returns focus to it in the list. */
  onBack?: () => void;
  /** The Back button's text; default "Back". */
  backLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const textEmphasis = buttonOptions.emphasis.find((e) => e === "text") ?? buttonOptions.emphasis[0];

/** A list beside the detail of the item open in it; on phones one pane at a time, with Back. See GUIDE.md. */
export function SplitView({ list, detail, listLabel, detailLabel, onBack, backLabel = splitViewCopy.back, className, ref }: SplitViewProps) {
  const open = detail !== null && detail !== undefined;
  const { className: root, ...data } = splitViewAttributes({ showing: open ? "detail" : "list" });
  const { direction } = useLocale();
  const BackIcon = direction === "rtl" ? ArrowRightIcon : ArrowLeftIcon;
  return (
    <div ref={ref} {...data} className={cx(root, className)}>
      <section aria-label={listLabel} className={slots.list}>
        {list}
      </section>
      {open && (
        <section aria-label={detailLabel} className={slots.detail}>
          {onBack && (
            <span className={slots.back}>
              <Button emphasis={textEmphasis} leadingIcon={<BackIcon />} onPress={onBack}>
                {backLabel}
              </Button>
            </span>
          )}
          {detail}
        </section>
      )}
    </div>
  );
}
