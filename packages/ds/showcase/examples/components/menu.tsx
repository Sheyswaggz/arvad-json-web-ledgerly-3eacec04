import {
  CopyIcon,
  DownloadIcon,
  EditIcon,
  MoreHorizontalIcon,
  ShareIcon,
  TrashIcon,
} from "../../../src/icons/index.js";
import {
  Button,
  Menu,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
  SubmenuTrigger,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Actions",
    render: () => (
      <div className="showcase-row">
        <Menu frame="inline" aria-label="Course actions">
          <MenuItem id="rename" icon={<EditIcon />} shortcut="⌘R">
            Rename
          </MenuItem>
          <MenuItem
            id="copy"
            icon={<CopyIcon />}
            shortcut="⌘C"
            data-ds-state="focused"
          >
            Copy link
          </MenuItem>
          <MenuItem
            id="download"
            icon={<DownloadIcon />}
            data-ds-state="focusVisible"
          >
            Download certificate
          </MenuItem>
          <MenuItem id="share" icon={<ShareIcon />} isDisabled>
            Share to LinkedIn
          </MenuItem>
          <MenuSeparator />
          <MenuItem id="remove" icon={<TrashIcon />} tone="danger">
            Remove from list
          </MenuItem>
        </Menu>
      </div>
    ),
  },
  {
    name: "Sections and selection",
    render: () => (
      <div className="showcase-row">
        <Menu frame="inline" aria-label="Sort and view">
          <MenuSection
            title="Sort by"
            selectionMode="single"
            defaultSelectedKeys={["relevance"]}
          >
            <MenuItem id="relevance">Relevance</MenuItem>
            <MenuItem id="newest" data-ds-state="focused">
              Newest
            </MenuItem>
            <MenuItem id="rating" description="4.5 stars and up first">
              Highest rated
            </MenuItem>
          </MenuSection>
          <MenuSeparator />
          <MenuSection
            title="Show"
            selectionMode="multiple"
            defaultSelectedKeys={["free", "certs"]}
          >
            <MenuItem id="free" data-ds-state="focused">
              Free courses
            </MenuItem>
            <MenuItem id="certs">With certificates</MenuItem>
            <MenuItem id="subtitles">With subtitles</MenuItem>
          </MenuSection>
        </Menu>
      </div>
    ),
  },
  {
    name: "Trigger and submenu",
    render: () => (
      <MenuTrigger>
        <Button
          emphasis="text"
          aria-label="More actions"
          leadingIcon={<MoreHorizontalIcon />}
        />
        <Menu>
          <MenuItem id="open">Open course</MenuItem>
          <SubmenuTrigger>
            <MenuItem id="share">Share</MenuItem>
            <Menu>
              <MenuItem id="email">Email</MenuItem>
              <MenuItem id="linkedin">LinkedIn</MenuItem>
            </Menu>
          </SubmenuTrigger>
        </Menu>
      </MenuTrigger>
    ),
  },
] satisfies Example[];
