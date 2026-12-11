import { Select, SelectItem, SelectPanel, Text, selectOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;
const LANGUAGES = [
  { id: "en", name: "English" },
  { id: "es", name: "Spanish" },
  { id: "fr", name: "French" },
  { id: "pt", name: "Portuguese" },
  { id: "hi", name: "Hindi" },
];

export default [
  {
    name: "Choices",
    render: () => (
      <div className="showcase-stack">
        <Select label="Subtitle language" items={LANGUAGES} defaultValue="es" description="Subtitles appear on every lecture video">
          {(item) => <SelectItem id={item.id}>{item.name}</SelectItem>}
        </Select>
        <Select label="Sort courses by" placeholder="Most relevant" isRequired>
          <SelectItem id="relevant">Most relevant</SelectItem>
          <SelectItem id="rated">Highest rated</SelectItem>
          <SelectItem id="new">Newest</SelectItem>
        </Select>
      </div>
    ),
  },
  {
    // The day names the row, so each select's label is read by screen readers only ("Monday opens").
    name: "Labels read by screen readers only",
    render: () => (
      <div className="showcase-stack">
        {["Monday", "Tuesday"].map((day) => (
          <div key={day} className="showcase-row" data-hours-row="">
            <Text role="label.lg">{day}</Text>
            <Select label={`${day} opens`} labelHidden placeholder="Opens" defaultValue="09:00">
              <SelectItem id="08:00">8:00</SelectItem>
              <SelectItem id="09:00">9:00</SelectItem>
              <SelectItem id="10:00">10:00</SelectItem>
            </Select>
            <Select label={`${day} closes`} labelHidden placeholder="Closes">
              <SelectItem id="17:00">17:00</SelectItem>
              <SelectItem id="18:00">18:00</SelectItem>
            </Select>
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <Select key={s} data-ds-state={s} label="Course level" description={s || "rest"}>
            <SelectItem id="beginner">Beginner</SelectItem>
            <SelectItem id="advanced">Advanced</SelectItem>
          </Select>
        ))}
        <Select label="Billing country" isInvalid errorMessage="Choose the country on your billing address.">
          <SelectItem id="ng">Nigeria</SelectItem>
          <SelectItem id="in">India</SelectItem>
        </Select>
        <Select label="Course level" isDisabled defaultValue="beginner">
          <SelectItem id="beginner">Beginner</SelectItem>
        </Select>
      </div>
    ),
  },
  {
    name: "Options",
    render: () => (
      <div className="showcase-row">
        {selectOptions.selection.map((selection) => (
          <SelectPanel key={selection} selection={selection} label="Reminder frequency" defaultSelectedKeys={["weekly"]}>
            <SelectItem id="daily" detail="A short reminder each evening">
              Daily
            </SelectItem>
            <SelectItem id="weekly" detail="A summary every Monday">
              Weekly
            </SelectItem>
            <SelectItem id="monthly" data-ds-state="hovered">
              Monthly
            </SelectItem>
            <SelectItem id="focus" data-ds-state="focusVisible">
              Every two weeks
            </SelectItem>
            <SelectItem id="never" isDisabled>
              Never (required for certificates)
            </SelectItem>
          </SelectPanel>
        ))}
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <div className="showcase-stack">
        <Select label="Course language" state="loading" loadingLabel="Loading languages" items={[] as { id: string; name: string }[]}>
          {(item) => <SelectItem id={item.id}>{item.name}</SelectItem>}
        </Select>
        <SelectPanel label="Course language" state="loading" loadingLabel="Loading languages">
          {[]}
        </SelectPanel>
      </div>
    ),
  },
] satisfies Example[];
