"use client";
import { useContext, type MouseEvent } from "react";
import { OverlayTriggerStateContext } from "react-aria-components";

/** Frames to wait for a closing panel's exit transition before focus moves on regardless. */
const MAX_FRAMES = 120;

/**
 * Focus on the page's main region (the skip link's target) once the panel has left the page: a closing modal
 * hands focus back to its trigger first, and the destination takes it from there.
 */
function focusMainOnceClosed(panel: Element) {
  let frames = 0;
  const step = () => {
    if (panel.isConnected && ++frames < MAX_FRAMES)
      return void requestAnimationFrame(step);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>("main[tabindex]")
        ?.focus({ preventScroll: true }),
    );
  };
  requestAnimationFrame(step);
}

/**
 * A capturing click handler (links stop the click's propagation) for a list of destinations inside a modal
 * drawer or sheet: choosing a destination closes the panel and moves focus to the new page's main region. A click
 * with a modifier (a new tab or window) leaves the panel open. `close` closes a controlled panel; inside a
 * DialogTrigger the trigger's own state closes it.
 */
export function useCloseOnDestination(close?: () => void) {
  const trigger = useContext(OverlayTriggerStateContext);
  const closePanel = close ?? (trigger ? () => trigger.close() : undefined);
  return (event: MouseEvent<HTMLElement>) => {
    const panel = event.currentTarget;
    const link = (event.target as Element).closest?.("a[href]");
    if (!closePanel || !link || !panel.contains(link)) return;
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    // The panel closes after the click is dispatched: closed during its capture phase, it would leave the page
    // before the link's own handler navigates within the app.
    setTimeout(() => {
      closePanel();
      focusMainOnceClosed(panel);
    });
  };
}
