import { useState } from "react";
import { CheckIcon, MapPinIcon, ReceiptIcon, WarningIcon } from "../../../src/icons/index.js";
import { Stack, Text, Timeline, type TimelineTone } from "../../../src/index.js";
import type { Example } from "../../types.js";

const TONES: TimelineTone[] = ["neutral", "primary", "success", "warning", "danger", "info"];

const TICKETS = [
  { id: "t-311", title: "Refund approved for order #48213", time: "Today, 10:42 AM", description: "Credited to the card ending 4421.", tone: "success" as const },
  { id: "t-308", title: "Customer replied about the late delivery", time: "Today, 9:05 AM", tone: "info" as const },
  { id: "t-297", title: "Ticket escalated to the billing team", time: "Yesterday, 4:18 PM", description: "Waiting on a second approval.", tone: "warning" as const },
];

function OpensRecords() {
  const [opened, setOpened] = useState<string>();
  const title = TICKETS.find((t) => t.id === opened)?.title;
  return (
    <Stack gap="sm">
      <Timeline aria-label="Ticket activity" events={TICKETS} onAction={setOpened} />
      <Text as="p" tone="secondary" aria-live="polite">
        {title ? `Opened ${title}` : "Press an event to open it"}
      </Text>
    </Stack>
  );
}

export default [
  {
    name: "Order tracking",
    render: () => (
      <div className="showcase-stack">
        <Timeline
          aria-label="Order #48213"
          events={[
            { id: "placed", title: "Order placed", time: <time dateTime="2026-03-09T09:14">Mar 9, 9:14 AM</time>, tone: "primary", icon: <ReceiptIcon /> },
            { id: "delay", title: "Delayed at the warehouse", time: "Mar 10, 6:02 PM", description: "High demand; new estimate Thursday.", tone: "warning", icon: <WarningIcon /> },
            { id: "transit", title: "In transit", time: "Mar 11, 8:30 AM", description: "Left the Chicago sorting centre.", tone: "info", icon: <MapPinIcon /> },
            { id: "delivered", title: "Delivered", time: "Mar 12, 2:47 PM", tone: "success", icon: <CheckIcon /> },
          ]}
        />
      </div>
    ),
  },
  {
    name: "Tones (dots)",
    render: () => (
      <div className="showcase-stack">
        <Timeline
          aria-label="Course activity"
          events={TONES.map((t, i) => ({
            id: t,
            tone: t,
            title: ["Joined the discussion", "Earned a badge", "Passed Quiz 3", "Assignment due tomorrow", "Peer review rejected", "New module released"][i % 6],
            time: `${i + 1}d ago`,
          }))}
        />
      </div>
    ),
  },
  { name: "Rows that open their record", render: () => <OpensRecords /> },
  {
    name: "Rows that link to their record",
    render: () => (
      <div className="showcase-stack">
        <Timeline aria-label="Ticket activity with links" events={TICKETS.map((t) => ({ ...t, href: `#${t.id}` }))} />
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <div className="showcase-stack">
        <Timeline aria-label="Recent activity" events={[]} state="loading" />
      </div>
    ),
  },
] satisfies Example[];
