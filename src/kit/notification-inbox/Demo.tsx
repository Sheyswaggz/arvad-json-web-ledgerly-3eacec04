import { Heading, Stack, Text } from "@app/ds";
import { useState, type ReactNode } from "react";
import { NotificationInbox, type NotificationItem } from "./NotificationInbox";

/** The gallery's section for NotificationInbox: the component over realistic sample data. */
export const title = "NotificationInbox";

const NOW = "2026-10-15T09:00:00.000Z";
const at = (minutesAgo: number) => new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();

const SAMPLE: NotificationItem[] = [
  {
    id: "n1",
    actor: "Maya Chen",
    message: (
      <>
        Maya Chen assigned you <strong>Q4 vendor audit</strong>
      </>
    ),
    href: "#vendor-audit",
    createdAt: at(4),
    read: false,
  },
  {
    id: "n2",
    actor: "Daniel Okafor",
    message: (
      <>
        Daniel Okafor commented on <strong>Renewal pricing for Northwind</strong>: &ldquo;Finance
        signed off on the 12% uplift, but legal still wants the indemnity clause reworded before we
        send the order form, so I have moved the due date to Friday and copied Priya so she can
        confirm the new wording with their counsel.&rdquo;
      </>
    ),
    href: "#northwind-renewal",
    createdAt: at(52),
    read: false,
  },
  {
    id: "n3",
    message: "Invoice INV-2048 is 3 days overdue",
    href: "#inv-2048",
    createdAt: at(3 * 60 + 10),
    read: false,
  },
  {
    id: "n4",
    actor: "Priya Raman",
    message: (
      <>
        Priya Raman moved <strong>Onboarding checklist v2</strong> to Review
      </>
    ),
    href: "#onboarding-checklist",
    createdAt: at(26 * 60),
    read: false,
  },
  {
    id: "n5",
    actor: "Tomás Herrera",
    message: (
      <>
        Tomás Herrera mentioned you in <strong>Weekly ops sync notes</strong>
      </>
    ),
    href: "#ops-sync",
    createdAt: at(5 * 60 + 40),
    read: true,
  },
  {
    id: "n6",
    message: "Your export of 1,284 contacts is ready to download",
    createdAt: at(20 * 60),
    read: true,
  },
  {
    id: "n7",
    actor: "Maya Chen",
    message: (
      <>
        Maya Chen completed <strong>Security questionnaire for Acme</strong>
      </>
    ),
    href: "#acme-questionnaire",
    createdAt: at(2 * 24 * 60 + 90),
    read: true,
  },
  {
    id: "n8",
    actor: "Lena Fischer",
    message: "Lena Fischer joined the workspace as an editor",
    createdAt: at(4 * 24 * 60),
    read: true,
  },
  {
    id: "n9",
    actor: "Daniel Okafor",
    message: (
      <>
        Daniel Okafor changed the due date of <strong>Board deck draft</strong> to Oct 20
      </>
    ),
    href: "#board-deck",
    createdAt: at(9 * 24 * 60),
    read: true,
  },
  {
    id: "n10",
    message: "Weekly summary: 14 records created, 9 closed",
    createdAt: at(17 * 24 * 60),
    read: true,
  },
];

function Section({
  heading,
  note,
  children,
}: {
  heading: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <Stack as="section" gap="sm">
      <Stack gap="xs">
        <Heading level={3} role="title.md">
          {heading}
        </Heading>
        <Text role="body.sm" tone="secondary">
          {note}
        </Text>
      </Stack>
      {children}
    </Stack>
  );
}

const noop = () => undefined;

export function Demo() {
  const [items, setItems] = useState(SAMPLE);
  const markRead = (id: string) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, read: true } : i)));
  return (
    <Stack gap="xl">
      <Section
        heading="Inbox"
        note="Ten notifications with mixed read state. Mark one or all read; opening a row marks it read."
      >
        <NotificationInbox
          items={items}
          now={NOW}
          timeZone="UTC"
          headingLevel={4}
          onMarkRead={markRead}
          onOpen={markRead}
          onMarkAllRead={() => setItems((list) => list.map((i) => ({ ...i, read: true })))}
        />
      </Section>
      <Section heading="Empty" note="No notifications yet.">
        <NotificationInbox
          items={[]}
          now={NOW}
          headingLevel={4}
          onMarkRead={noop}
          onMarkAllRead={noop}
        />
      </Section>
      <Section heading="Loading" note="Skeleton rows while the list loads.">
        <NotificationInbox
          items={[]}
          now={NOW}
          state="loading"
          headingLevel={4}
          onMarkRead={noop}
          onMarkAllRead={noop}
        />
      </Section>
      <Section heading="Error" note="The list failed to load.">
        <NotificationInbox
          items={[]}
          now={NOW}
          state="error"
          headingLevel={4}
          onRetry={noop}
          onMarkRead={noop}
          onMarkAllRead={noop}
        />
      </Section>
    </Stack>
  );
}
