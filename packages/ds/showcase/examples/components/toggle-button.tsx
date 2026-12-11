import { BellIcon, BookmarkIcon } from "../../../src/icons/index.js";
import { ToggleButton, toggleButtonOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Selection",
    render: () => (
      <div className="showcase-stack">
        {toggleButtonOptions.selection.map((selection) => (
          <div key={selection} className="showcase-row">
            <ToggleButton selection={selection} icon={<BookmarkIcon />}>
              Save for later
            </ToggleButton>
            <ToggleButton selection={selection} icon={<BookmarkIcon />} defaultSelected>
              Save for later
            </ToggleButton>
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {[false, true].map((selected) => (
          <div key={String(selected)} className="showcase-row">
            {STATES.map((s) => (
              <ToggleButton key={s} data-ds-state={s} defaultSelected={selected}>
                {s || "rest"}
              </ToggleButton>
            ))}
            <ToggleButton isDisabled defaultSelected={selected}>
              disabled
            </ToggleButton>
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "Sizes",
    render: () => (
      // One size per row: controls side by side share a height.
      <div className="showcase-stack">
        {toggleButtonOptions.size.map((s) => (
          <div key={s} className="showcase-row">
            <ToggleButton size={s} icon={<BellIcon />} defaultSelected>
              Notify me
            </ToggleButton>
            <ToggleButton size={s}>Mute thread</ToggleButton>
          </div>
        ))}
      </div>
    ),
  },
] satisfies Example[];
