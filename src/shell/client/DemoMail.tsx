import {
  Avatar,
  Badge,
  Button,
  Container,
  EmptyState,
  ErrorState,
  GridList,
  GridListItem,
  Heading,
  LinkButton,
  Skeleton,
  SplitView,
  Stack,
  Text,
} from "@app/ds";
import { InboxIcon, MailIcon } from "@app/ds/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { PageHeader, PersonCell, RelativeTime, relative, useWide } from "../kit";
import {
  DEMO_MAIL_KEY,
  demoMailApi,
  demoMailMessageKey,
  mailFrameDocument,
  type DemoMailKind,
  type DemoMailMessage,
  type DemoMailSummary,
} from "./demo-mail-api";
import { t, type MessageKey } from "./i18n";
import "./DemoMail.css";

const kindLabel = (kind: DemoMailKind) => t(`shell.demo.mail.kind.${kind}` as MessageKey);

/** Who a message went to, as the list and the detail name them: the demo person, else the address. */
const recipientOf = (m: DemoMailSummary) => m.recipientName ?? m.recipient ?? kindLabel(m.kind);

/**
 * The demo mail: every message the visitor's demo session would have sent, newest first, beside the open one as its
 * recipient would read it. `messageId` is the open message, from the page's address.
 */
export function DemoMailPage({ messageId }: { messageId: string | null }) {
  const navigate = useNavigate();
  const wide = useWide();
  const list = useQuery({ queryKey: DEMO_MAIL_KEY, queryFn: demoMailApi.list });
  const open = (id: string | null) =>
    void navigate({
      to: "/demo-mail",
      search: id ? { message: id } : {},
      // Moving between messages replaces the entry, so Back leaves the demo mail rather than stepping through it.
      replace: messageId !== null && id !== null,
    });
  const messages = list.data?.messages ?? [];
  const detail = messageId ? (
    <MailDetail key={messageId} id={messageId} />
  ) : wide && messages.length > 0 ? (
    <EmptyState
      size="section"
      headingLevel={2}
      icon={<MailIcon />}
      title={t("shell.demo.mail.pickTitle")}
    >
      {t("shell.demo.mail.pickBody")}
    </EmptyState>
  ) : null;
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        <PageHeader
          title={t("shell.demo.mail.title")}
          description={t("shell.demo.mail.description")}
        />
        {list.isError ? (
          <ErrorState
            kind="error"
            size="section"
            title={t("shell.demo.mail.errorTitle")}
            actions={
              <Button onPress={() => void list.refetch()}>{t("shell.demo.mail.retry")}</Button>
            }
          />
        ) : list.isSuccess && messages.length === 0 ? (
          <EmptyState
            size="section"
            headingLevel={2}
            icon={<InboxIcon />}
            title={t("shell.demo.mail.emptyTitle")}
          >
            {t("shell.demo.mail.emptyBody")}
          </EmptyState>
        ) : (
          <SplitView
            listLabel={t("shell.demo.mail.list")}
            detailLabel={messages.find((m) => m.id === messageId)?.subject}
            backLabel={t("shell.demo.mail.back")}
            onBack={() => open(null)}
            detail={detail}
            list={
              <GridList
                aria-label={t("shell.demo.mail.list")}
                state={list.isPending ? "loading" : "ready"}
                loadingLabel={t("shell.demo.mail.loading")}
                loadingRows={5}
                loadingAvatar
                selectionMode="single"
                selectionBehavior="replace"
                disallowEmptySelection={messageId !== null}
                selectedKeys={messageId ? [messageId] : []}
                onSelectionChange={(keys) => {
                  const [id] = keys === "all" ? [] : [...keys];
                  if (id !== undefined && String(id) !== messageId) open(String(id));
                }}
                items={messages}
              >
                {(m) => (
                  <GridListItem
                    id={m.id}
                    textValue={m.subject}
                    leading={<Avatar name={recipientOf(m)} size="sm" decorative />}
                    description={[recipientOf(m), kindLabel(m.kind), relative(m.at)].join(" · ")}
                    trailing={
                      m.read ? undefined : (
                        <Badge kind="label" tone="primary" emphasis="tonal">
                          {t("shell.demo.mail.unread")}
                        </Badge>
                      )
                    }
                  >
                    {m.subject}
                  </GridListItem>
                )}
              </GridList>
            }
          />
        )}
      </Stack>
    </Container>
  );
}

