import {
  Button,
  Cell,
  Chart,
  Column,
  EmptyState,
  Grid,
  InlineNotification,
  Row,
  Stack,
  Stat,
  Table,
  TableBody,
  TableHeader,
} from "@app/ds";
import { useRouteContext } from "@tanstack/react-router";
import { BILLING } from "../../../generated/config";
import { t, usePeople, type MessageKey } from "../../../shell/api/client";
import { REPORT_SOURCES } from "../shared/catalog";
import type { ResolvedReport } from "../shared/definition";
import {
  currencyOf,
  formatOf,
  formatValue,
  keyLabel,
  round,
  seriesLabel,
  type Translate,
} from "../shared/labels";
import type { Outcome, Problem } from "../shared/outcome";
import { changeOf, type ReportResult } from "../shared/result";
import type { ReportSource } from "../shared/source";

/** The copy translator in the shape the shared label helpers take. */
export const translate: Translate = (key, params) => t(key, params);

/** The sources this person may read: each needs its module's read permission. */
export function useReadableSources(): readonly ReportSource[] {
  const { me } = useRouteContext({ from: "/_app" });
  return REPORT_SOURCES.filter((s) => me.permissions.includes(s.permission));
}

/** Formats one figure of a report's measure, money in the currency the run counted in. */
export function useValueFormat(
  report: ResolvedReport | null,
  result?: Pick<ReportResult, "money">,
): (value: number) => string {
  const format = report ? formatOf(report.measure) : "number";
  return (value) =>
    formatValue(round(value), format, {
      t: translate,
      currency: currencyOf(result, BILLING.currency),
    });
}

const PROBLEM_COPY: Record<Problem, { title: MessageKey; body: MessageKey }> = {
  "unknown-source": {
    title: "reports.problem.source.title",
    body: "reports.problem.source.body",
  },
  "unknown-measure": {
    title: "reports.problem.broken.title",
    body: "reports.problem.broken.body",
  },
  "unknown-group": {
    title: "reports.problem.broken.title",
    body: "reports.problem.broken.body",
  },
  "unknown-split": {
    title: "reports.problem.broken.title",
    body: "reports.problem.broken.body",
  },
  "unknown-range": {
    title: "reports.problem.broken.title",
    body: "reports.problem.broken.body",
  },
  "unknown-filter": {
    title: "reports.problem.broken.title",
    body: "reports.problem.broken.body",
  },
  invalid: {
    title: "reports.problem.broken.title",
    body: "reports.problem.broken.body",
  },
  "no-access": {
    title: "reports.problem.access.title",
    body: "reports.problem.access.body",
  },
};

/** Why a report shows no figures, with the one action that fixes it when the reader can take it. */
export function ProblemState({ problem, onEdit }: { problem: Problem; onEdit?: () => void }) {
  const copy = PROBLEM_COPY[problem];
  return (
    <EmptyState
      title={t(copy.title)}
      headingLevel={2}
      actions={
        onEdit && problem !== "no-access" ? (
          <Button onPress={onEdit}>{t("reports.problem.edit")}</Button>
        ) : undefined
      }
    >
      {t(copy.body)}
    </EmptyState>
  );
}

