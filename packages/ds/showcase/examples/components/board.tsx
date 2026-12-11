import { useState } from "react";
import { Board, Stack, Text, type BoardCard } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STAGES = [
  { id: "new", title: "New" },
  { id: "quoted", title: "Quoted" },
  { id: "booked", title: "Booked" },
  { id: "done", title: "Done" },
];
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => ({ id: d.toLowerCase(), title: d }));

function useCards(initial: BoardCard[]) {
  const [cards, setCards] = useState(initial);
  const move = (ids: string[], lane: string, beforeId?: string) =>
    setCards((all) => {
      const moved = all.filter((c) => ids.includes(c.id)).map((c) => ({ ...c, lane }));
      const rest = all.filter((c) => !ids.includes(c.id));
      const at = beforeId ? rest.findIndex((c) => c.id === beforeId) : -1;
      return at < 0 ? [...rest, ...moved] : [...rest.slice(0, at), ...moved, ...rest.slice(at)];
    });
  return [cards, move] as const;
}

function Jobs() {
  const [opened, setOpened] = useState<string>();
  const [cards, move] = useCards([
    { id: "j1", lane: "new", title: "Leak under the prep sink", emphasis: { tone: "danger", label: "Urgent" }, meta: [{ name: "Due", label: "Today" }], avatar: { name: "Noor Haddad" } },
    { id: "j2", lane: "new", title: "Boiler service", meta: [{ name: "Due", label: "In 3 days" }] },
    { id: "j3", lane: "quoted", title: "Rewire the back office and replace the consumer unit before the inspection", avatar: { name: "Kofi Mensah" } },
    { id: "j4", lane: "quoted", title: "Quote for a second bathroom", emphasis: { tone: "warning", label: "Overdue" }, meta: [{ name: "Due", label: "Yesterday" }], avatar: { name: "Ada Okafor" } },
    { id: "j5", lane: "booked", title: "Replace the extractor fan", meta: [{ name: "Booked", label: "Thursday, 9:00" }], avatar: { name: "Bea Lindqvist" } },
    { id: "j6", lane: "done", title: "Fix the shop door closer" },
  ]);
  const title = cards.find((c) => c.id === opened)?.title;
  return (
    <Stack gap="sm">
      <Board aria-label="Jobs by stage" lanes={STAGES} cards={cards} onMove={move} onAction={setOpened} />
      <Text as="p" tone="secondary" aria-live="polite">
        {title ? `Opened ${title}` : "Press a card to open it"}
      </Text>
    </Stack>
  );
}

/** For someone who may open jobs but not move them: no onMove, so no drag handle, no Move menu and no drag. */
function ReadOnly() {
  const [opened, setOpened] = useState<string>();
  const cards: BoardCard[] = [
    { id: "r1", lane: "new", title: "Leak under the prep sink", emphasis: { tone: "danger", label: "Urgent" }, meta: [{ name: "Due", label: "Today" }], avatar: { name: "Noor Haddad" } },
    { id: "r2", lane: "new", title: "Boiler service" },
    { id: "r3", lane: "quoted", title: "Quote for a second bathroom", meta: [{ name: "Due", label: "Friday" }] },
    { id: "r4", lane: "booked", title: "Replace the extractor fan", avatar: { name: "Bea Lindqvist" } },
  ];
  const title = cards.find((c) => c.id === opened)?.title;
  return (
    <Stack gap="sm">
      <Board aria-label="Jobs by stage, read-only" lanes={STAGES} cards={cards} onAction={setOpened} />
      <Text as="p" tone="secondary" aria-live="polite">
        {title ? `Opened ${title}` : "Press a card to open it"}
      </Text>
    </Stack>
  );
}

function Week() {
  const [cards, move] = useCards(WEEK.slice(0, 5).map((d, i) => ({ id: `w${i}`, lane: d.id, title: ["Site visit", "Quote follow-up", "Install", "Inspection", "Invoice run"][i]! })));
  return <Board aria-label="This week" lanes={WEEK} cards={cards} onMove={move} />;
}

export default [
  { name: "Stages", render: () => <Jobs /> },
  { name: "Seven lanes scroll sideways", render: () => <Week /> },
  { name: "Read-only", render: () => <ReadOnly /> },
  { name: "Loading", render: () => <Board aria-label="Jobs by stage" lanes={STAGES} cards={[]} state="loading" /> },
] satisfies Example[];
