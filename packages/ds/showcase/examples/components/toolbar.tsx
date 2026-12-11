import { IndentIcon, LinkIcon, MaximizeIcon, OutdentIcon, ZoomInIcon, ZoomOutIcon } from "../../../src/icons/index.js";
import { IconButton, ToggleButton, Toolbar, ToolbarSeparator } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Text formatting",
    render: () => (
      <Toolbar aria-label="Text formatting">
        <ToggleButton defaultSelected>Bold</ToggleButton>
        <ToggleButton>Italic</ToggleButton>
        <ToggleButton>Underline</ToggleButton>
        <ToolbarSeparator />
        <IconButton label="Indent">
          <IndentIcon />
        </IconButton>
        <IconButton label="Outdent">
          <OutdentIcon />
        </IconButton>
        <ToolbarSeparator />
        <IconButton label="Insert link">
          <LinkIcon />
        </IconButton>
      </Toolbar>
    ),
  },
  {
    name: "Vertical",
    render: () => (
      <div className="showcase-row">
        <Toolbar aria-label="Plan view" orientation="vertical">
          <IconButton label="Zoom in">
            <ZoomInIcon />
          </IconButton>
          <IconButton label="Zoom out">
            <ZoomOutIcon />
          </IconButton>
          <ToolbarSeparator />
          <IconButton label="Fit to screen">
            <MaximizeIcon />
          </IconButton>
        </Toolbar>
      </div>
    ),
  },
] satisfies Example[];
