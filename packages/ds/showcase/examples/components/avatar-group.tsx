import { AvatarGroup, avatarGroupOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const portrait = (skin: string, hair: string, shirt: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><circle cx="32" cy="26" r="13" fill="${skin}"/><path d="M18 24c0-10 7-15 14-15s14 5 14 15c-3-5-8-7-14-7s-11 2-14 7z" fill="${hair}"/><path d="M8 64c2-14 12-20 24-20s22 6 24 20z" fill="${shirt}"/></svg>`,
  )}`;
const COHORT = [
  { name: "Amara Okafor", src: portrait("#8d5524", "#1b1b1b", "#2f6f9f", "#d9e8f5") },
  { name: "Kenji Watanabe" },
  { name: "Lucía Fernández", src: portrait("#e0ac69", "#5a3825", "#9c4f2e", "#f6e3d4") },
  { name: "Priya Raman" },
  { name: "Noah Schmidt" },
  { name: "Fatima Zahra" },
  { name: "Ibrahim Musa" },
  { name: "Chloe Martin" },
  { name: "Mateo Rossi" },
];

export default [
  {
    name: "Sizes with overflow",
    render: () => (
      <div className="showcase-stack">
        {avatarGroupOptions.size.map((s) => (
          <AvatarGroup key={s} size={s} people={COHORT} label="Study group members" />
        ))}
        <AvatarGroup people={COHORT.slice(0, 3)} label="Instructors" />
      </div>
    ),
  },
] satisfies Example[];