/** The figures as a table: the grouping's labels down the side, one column per series. */
function FiguresTable({
  report,
  result,
  label,
  format,
  people,
}: {
  report: ResolvedReport;
  result: ReportResult;
  label: string;
  format: (v: number) => string;
  people: ReadonlyMap<string, string>;
}) {
  const ctx = { t: translate, people, labels: result.labels };
  return (
    <Table aria-label={label}>
      <TableHeader>
        <Column isRowHeader>{t(report.groupBy.label)}</Column>
        {result.series.map((s) => (
          <Column key={s.key} numeric>
            {seriesLabel(report, s.key, ctx)}
          </Column>
        ))}
      </TableHeader>
      <TableBody>
        {result.categories.map((c, i) => (
          <Row key={c} id={c}>
            <Cell short>
              {keyLabel(report.groupBy, c, {
                ...ctx,
                bucket: report.draft.bucket,
              })}
            </Cell>
            {result.series.map((s) => (
              <Cell key={s.key} numeric label={seriesLabel(report, s.key, ctx)}>
                {format(s.values[i] ?? 0)}
              </Cell>
            ))}
          </Row>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * A report's figures: the total with its change against the previous period, then the chart (bars or a line) or
 * the table. Loading draws the same figure and chart in their loading state; an error offers Retry.
 */
export function ReportFigures({
  report,
  outcome,
  state,
  name,
  onRetry,
  onEdit,
  onClearFilters,
}: {
  report: ResolvedReport | null;
  outcome: Outcome | undefined;
  state: "loading" | "error" | "ready";
  /** The report's name: the chart's and the table's label. */
  name: string;
  onRetry(): void;
  onEdit?: () => void;
  onClearFilters?: () => void;
}) {
  const people = usePeople();
  const format = useValueFormat(report, outcome?.status === "ok" ? outcome.result : undefined);
  const chartKind = report?.draft.chart === "line" ? "line" : "bar";
  if (state === "error")
    return (
      <InlineNotification
        tone="danger"
        title={t("reports.run.failed")}
        actions={[{ label: t("reports.run.retry"), onPress: onRetry }]}
      />
    );
  if (state === "loading" || !outcome || !report)
    return (
      <Stack gap="lg">
        <Grid columns="1/2" gap="md">
          <Stat
            label={t("reports.figures.total")}
            state="loading"
            loadingLabel={t("reports.run.loading")}
          />
        </Grid>
        {report?.draft.chart !== "table" && (
          <Chart
            label={name}
            kind={chartKind}
            categories={[]}
            series={[]}
            state="loading"
            loadingLabel={t("reports.run.loading")}
          />
        )}
      </Stack>
    );
  if (outcome.status === "problem")
    return <ProblemState problem={outcome.problem} onEdit={onEdit} />;
  const { result } = outcome;
  const empty =
    result.categories.length === 0 || result.series.every((s) => s.values.every((v) => v === 0));
  if (empty)
    return (
      <EmptyState
        title={t("reports.figures.emptyTitle")}
        headingLevel={2}
        actions={
          onClearFilters && report.filters.length ? (
            <Button emphasis="outlined" onPress={onClearFilters}>
              {t("reports.figures.clearFilters")}
            </Button>
          ) : undefined
        }
      >
        {t("reports.figures.emptyBody")}
      </EmptyState>
    );
  const ctx = { t: translate, people, labels: result.labels };
  const change = changeOf(result);
  const percent = new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  return (
    <Stack gap="lg">
      <Grid columns="1/2" gap="md">
        <Stat
          label={t(report.measure.label)}
          value={result.total === null ? t("reports.figures.noValue") : format(result.total)}
          delta={
            change
              ? {
                  value: percent.format(change.share),
                  direction: change.direction,
                  comparison: t("reports.figures.vsPrevious"),
                }
              : undefined
          }
          directionLabels={{
            up: t("reports.figures.up"),
            down: t("reports.figures.down"),
            flat: t("reports.figures.flat"),
          }}
          description={t(`reports.report.range.${report.draft.range}`)}
        />
      </Grid>
      {result.truncated && (
        <InlineNotification tone="info" title={t("reports.figures.truncated")} />
      )}
      {report.draft.chart === "table" ? (
        <FiguresTable
          report={report}
          result={result}
          label={name}
          format={format}
          people={people}
        />
      ) : (
        <Chart
          label={name}
          kind={chartKind}
          categories={result.categories.map((c) =>
            keyLabel(report.groupBy, c, {
              ...ctx,
              bucket: report.draft.bucket,
            }),
          )}
          series={result.series.map((s) => ({
            id: s.key,
            label: seriesLabel(report, s.key, ctx),
            values: s.values,
          }))}
          formatValue={format}
        />
      )}
    </Stack>
  );
}
