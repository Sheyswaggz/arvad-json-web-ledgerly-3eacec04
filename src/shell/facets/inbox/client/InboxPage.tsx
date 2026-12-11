import { Container, Stack } from "@app/ds";
import { NotificationInbox, type NotificationItem } from "@app/kit/notification-inbox";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { emptyIllustration } from "../../../../generated/illustrations";
import { NOTIFICATION_KINDS } from "../../../../generated/registry";
import { appNow } from "../../../client/clock";
import { t, type MessageKey } from "../../../client/i18n";
import { client, familyKey, queryKeyOf } from "../../../client/rpc";
import { PageHeader } from "../../../kit";

/** The notification inbox: each row's message from its kind, a link to its record, read on open, mark all read. */
export function InboxPage() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: queryKeyOf(["shell", "inbox", "list"]),
    queryFn: () => client.shell.inbox.list(),
  });
  // The family covers the list and the sidebar's unread count.
  const refresh = () => queryClient.invalidateQueries({ queryKey: familyKey(["shell", "inbox"]) });
  const markAll = useMutation({
    mutationFn: () => client.shell.inbox.markAllRead(),
    onSuccess: refresh,
  });
  const markOne = useMutation({
    mutationFn: (id: string) => client.shell.inbox.markRead({ id }),
    onSuccess: refresh,
  });
  const rows = list.data ?? [];
  const items: NotificationItem[] = rows.map((r) => {
    const kind = NOTIFICATION_KINDS.find((k) => k.id === r.kind);
    return {
      id: r.id,
      message: kind?.message ? t(kind.message as MessageKey, r.params) : r.kind,
      // {{name}} is the person who caused the notification (the kind's message contract).
      actor: r.params.name || undefined,
      // A page with a param opens the notification's target; a page without one opens as it is.
      href:
        kind?.detail && (r.target || !kind.detail.includes("$"))
          ? kind.detail.replace(/\$[A-Za-z]+/, encodeURIComponent(r.target ?? ""))
          : undefined,
      createdAt: r.createdAt,
      read: r.read,
    };
  });
  const markRead = (id: string) => {
    if (rows.some((r) => r.id === id && !r.read)) markOne.mutate(id);
  };
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        <PageHeader title={t("shell.nav.inbox")} />
        <NotificationInbox
          emptyIllustration={emptyIllustration("inbox-zero")}
          items={items}
          now={appNow().toISOString()}
          onMarkRead={markRead}
          onMarkAllRead={() => markAll.mutate()}
          onOpen={markRead}
          state={list.isPending ? "loading" : list.isError ? "error" : "ready"}
          onRetry={() => void list.refetch()}
          labels={{
            newGroup: t("shell.inbox.new"),
            earlier: t("shell.inbox.earlier"),
            markAllRead: t("shell.inbox.markAll"),
            markRead: t("shell.inbox.markRead"),
            unread: t("shell.inbox.unread"),
            unreadSummary: (count) => t("shell.inbox.unreadCount", { count: String(count) }),
            allRead: t("shell.inbox.allRead"),
            emptyTitle: t("shell.inbox.emptyTitle"),
            emptyBody: t("shell.inbox.emptyBody"),
            loading: t("shell.inbox.loading"),
            errorTitle: t("shell.inbox.errorTitle"),
            errorBody: t("shell.inbox.errorBody"),
            retry: t("shell.record.retry"),
          }}
        />
      </Stack>
    </Container>
  );
}
