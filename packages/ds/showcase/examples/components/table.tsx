import { useMemo, useState } from "react";
import type { SortDescriptor } from "react-aria-components";
import { Badge, Cell, Column, DataGrid, Row, Table, TableBody, TableHeader, tableOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const ENROLLMENTS = [
  { id: 1, learner: "Amara Okafor", course: "Machine Learning", progress: 92, score: 97.5, status: "On track" },
  { id: 2, learner: "Kenji Watanabe", course: "Data Analytics", progress: 48, score: 81.25, status: "Behind" },
  { id: 3, learner: "Lucía Fernández", course: "UX Design", progress: 100, score: 94, status: "Completed" },
  { id: 4, learner: "Priya Raman", course: "Programming Foundations", progress: 67, score: 88.75, status: "On track" },
  { id: 5, learner: "Noah Schmidt", course: "Cloud Fundamentals", progress: 12, score: 72, status: "At risk" },
];
type Key = "learner" | "course" | "progress" | "score";
const TONE = { "On track": "info", Behind: "warning", Completed: "success", "At risk": "danger" } as const;

function Enrollments({ overflow, selected, state }: { overflow?: (typeof tableOptions.overflow)[number]; selected?: number[]; state?: "ready" | "loading" }) {
  const [sort, setSort] = useState<SortDescriptor>({ column: "progress", direction: "descending" });
  const rows = useMemo(() => {
    const k = sort.column as Key;
    return [...ENROLLMENTS].sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * (sort.direction === "descending" ? -1 : 1));
  }, [sort]);
  return (
    <Table aria-label="Enrollments" state={state} overflow={overflow} selectionMode="multiple" defaultSelectedKeys={selected ?? [3]} sortDescriptor={sort} onSortChange={setSort}>
      <TableHeader>
        <Column id="learner" isRowHeader allowsSorting>
          Learner
        </Column>
        <Column id="course" allowsSorting>
          Course
        </Column>
        <Column id="progress" allowsSorting numeric>
          Progress
        </Column>
        <Column id="score" allowsSorting numeric>
          Avg. score
        </Column>
        <Column id="status">Status</Column>
      </TableHeader>
      <TableBody items={rows}>
        {(r) => (
          <Row id={r.id} data-ds-state={r.id === 2 ? "hovered" : undefined}>
            <Cell>{r.learner}</Cell>
            <Cell>{r.course}</Cell>
            <Cell numeric>{`${r.progress}%`}</Cell>
            <Cell numeric>{r.score.toFixed(2)}</Cell>
            <Cell>
              <Badge kind="label" emphasis="tonal" tone={TONE[r.status as keyof typeof TONE]}>
                {r.status}
              </Badge>
            </Cell>
          </Row>
        )}
      </TableBody>
    </Table>
  );
}

// DataGrid: a large set, virtualised; the app sorts (here in memory; a module sorts on the server).
const STATES = ["Open", "Scheduled", "Done"];
let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const JOBS = Array.from({ length: 10_000 }, (_, i) => ({
  id: `job-${i + 1}`,
  job: `Job ${String(i + 1).padStart(5, "0")}`,
  customer: ["Linden Bakery", "Harbour Street Studio", "Northfield Repairs", "Elm Row Dental"][i % 4]!,
  state: STATES[Math.floor(random() * 3)]!,
  amount: Math.floor(random() * 100_000) / 100,
}));
type JobKey = "job" | "customer" | "state" | "amount";

function Jobs() {
  const [sort, setSort] = useState<SortDescriptor>({ column: "job", direction: "ascending" });
  const rows = useMemo(() => {
    const k = sort.column as JobKey;
    return [...JOBS].sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * (sort.direction === "descending" ? -1 : 1));
  }, [sort]);
  return (
    <DataGrid
      aria-label="Jobs"
      columns={[
        { id: "job", label: "Job", sortable: true, defaultWidth: 160 },
        { id: "customer", label: "Customer", sortable: true, defaultWidth: 220 },
        { id: "state", label: "State", sortable: true },
        { id: "amount", label: "Amount", sortable: true, numeric: true },
      ]}
      rows={rows}
      renderCell={(row, id) => (id === "amount" ? row.amount.toFixed(2) : String(row[id as JobKey]))}
      sortDescriptor={sort}
      onSortChange={setSort}
    />
  );
}

export default [
  { name: "Data grid: 10,000 rows, column menus, resizing", render: () => <Jobs /> },
  { name: "Sortable, selectable (second row hovered)", render: () => <Enrollments /> },
  { name: "Loading", render: () => <Enrollments state="loading" /> },
  {
    // A value with no break opportunity (an id, a code) wraps inside its cell, and inside its card on phones.
    name: "Long unbroken values",
    render: () => (
      <Table aria-label="Shipments">
        <TableHeader>
          <Column id="ref" isRowHeader>
            Reference
          </Column>
          <Column id="carrier">Carrier</Column>
        </TableHeader>
        <TableBody>
          <Row id="s1">
            <Cell>{"SHP-2026-03-NORTHFIELD-" + "7F3A9C2E".repeat(12)}</Cell>
            <Cell>Harbour Freight</Cell>
          </Row>
        </TableBody>
      </Table>
    ),
  },
  {
    name: "Overflow options, all selected",
    render: () => (
      <>
        {tableOptions.overflow.map((o) => (
          <Enrollments key={o} overflow={o} selected={[1, 2, 3, 4, 5]} />
        ))}
      </>
    ),
  },
] satisfies Example[];