/** The open message's place while it loads: its title, the recipient line and the body. */
function DetailSkeleton({ label }: { label: string }) {
  return (
    <Stack gap="md" aria-busy="true">
      <span role="status" className="ds-visually-hidden">
        {label}
      </span>
      <Skeleton role="title.lg" lines={1} width="long" />
      <Skeleton role="body.md" lines={2} width="half" />
      <Skeleton role="body.md" lines={5} width="full" />
    </Stack>
  );
}

/** One message: who it went to and when, the email as sent in a sandboxed frame, its text part and its link. */
function MailDetail({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const message = useQuery({
    queryKey: demoMailMessageKey(id),
    queryFn: () => demoMailApi.message(id),
  });
  const markRead = useMutation({
    mutationFn: () => demoMailApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: DEMO_MAIL_KEY, exact: true }),
  });
  const unread = message.data !== undefined && !message.data.read;
  const { mutate } = markRead;
  useEffect(() => {
    if (unread) mutate();
  }, [unread, mutate]);
  if (message.isPending) return <DetailSkeleton label={t("shell.demo.mail.loading")} />;
  if (message.isError) {
    const gone = (message.error as { status?: number }).status === 404;
    return gone ? (
      <EmptyState
        size="section"
        headingLevel={2}
        icon={<MailIcon />}
        title={t("shell.demo.mail.notFoundTitle")}
      >
        {t("shell.demo.mail.notFoundBody")}
      </EmptyState>
    ) : (
      <ErrorState
        kind="error"
        size="section"
        title={t("shell.demo.mail.messageError")}
        actions={
          <Button onPress={() => void message.refetch()}>{t("shell.demo.mail.retry")}</Button>
        }
      />
    );
  }
  return <MailBody message={message.data} />;
}

function MailBody({ message }: { message: DemoMailMessage }) {
  const frame = useMemo(
    () => (message.html === null ? null : mailFrameDocument(message.html, window.location.origin)),
    [message.html],
  );
  return (
    <Stack gap="lg">
      <Stack gap="md">
        <Heading level={2} role="title.lg">
          {message.subject}
        </Heading>
        <Stack direction="row" gap="lg" wrap="wrap" align="start">
          <Stack gap="xs">
            <Text role="label.md" tone="secondary">
              {t("shell.demo.mail.to")}
            </Text>
            {message.recipientName ? (
              <PersonCell name={message.recipientName} detail={message.recipient ?? undefined} />
            ) : (
              <Text role="body.md" className="shell-mail-address">
                {message.recipient ?? ""}
              </Text>
            )}
          </Stack>
          <Stack gap="xs">
            <Text role="label.md" tone="secondary">
              {t("shell.demo.mail.sent")}
            </Text>
            <Text role="body.md">
              <RelativeTime iso={message.at} />
            </Text>
          </Stack>
          <Stack gap="xs">
            <Text role="label.md" tone="secondary">
              {t("shell.demo.mail.kindLabel")}
            </Text>
            <Text role="body.md">{kindLabel(message.kind)}</Text>
          </Stack>
        </Stack>
        {message.link && (
          <Stack direction="row">
            <LinkButton href={message.link}>{t("shell.demo.mail.openLink")}</LinkButton>
          </Stack>
        )}
      </Stack>
      {frame !== null && (
        <Stack as="section" gap="sm" aria-labelledby="shell-mail-html">
          <Heading level={3} role="title.sm" id="shell-mail-html">
            {t("shell.demo.mail.asSent")}
          </Heading>
          {/* No allow-scripts and no allow-same-origin: the email runs nothing and reads nothing of the app; a
              person's click on a link may still open it in the demo's window. */}
          <iframe
            className="shell-mail-frame"
            title={t("shell.demo.mail.frame", { subject: message.subject })}
            sandbox="allow-top-navigation-by-user-activation"
            referrerPolicy="no-referrer"
            srcDoc={frame}
          />
        </Stack>
      )}
      <Stack as="section" gap="sm" aria-labelledby="shell-mail-text">
        <Heading level={3} role="title.sm" id="shell-mail-text">
          {t("shell.demo.mail.textPart")}
        </Heading>
        <Text
          as="div"
          role={message.channel === "webhook" ? "code" : "body.md"}
          className="shell-mail-text"
        >
          {message.text}
        </Text>
      </Stack>
    </Stack>
  );
}
