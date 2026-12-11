import { useState } from "react";
import {
  Link,
  Property,
  PropertyList,
  PropertySelect,
  PropertyTags,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATUS = [
  { id: "new", label: "New" },
  { id: "open", label: "Open" },
  { id: "pending", label: "Pending" },
  { id: "solved", label: "Solved" },
];
const PRIORITY = [
  { id: "low", label: "Low" },
  { id: "normal", label: "Normal" },
  { id: "high", label: "High" },
  { id: "urgent", label: "Urgent" },
];
const QUEUE = [
  { id: "billing", label: "Billing" },
  { id: "accounts", label: "Accounts" },
  { id: "technical", label: "Technical" },
];
const PEOPLE = [
  { id: "rosa", label: "Rosa Delgado", detail: "Billing" },
  { id: "theo", label: "Theo Brandt", detail: "Billing" },
  { id: "aiko", label: "Aiko Tanaka", detail: "Technical" },
];

function Ticket() {
  const [tags, setTags] = useState(["payments", "refund"]);
  return (
    <PropertyList aria-label="Ticket details">
      <Property label="Status">
        <PropertySelect options={STATUS} defaultValue="open" />
      </Property>
      <Property label="Priority">
        <PropertySelect options={PRIORITY} defaultValue="urgent" />
      </Property>
      <Property label="Queue">
        <PropertySelect options={QUEUE} defaultValue="billing" />
      </Property>
      <Property label="Assignee">
        <PropertySelect options={PEOPLE} defaultValue="rosa" />
      </Property>
      <Property label="Requester">Hannah Whitfield, Linden Bakery</Property>
      <Property label="Order">
        <Link href="#order-4471">Order 4471</Link>
      </Property>
      <Property label="Opened">
        <time dateTime="2026-12-02T09:15">Today, 09:15</time>
      </Property>
      <Property label="Solve by">Today, 12:40</Property>
      <Property label="Tags">
        <PropertyTags
          values={tags}
          onRemove={(v) => setTags((all) => all.filter((t) => t !== v))}
          onAdd={(v) => setTags((all) => [...all, v])}
        />
      </Property>
    </PropertyList>
  );
}

export default [
  { name: "Ticket details", render: () => <Ticket /> },
  {
    name: "A long label in a side panel",
    render: () => (
      <div className="showcase-stack">
        <PropertyList aria-label="Deal details">
          <Property label="Stage">
            <PropertySelect options={STATUS} defaultValue="open" />
          </Property>
          <Property label="Expected annual contract value after the renewal discount">
            48,000 a year, invoiced quarterly
          </Property>
          <Property label="Owner">Rosa Delgado</Property>
        </PropertyList>
      </div>
    ),
  },
  {
    name: "States: hovered, focused, nothing chosen, read-only tags",
    render: () => (
      <PropertyList aria-label="Task details">
        <Property label="Hovered">
          <PropertySelect
            options={STATUS}
            defaultValue="pending"
            data-ds-state="hovered"
          />
        </Property>
        <Property label="Focused">
          <PropertySelect
            options={STATUS}
            defaultValue="new"
            data-ds-state="focusVisible"
          />
        </Property>
        <Property label="Assignee">
          <PropertySelect options={PEOPLE} />
        </Property>
        <Property label="Disabled">
          <PropertySelect options={QUEUE} defaultValue="technical" isDisabled />
        </Property>
        <Property label="Labels">
          <PropertyTags values={["onboarding", "billing page"]} />
        </Property>
      </PropertyList>
    ),
  },
] satisfies Example[];
