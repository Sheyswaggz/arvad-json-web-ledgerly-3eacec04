import { BookmarkIcon, CloseIcon, MoreHorizontalIcon, PlayIcon, ShareIcon } from "../../../src/icons/index.js";
import { IconButton, iconButtonOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Emphases",
    render: () => (
      <div className="showcase-row">
        {iconButtonOptions.emphasis.map((e) => (
          <IconButton key={e} emphasis={e} label={`Bookmark course (${e})`}>
            <BookmarkIcon />
          </IconButton>
        ))}
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {iconButtonOptions.emphasis.map((e) => (
          <div key={e} className="showcase-row">
            {STATES.map((s) => (
              <IconButton key={s} emphasis={e} data-ds-state={s} label={`Share lesson, ${s || "rest"}`}>
                <ShareIcon />
              </IconButton>
            ))}
            <IconButton emphasis={e} isDisabled label="Share lesson, disabled">
              <ShareIcon />
            </IconButton>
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
        {iconButtonOptions.size.map((s) => (
          <div key={s} className="showcase-row">
            <IconButton size={s} label="More options">
              <MoreHorizontalIcon />
            </IconButton>
            <IconButton size={s} emphasis="filled" label="Play lecture">
              <PlayIcon />
            </IconButton>
            <IconButton size={s} label="Dismiss">
              <CloseIcon />
            </IconButton>
          </div>
        ))}
      </div>
    ),
  },
] satisfies Example[];
