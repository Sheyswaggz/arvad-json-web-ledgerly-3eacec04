import { Fragment } from "react";
import { t } from "../client/i18n";
import { appleKeyboard, chordParts } from "./keys";
import "./KeyChord.css";

/** One key as printed: the symbols an Apple keyboard prints carry their spoken names for screen readers. */
function Key({ token, apple }: { token: string; apple: boolean }) {
  if (token === "mod")
    return apple ? (
      <kbd className="shell-key">
        <span aria-hidden="true">⌘</span>
        <span className="ds-visually-hidden">{t("shell.keys.command")}</span>
      </kbd>
    ) : (
      <kbd className="shell-key">{t("shell.keys.ctrl")}</kbd>
    );
  if (token === "shift")
    return apple ? (
      <kbd className="shell-key">
        <span aria-hidden="true">⇧</span>
        <span className="ds-visually-hidden">{t("shell.keys.shift")}</span>
      </kbd>
    ) : (
      <kbd className="shell-key">{t("shell.keys.shift")}</kbd>
    );
  return <kbd className="shell-key">{token}</kbd>;
}

/** A shortcut's keys, each in its key cap; a sequence reads "G then D". */
export function KeyChord({ keys }: { keys: string }) {
  const apple = appleKeyboard();
  return (
    <span className="shell-key-chord">
      {chordParts(keys).map((chord, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="shell-key-then">{t("shell.shortcuts.then")}</span>}
          <kbd className="shell-key-group">
            {chord.map((token, j) => (
              <Key key={j} token={token} apple={apple} />
            ))}
          </kbd>
        </Fragment>
      ))}
    </span>
  );
}
