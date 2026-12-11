"use client";
import { createContext, useContext, type ReactNode } from "react";
import { cx } from "../../lib/cx.js";
import { ui } from "../navigation/shared.js";
import { actionBarAttributes, actionBarCopy, actionBarSlots as slots, type ActionBarArrange, type ActionBarHideFrom, type ActionBarLead, type ActionBarStyle } from "./variants.js";

const Inside = createContext(false);

export interface ActionBarProps {
  /** The actions, main action last. */
  children: ReactNode;
  /** A price or count beside the actions. */
  summary?: ReactNode;
  /** What the summary is; default from the definition when a summary is given. */
  lead?: ActionBarLead;
  /** Override the definition's style. */
  style?: ActionBarStyle;
  /** Hide the bar from this breakpoint up, where the page shows the same actions in a side panel. */
  hideFrom?: ActionBarHideFrom;
  /** end (default): the actions at the bar's end. fill: one group of controls across the bar, stacked. */
  arrange?: ActionBarArrange;
  /** The region's name. */
  label?: string;
  className?: string;
}

/**
 * The page's actions in a region that sticks to the bottom of the viewport. Pair it with the
 * viewport setting interactive-widget=resizes-content so it rides above the on-screen keyboard.
 */
export function ActionBar({ children, summary, lead, style, hideFrom, arrange, label = actionBarCopy.label, className }: ActionBarProps) {
  const nested = useContext(Inside);
  if (nested) return <>{children}</>;
  const configured = ui.footer.actionBar;
  const { className: root, ...data } = actionBarAttributes({
    style: style ?? configured.style,
    lead: lead ?? (summary ? (configured.summary === "none" ? "count" : configured.summary) : "none"),
    hideFrom,
    arrange,
  });
  return (
    <Inside.Provider value={true}>
      <div role="region" aria-label={label} {...data} className={cx(root, className)}>
        <div className={slots.inner}>
          {summary && <p className={slots.summary}>{summary}</p>}
          <div className={slots.actions}>{children}</div>
        </div>
      </div>
    </Inside.Provider>
  );
}
