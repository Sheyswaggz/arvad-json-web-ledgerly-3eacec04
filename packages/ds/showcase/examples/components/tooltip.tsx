import { BookmarkIcon, DownloadIcon } from "../../../src/icons/index.js";
import { Button, Tooltip, TooltipTrigger } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Open",
    render: () => (
      <div className="showcase-row">
        <Button emphasis="text" aria-label="Download for offline" leadingIcon={<DownloadIcon />} />
        <Tooltip frame="inline">Download for offline</Tooltip>
      </div>
    ),
  },
  {
    name: "On hover and focus",
    render: () => (
      <div className="showcase-row">
        <TooltipTrigger>
          <Button
            emphasis="text"
            aria-label="Save course"
            leadingIcon={<BookmarkIcon />}
          />
          <Tooltip>Save course</Tooltip>
        </TooltipTrigger>
      </div>
    ),
  },
] satisfies Example[];
