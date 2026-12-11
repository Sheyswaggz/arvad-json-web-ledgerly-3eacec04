// Loading delay. A load that finishes within about 150 ms reads as instant;
// a skeleton that flashes up for less than that reads as flicker. Skeletons
// and loading regions therefore wait this long before they show, and hide at
// once when the load ends.

/** How long a loading placeholder waits before it shows, in milliseconds. */
export const LOADING_DELAY_MS = 150;

let current = LOADING_DELAY_MS;

/** The wait every skeleton uses unless it is given its own delay. */
export function loadingDelay(): number {
  return current;
}

/**
 * Changes that wait for the whole page: 0 shows placeholders at once (screenshots, visual tests and the
 * showcase, which capture a page right after it loads).
 */
export function setLoadingDelay(ms: number): void {
  current = Number.isFinite(ms) && ms > 0 ? ms : 0;
}

export interface DelayedFlag {
  /** Turns the flag on after the delay (off at once when `active` is false). */
  set(active: boolean): void;
  /** Cancels a pending turn-on; call it when the owner goes away. */
  dispose(): void;
}

/**
 * A boolean that turns on only after `delayMs` of being asked to, and off
 * immediately. `onChange` hears every change, never a repeat of the same value.
 */
export function createDelayedFlag(
  delayMs: number,
  onChange: (on: boolean) => void,
): DelayedFlag {
  let on = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const emit = (next: boolean) => {
    if (next === on) return;
    on = next;
    onChange(next);
  };
  return {
    set(active) {
      if (!active) {
        cancel();
        emit(false);
        return;
      }
      if (on || timer !== undefined) return;
      if (delayMs <= 0) {
        emit(true);
        return;
      }
      timer = setTimeout(() => {
        timer = undefined;
        emit(true);
      }, delayMs);
    },
    dispose: cancel,
  };
}
