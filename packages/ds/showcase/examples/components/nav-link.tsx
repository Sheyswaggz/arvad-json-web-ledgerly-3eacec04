import {
  CompassIcon,
  GraduationCapIcon,
  HomeIcon,
} from "../../../src/icons/index.js";
import { NavLink, navLinkOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Header links",
    render: () => (
      <div className="showcase-row">
        <NavLink href="#home" icon={<HomeIcon />}>
          Home
        </NavLink>
        <NavLink href="#explore" icon={<CompassIcon />} isCurrent>
          Explore
        </NavLink>
        <NavLink href="#learning" icon={<GraduationCapIcon />}>
          My learning
        </NavLink>
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-row">
        {STATES.map((s) => (
          <NavLink key={s} href="#degrees" data-ds-state={s}>
            {s || "rest"}
          </NavLink>
        ))}
        <NavLink href="#current" isCurrent>
          current
        </NavLink>
      </div>
    ),
  },
  {
    name: "Sizes",
    render: () => (
      <div className="showcase-row">
        {navLinkOptions.size.map((s) => (
          <NavLink key={s} size={s} href="#business" isCurrent={s === "sm"}>
            For business
          </NavLink>
        ))}
      </div>
    ),
  },
] satisfies Example[];
