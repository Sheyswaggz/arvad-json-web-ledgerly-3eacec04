import { useState } from "react";
import { Tag, TagGroup, tagOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const TOPICS = ["Data science", "Python", "Product management", "UX design", "Cloud computing", "Finance"];

function Removable() {
  const [skills, setSkills] = useState(["SQL", "Tableau", "Excel", "Statistics"]);
  return (
    <TagGroup
      label="Skills on your profile"
      description="Remove a skill to stop seeing it in recommendations."
      onRemove={(keys) => setSkills((s) => s.filter((k) => !keys.has(k)))}
    >
      {skills.map((s) => (
        <Tag key={s} id={s}>
          {s}
        </Tag>
      ))}
    </TagGroup>
  );
}

export default [
  {
    name: "Selectable filters, by size",
    render: () => (
      <div className="showcase-stack">
        {tagOptions.size.map((s) => (
          <TagGroup key={s} label={`Topics (${s})`} size={s} selectionMode="multiple" defaultSelectedKeys={["Python", "UX design"]}>
            {TOPICS.map((t) => (
              <Tag key={t} id={t}>
                {t}
              </Tag>
            ))}
          </TagGroup>
        ))}
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <TagGroup aria-label="Tag states" disabledKeys={["disabled"]} selectionMode="single" defaultSelectedKeys={["selected"]}>
        <Tag id="rest">Rest</Tag>
        <Tag id="hovered" data-ds-state="hovered">Hovered</Tag>
        <Tag id="pressed" data-ds-state="pressed">Pressed</Tag>
        <Tag id="focus" data-ds-state="focusVisible">Focused</Tag>
        <Tag id="selected">Selected</Tag>
        <Tag id="disabled">Disabled</Tag>
      </TagGroup>
    ),
  },
  { name: "Removable", render: () => <Removable /> },
] satisfies Example[];
