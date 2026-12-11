import { SearchIcon } from "../../../src/icons/index.js";
import { ComboBox, SelectItem } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;
const SKILLS = [
  { id: "python", name: "Python" },
  { id: "sql", name: "SQL" },
  { id: "ux", name: "UX research" },
  { id: "pm", name: "Product management" },
  { id: "ml", name: "Machine learning" },
];

export default [
  {
    name: "Filtering",
    render: () => (
      <div className="showcase-stack">
        <ComboBox label="Skill to learn" defaultItems={SKILLS} placeholder="Start typing a skill" leadingIcon={<SearchIcon />} description="We'll suggest courses that teach it">
          {(item) => <SelectItem id={item.id}>{item.name}</SelectItem>}
        </ComboBox>
        <ComboBox label="University" defaultInputValue="Lakeside University" isRequired>
          <SelectItem id="lakeside">Lakeside University</SelectItem>
          <SelectItem id="riverside">Riverside University</SelectItem>
        </ComboBox>
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <ComboBox key={s} data-ds-state={s} label="City" placeholder="Search cities" description={s || "rest"}>
            <SelectItem id="nairobi">Nairobi</SelectItem>
            <SelectItem id="lima">Lima</SelectItem>
          </ComboBox>
        ))}
        <ComboBox label="City" defaultInputValue="Atlantis" isInvalid errorMessage="No city matches Atlantis. Check the spelling.">
          <SelectItem id="athens">Athens</SelectItem>
        </ComboBox>
        <ComboBox label="City" defaultInputValue="Lima" isDisabled>
          <SelectItem id="lima">Lima</SelectItem>
        </ComboBox>
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <div className="showcase-stack">
        <ComboBox label="Instructor" defaultInputValue="Nak" state="loading" loadingLabel="Loading instructors" leadingIcon={<SearchIcon />}>
          {[]}
        </ComboBox>
      </div>
    ),
  },
] satisfies Example[];
