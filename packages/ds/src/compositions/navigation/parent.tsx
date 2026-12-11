"use client";
import { useEffect, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "../../icons/index.js";
import { navigationSlots as slots } from "./variants.js";

/**
 * A parent item's open state: open while the current page is one of its children (or the parent's own
 * address), and as the person chooses. Arriving at one of its pages opens it again. The first render
 * depends only on the current page, so the server, the boot frame and the client draw the same state.
 */
export function useParentOpen(
  within: boolean,
): [boolean, (open: boolean) => void] {
  const [choice, setChoice] = useState<boolean | null>(null);
  useEffect(() => {
    if (within) setChoice(null);
  }, [within]);
  return [choice ?? within, setChoice];
}

/** The disclosure's chevron: down while closed, up while open. */
export function ParentChevron({ open }: { open: boolean }) {
  return (
    <span className={slots.chevron} aria-hidden="true">
      {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
    </span>
  );
}
