import {
  Button,
  Cell,
  Column,
  DatePicker,
  Dialog,
  ErrorState,
  Heading,
  Row,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableHeader,
  Text,
} from "@app/ds";
import { parseAbsolute, type ZonedDateTime } from "@internationalized/date";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { afterAuthChange } from "./auth-change";
import { afterClockMove, demoApi, type DemoToolsState } from "./demo-api";
import { t } from "./i18n";
import { runtimeApi } from "./runtime";

/** The server's bound on one clock move (MAX_ADVANCE_DAYS in the demo clock). */
const MAX_MOVE_DAYS = 7;
const DAY_MS = 86_400_000;

const count = new Intl.NumberFormat("en-US");
const megabytes = new Intl.NumberFormat("en-US", {
  style: "unit",
  unit: "megabyte",
  maximumFractionDigits: 1,
});
const mb = (bytes: number) => megabytes.format(bytes / (1024 * 1024));
const clockText = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    timeZoneName: "short",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** One labelled reading in the panel's summary; a placeholder line until the state loads. */
function Reading({
  label,
  value,
  code = false,
}: {
  label: string;
  value: string | null;
  code?: boolean;
}) {
  return (
    <Stack gap="none">
      <Text role="label.md" tone="secondary">
        {label}
      </Text>
      {value === null ? (
        <Skeleton role="body.md" width="short" />
      ) : (
        <Text role={code ? "code" : "body.md"}>{value}</Text>
      )}
    </Stack>
  );
}

/**
 * The QA panel (demo tools on only): the session's id, clock and use of its caps, a move of its clock to a chosen
 * instant, Reset, and the rows each table of its copy holds. Every outcome is announced.
 */
export function QaPanel({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange(open: boolean): void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const tools = useQuery({
    queryKey: ["demo-tools"],
    queryFn: demoApi.tools,
    enabled: isOpen,
  });
  const [target, setTarget] = useState<ZonedDateTime | null>(null);
  const [pending, setPending] = useState<"move" | "reset" | null>(null);
  const [status, setStatus] = useState<{
    text: string;
    failed: boolean;
  } | null>(null);
  const state: DemoToolsState | undefined = tools.data;
  const now = state ? Date.parse(state.now) : null;
  const minValue = state ? parseAbsolute(state.now, "UTC") : undefined;
  const maxValue =
    now === null
      ? undefined
      : parseAbsolute(new Date(now + MAX_MOVE_DAYS * DAY_MS).toISOString(), "UTC");
  const outOfBounds =
    target !== null &&
    now !== null &&
    (target.toDate().getTime() <= now || target.toDate().getTime() > now + MAX_MOVE_DAYS * DAY_MS);

  const move = async () => {
    if (!target || outOfBounds) {
      setStatus({
        text: t("shell.demo.tools.badMove", { days: String(MAX_MOVE_DAYS) }),
        failed: true,
      });
      return;
    }
    setPending("move");
    try {
      const moved = await demoApi.moveClock({
        at: target.toDate().toISOString(),
      });
      await afterClockMove(moved, queryClient, router);
      setTarget(null);
      setStatus({
        text: t("shell.demo.clock.moved", {
          time: clockText(moved.now),
          count: String(moved.ran.length),
        }),
        failed: false,
      });
    } catch (error) {
      const refused = (error as { status?: number }).status === 400;
      setStatus({
        text: refused
          ? t("shell.demo.tools.badMove", { days: String(MAX_MOVE_DAYS) })
          : t("shell.demo.clock.failed"),
        failed: true,
      });
    } finally {
      setPending(null);
    }
  };

  const reset = async () => {
    setPending("reset");
    try {
      await runtimeApi.demoReset();
      setStatus(null);
      setTarget(null);
      await afterAuthChange(queryClient, router);
    } finally {
      setPending(null);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      size="lg"
      title={t("shell.demo.tools.title")}
      closeLabel={t("shell.demo.tools.close")}
      actions={(close) => (
        <>
          <Button
            emphasis="outlined"
            isPending={pending === "reset"}
            isDisabled={pending === "move"}
            onPress={() => void reset()}
          >
            {t("shell.demo.reset")}
          </Button>
          <Button onPress={close}>{t("shell.demo.tools.close")}</Button>
        </>
      )}
    >
      {tools.isError ? (
        <ErrorState
          kind="error"
          size="section"
          title={t("shell.demo.tools.loadFailed")}
          actions={
            <Button onPress={() => void tools.refetch()}>{t("shell.demo.tools.reload")}</Button>
          }
        />
      ) : (
        <Stack gap="lg">
          <Stack direction="row" gap="lg" wrap="wrap">
            <Reading label={t("shell.demo.tools.session")} value={state?.sessionId ?? null} code />
            <Reading
              label={t("shell.demo.tools.clock")}
              value={state ? clockText(state.now) : null}
            />
            <Reading
              label={t("shell.demo.tools.rowsAdded")}
              value={
                state
                  ? t("shell.demo.tools.ofMax", {
                      used: count.format(state.rows.added),
                      max: count.format(state.rows.max),
                    })
                  : null
              }
            />
            <Reading
              label={t("shell.demo.tools.uploads")}
              value={
                state
                  ? t("shell.demo.tools.ofMax", {
                      used: mb(state.uploads.bytes),
                      max: mb(state.uploads.max),
                    })
                  : null
              }
            />
          </Stack>
          <Stack gap="sm">
            <Stack direction="row" gap="sm" align="end" wrap="wrap">
              <DatePicker
                label={t("shell.demo.tools.moveTo")}
                aria-describedby="shell-qa-move-help"
                granularity="minute"
                hourCycle={24}
                value={target}
                onChange={setTarget}
                // Typed into an empty field, the value takes the placeholder's zone: UTC, as the clock reads.
                placeholderValue={minValue}
                minValue={minValue}
                maxValue={maxValue}
                isDisabled={!state || pending !== null}
              />
              <Button
                isPending={pending === "move"}
                isDisabled={!state || (pending !== null && pending !== "move")}
                onPress={() => void move()}
              >
                {t("shell.demo.tools.move")}
              </Button>
            </Stack>
            <Text role="body.sm" tone="secondary" id="shell-qa-move-help">
              {t("shell.demo.tools.moveHelp", { days: String(MAX_MOVE_DAYS) })}
            </Text>
            <Text role="body.sm" tone={status?.failed ? "danger" : "secondary"} aria-live="polite">
              {status?.text}
            </Text>
          </Stack>
          <Stack as="section" gap="sm" aria-labelledby="shell-qa-tables">
            <Heading level={3} role="title.sm" id="shell-qa-tables">
              {t("shell.demo.tools.tables")}
            </Heading>
            <Table
              aria-labelledby="shell-qa-tables"
              state={state ? "ready" : "loading"}
              loadingRows={6}
            >
              <TableHeader>
                <Column id="table" isRowHeader>
                  {t("shell.demo.tools.table")}
                </Column>
                <Column id="rows" numeric>
                  {t("shell.demo.tools.rows")}
                </Column>
              </TableHeader>
              <TableBody items={state?.tables ?? []}>
                {(r) => (
                  <Row id={r.table}>
                    <Cell>
                      <Text role="code">{r.table}</Text>
                    </Cell>
                    <Cell numeric label={t("shell.demo.tools.rows")}>
                      {count.format(r.rows)}
                    </Cell>
                  </Row>
                )}
              </TableBody>
            </Table>
          </Stack>
        </Stack>
      )}
    </Dialog>
  );
}
