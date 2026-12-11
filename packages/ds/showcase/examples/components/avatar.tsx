import { CheckIcon, PlusIcon, WarningIcon } from "../../../src/icons/index.js";
import { Avatar, avatarOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

// A drawn portrait as a data URI, so the showcase needs no network.
const portrait = (skin: string, hair: string, shirt: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><circle cx="32" cy="26" r="13" fill="${skin}"/><path d="M18 24c0-10 7-15 14-15s14 5 14 15c-3-5-8-7-14-7s-11 2-14 7z" fill="${hair}"/><path d="M8 64c2-14 12-20 24-20s22 6 24 20z" fill="${shirt}"/></svg>`,
  )}`;
const PEOPLE = [
  { name: "Amara Okafor", src: portrait("#8d5524", "#1b1b1b", "#2f6f9f", "#d9e8f5") },
  { name: "Lucía Fernández", src: portrait("#e0ac69", "#5a3825", "#9c4f2e", "#f6e3d4") },
  { name: "Kenji Watanabe" },
  { name: "Priya Raman" },
  { name: "Noah Schmidt" },
  { name: "Fatima Zahra" },
  { name: "Ibrahim Musa" },
];

export default [
  {
    name: "Sizes: picture and initials",
    render: () => (
      <div className="showcase-stack">
        {avatarOptions.size.map((s) => (
          <div key={s} className="showcase-row">
            {PEOPLE.slice(0, 4).map((p) => (
              <Avatar key={p.name} name={p.name} src={p.src} size={s} />
            ))}
          </div>
        ))}
      </div>
    ),
  },
  {
    // Every badge tone on every avatar tone: the surface ring keeps the badge apart even when the tones match.
    name: "Badges on every tone",
    render: () => (
      <div className="showcase-stack">
        {avatarOptions.badgeTone
          .filter((b) => b !== "none")
          .map((b) => (
            <div key={b} className="showcase-row">
              {avatarOptions.tone.map((t, i) => (
                <Avatar
                  key={t}
                  name={PEOPLE[i % PEOPLE.length].name}
                  tone={t}
                  badge={{ tone: b, icon: b === "warning" ? <WarningIcon /> : b === "primary" ? <PlusIcon /> : <CheckIcon />, label: `${b} badge` }}
                />
              ))}
              <Avatar name="Amara Okafor" size="lg" badge={{ tone: b, icon: <CheckIcon /> }} />
              <Avatar name="Amara Okafor" size="sm" badge={{ tone: b }} />
            </div>
          ))}
      </div>
    ),
  },
  {
    name: "Categorical tones",
    render: () => (
      <div className="showcase-row">
        {avatarOptions.tone.map((t, i) => (
          <Avatar key={t} name={PEOPLE[i % PEOPLE.length].name} tone={t} size="lg" />
        ))}
        {avatarOptions.shape.map((s) => (
          <Avatar key={s} name="Northwind University" tone="neutral" shape={s} size="lg" />
        ))}
      </div>
    ),
  },
  {
    name: "Loading: a placeholder at every size",
    render: () => (
      <div className="showcase-row">
        {avatarOptions.size.map((s) => (
          <Avatar key={s} name="" state="loading" loadingLabel="Loading reviewer" size={s} />
        ))}
      </div>
    ),
  },
] satisfies Example[];
