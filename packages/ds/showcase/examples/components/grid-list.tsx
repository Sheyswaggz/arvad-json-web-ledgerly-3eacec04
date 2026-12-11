import { ChevronRightIcon } from "../../../src/icons/index.js";
import { Avatar, Badge, Button, GridList, GridListItem } from "../../../src/index.js";
import type { Example } from "../../types.js";

const INBOX: { id: string; title: string; from: string; unread: boolean; pills: { label: string; tone: "danger" | "warning" }[] }[] = [
  { id: "t1", title: "Partnership enquiry from a travel blog", from: "Ethan Clarke · 35 minutes ago", unread: true, pills: [] },
  { id: "t2", title: "Our team can't see shared calendars", from: "Sofia Lindgren · 40 minutes ago", unread: true, pills: [] },
  { id: "t3", title: "Card declined at checkout but money left my account", from: "Hannah Whitfield · 2 hours ago", unread: false, pills: [{ label: "Urgent", tone: "danger" }] },
  { id: "t4", title: "Charge from a plan we cancelled in August", from: "Ethan Clarke · 17 hours ago", unread: true, pills: [{ label: "High", tone: "warning" }] },
  { id: "t5", title: "Booking page shows the wrong opening hours", from: "Aiko Tanaka · 18 hours ago", unread: false, pills: [] },
];

const PEOPLE = [
  { id: "amara", name: "Amara Okafor", role: "Teaching assistant · Statistics", status: "Online" },
  { id: "kenji", name: "Kenji Watanabe", role: "Learner · Week 3 of 6", status: "2h ago" },
  { id: "lucia", name: "Lucía Fernández", role: "Learner · Completed", status: "Yesterday" },
  { id: "priya", name: "Priya Raman", role: "Instructor · Data Science", status: "Mar 2" },
];

export default [
  {
    name: "Inbox: a reserved mark column and pills on the meta line",
    render: () => (
      <div className="showcase-stack">
        <GridList aria-label="Open tickets" leadingColumn="mark" selectionMode="single" defaultSelectedKeys={["t4"]}>
          {INBOX.map((t) => (
            <GridListItem
              key={t.id}
              id={t.id}
              textValue={t.title}
              leading={t.unread ? <Badge kind="dot" tone="primary" label="Unread" /> : undefined}
              description={t.from}
              meta={
                t.pills.length
                  ? t.pills.map((p) => (
                      <Badge key={p.label} kind="label" tone={p.tone} emphasis="tonal">
                        {p.label}
                      </Badge>
                    ))
                  : undefined
              }
            >
              {t.title}
            </GridListItem>
          ))}
        </GridList>
      </div>
    ),
  },
  {
    name: "Rows with actions",
    render: () => (
      <div className="showcase-stack">
        <GridList aria-label="Study group">
          {PEOPLE.map((p) => (
            <GridListItem
              key={p.id}
              id={p.id}
              textValue={p.name}
              leading={<Avatar name={p.name} decorative />}
              description={p.role}
              trailing={
                <Button emphasis="text" size="sm">
                  Message
                </Button>
              }
            >
              {p.name}
            </GridListItem>
          ))}
        </GridList>
      </div>
    ),
  },
  {
    name: "Multiple selection and states",
    render: () => (
      <div className="showcase-stack">
        <GridList aria-label="Assignments to download" selectionMode="multiple" defaultSelectedKeys={["quiz", "lab"]} disabledKeys={["final"]}>
          <GridListItem id="essay" description="Due Friday" trailing={<ChevronRightIcon />}>
            Reflective essay
          </GridListItem>
          <GridListItem id="hover" data-ds-state="hovered" description="Hovered" trailing="12 MB">
            Lecture slides
          </GridListItem>
          <GridListItem id="focus" data-ds-state="focusVisible" description="Focused" trailing="3 MB">
            Reading list
          </GridListItem>
          <GridListItem id="quiz" description="Selected" trailing="1 MB">
            Practice quiz
          </GridListItem>
          <GridListItem id="lab" data-ds-state="hovered" description="Selected, hovered" trailing="48 MB">
            Lab notebook
          </GridListItem>
          <GridListItem id="final" description="Opens May 4" trailing="—">
            Final exam
          </GridListItem>
        </GridList>
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <div className="showcase-stack">
        <GridList aria-label="Study group" state="loading" loadingLabel="Loading study group" loadingAvatar loadingRows={4} />
      </div>
    ),
  },
] satisfies Example[];
