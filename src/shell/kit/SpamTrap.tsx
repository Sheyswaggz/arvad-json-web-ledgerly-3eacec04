import { useState, type ReactNode } from "react";
import { t } from "../client/i18n";

/** What a public form sends with its write so the shell's spam guard can judge it. */
export interface SpamGuardFields {
  /** The hidden field's text; a person leaves it empty. */
  trap: string;
  /** Milliseconds from the form opening (or the last reset) to the send. */
  elapsedMs: number;
}

/**
 * The client half of the spam guard for a public write: a field only bots fill, kept out of sight, out of the tab
 * order and away from screen readers, and the time since the form opened. Put `field` inside the form and send
 * `guard()` with the write; `reset()` starts the clock again for another send.
 */
export function useSpamTrap(): { field: ReactNode; guard(): SpamGuardFields; reset(): void } {
  const [trap, setTrap] = useState("");
  const [opened, setOpened] = useState(() => performance.now());
  return {
    field: (
      <span className="ds-visually-hidden" aria-hidden="true">
        <label>
          {t("shell.spamTrap.label")}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
        </label>
      </span>
    ),
    guard: () => ({
      trap,
      elapsedMs: Math.min(86_400_000, Math.max(0, Math.round(performance.now() - opened))),
    }),
    reset: () => {
      setTrap("");
      setOpened(performance.now());
    },
  };
}
