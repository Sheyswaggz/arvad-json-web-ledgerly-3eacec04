import { Card, Grid, Heading, Stack } from "@app/ds";
import { ActivityFeed, type ActivityFeedEntry } from "./ActivityFeed";

/** The gallery's section for ActivityFeed: the component over realistic sample data. */
export const title = "ActivityFeed";

const NOW = "2026-10-15T16:40:00.000Z";

const PAGE: ActivityFeedEntry[] = [
  {
    id: "a15",
    actor: "Maya Chen",
    summary: "marked as paid",
    record: "Invoice INV-2041",
    href: "#invoice-2041",
    kind: { icon: "check-circle", tone: "success" },
    at: "2026-10-15T16:31:00.000Z",
    changes: [{ field: "Status", from: "Sent", to: "Paid" }],
  },
  {
    id: "a14",
    actor: "Daniel Okafor",
    summary: "commented on",
    record: "Onboarding checklist for Northwind",
    href: "#project-northwind",
    kind: { icon: "message", tone: "info" },
    at: "2026-10-15T15:12:00.000Z",
    detail: "Kickoff moved to Tuesday; the welcome pack goes out Monday.",
  },
  {
    id: "a13",
    actor: null,
    summary: "sent a payment reminder for",
    record: "Invoice INV-2038",
    href: "#invoice-2038",
    kind: { icon: "mail", tone: "neutral" },
    at: "2026-10-15T13:00:00.000Z",
  },
  {
    id: "a12",
    actor: "Priya Raman",
    summary: "reassigned",
    record: "Ticket SUP-318",
    href: "#ticket-318",
    kind: { icon: "user", tone: "primary" },
    at: "2026-10-15T11:47:00.000Z",
    changes: [{ field: "Assignee", from: "Tomás Silva", to: "Priya Raman" }],
  },
  {
    id: "a11",
    actor: "Tomás Silva",
    summary: "created",
    record: "Quote Q-1187",
    href: "#quote-1187",
    kind: { icon: "plus-circle", tone: "primary" },
    at: "2026-10-15T09:05:00.000Z",
  },
  {
    id: "a10",
    actor: "Maya Chen",
    summary: "changed the due date and priority of",
    record: "Ticket SUP-311",
    href: "#ticket-311",
    kind: { icon: "edit", tone: "neutral" },
    at: "2026-10-14T17:52:00.000Z",
    changes: [
      { field: "Due date", from: "Oct 16", to: "Oct 21" },
      { field: "Priority", from: "Normal", to: "High" },
    ],
  },
  {
    id: "a9",
    actor: "Daniel Okafor",
    summary: "attached contract.pdf to",
    record: "Northwind renewal",
    href: "#deal-northwind",
    kind: { icon: "paperclip", tone: "neutral" },
    at: "2026-10-14T14:20:00.000Z",
  },
  {
    id: "a8",
    actor: "Priya Raman",
    summary: "invited Lena Fischer to the workspace",
    kind: { icon: "user-plus", tone: "info" },
    at: "2026-10-14T10:03:00.000Z",
  },
  {
    id: "a7",
    actor: null,
    summary: "closed after 7 days without a reply",
    record: "Ticket SUP-296",
    href: "#ticket-296",
    kind: { icon: "clock", tone: "warning" },
    at: "2026-10-14T00:15:00.000Z",
    changes: [{ field: "Status", from: "Waiting", to: "Closed" }],
  },
  {
    id: "a6",
    actor: "Tomás Silva",
    summary: "deleted",
    record: "Draft invoice INV-2029",
    kind: { icon: "trash", tone: "danger" },
    at: "2026-10-13T16:44:00.000Z",
  },
  {
    id: "a5",
    actor: "Maya Chen",
    summary: "tagged",
    record: "Contoso expansion",
    href: "#deal-contoso",
    kind: { icon: "tag", tone: "neutral" },
    at: "2026-10-13T12:30:00.000Z",
    changes: [{ field: "Tags", from: null, to: "Enterprise" }],
  },
  {
    id: "a4",
    actor: "Daniel Okafor",
    summary: "moved",
    record: "Contoso expansion",
    href: "#deal-contoso",
    kind: { icon: "arrow-right", tone: "primary" },
    at: "2026-10-13T09:18:00.000Z",
    changes: [{ field: "Stage", from: "Qualified", to: "Proposal" }],
  },
  {
    id: "a3",
    actor: null,
    summary: "imported 48 contacts from",
    record: "trade-show-leads.csv",
    kind: { icon: "upload", tone: "neutral" },
    at: "2026-10-09T15:02:00.000Z",
  },
  {
    id: "a2",
    actor: "Priya Raman",
    summary: "flagged",
    record: "Invoice INV-2017",
    href: "#invoice-2017",
    kind: { icon: "flag", tone: "warning" },
    at: "2026-10-09T11:26:00.000Z",
    detail: "The billing address does not match the purchase order.",
  },
  {
    id: "a1",
    actor: "Tomás Silva",
    summary: "created",
    record: "Northwind renewal",
    href: "#deal-northwind",
    kind: { icon: "plus-circle", tone: "primary" },
    at: "2026-10-09T08:40:00.000Z",
  },
];

/** The dashboard card: the newest six, ungrouped, out of more. */
const CARD = PAGE.slice(0, 8);

export function Demo() {
  return (
    <Stack gap="xl">
      <Grid columns="1/2" gap="lg" align="start">
        <Card title="Recent activity" headingLevel={3}>
          <ActivityFeed
            entries={CARD}
            now={NOW}
            density="compact"
            groupBy="none"
            limit={6}
            viewAllHref="#activity"
          />
        </Card>
        <Stack gap="lg">
          <Card title="Loading" headingLevel={3}>
            <ActivityFeed entries={[]} now={NOW} density="compact" limit={3} state="loading" />
          </Card>
          <Card title="No activity" headingLevel={3}>
            <ActivityFeed entries={[]} now={NOW} density="compact" headingLevel={4} />
          </Card>
          <Card title="Failed to load" headingLevel={3}>
            <ActivityFeed
              entries={[]}
              now={NOW}
              density="compact"
              headingLevel={4}
              state="error"
              onRetry={() => undefined}
            />
          </Card>
        </Stack>
      </Grid>
      <Stack gap="md">
        <Heading level={3} role="title.sm">
          Activity page
        </Heading>
        <ActivityFeed entries={PAGE} now={NOW} headingLevel={4} />
      </Stack>
    </Stack>
  );
}
