import {
  Card,
  Checkbox,
  CheckboxGroup,
  Container,
  Disclosure,
  Grid,
  InlineNotification,
  SegmentedControl,
  Select,
  SelectItem,
  showToast,
  Stack,
  Text,
  TextField,
} from "@app/ds";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  orpc,
  PageHeader,
  PageSkeleton,
  t,
  useApiAccess,
  usePeople,
} from "../../../shell/api/client";
import { draftSearch, isDirty, mergeDraft, toggleFilter } from "../shared/builder";
import { sourceById } from "../shared/catalog";
import { draftOf, parseFilter, type ReportDraft } from "../shared/definition";
import { builderSearch, type BuilderSearch } from "../shared/search";
import {
  BUCKETS,
  GROUPABLE,
  RANGE_PRESETS,
  SORT_ORDERS,
  type ReportDimension,
  type ReportSource,
} from "../shared/source";
import { ProblemState, ReportFigures } from "./figures";
import { resolved, useRun } from "./run";

/** A select over ids, its options' labels given; picking one calls back with the id. */
function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange(id: string): void;
}) {
  return (
    <Select
      label={label}
      selectedKey={value}
      onSelectionChange={(k) => k !== null && onChange(String(k))}
    >
      {options.map((o) => (
        <SelectItem key={o.id} id={o.id}>
          {o.label}
        </SelectItem>
      ))}
    </Select>
  );
}

const NONE = "none";

/** The values a filterable dimension offers: its enum values, yes and no, or the workspace's people. */
function filterOptions(
  d: ReportDimension,
  people: ReadonlyMap<string, string>,
): { id: string; label: string }[] {
  if (d.kind === "enum")
    return Object.entries(d.values).map(([id, key]) => ({ id, label: t(key) }));
  if (d.kind === "boolean")
    return [
      { id: "true", label: t(d.yes) },
      { id: "false", label: t(d.no) },
    ];
  if (d.kind === "person") return [...people].map(([id, name]) => ({ id, label: name }));
  return [];
}

/** The builder's first choices over a draft: what is measured, how it groups and splits, the period and the order. */
function Controls({
  source,
  draft,
  onChange,
}: {
  source: ReportSource;
  draft: ReportDraft;
  onChange(next: ReportDraft): void;
}) {
  const dims = source.dimensions;
  const group = dims.find((d) => d.id === draft.groupBy);
  const dates = dims.filter((d) => d.kind === "date");
  const set = (next: Partial<ReportDraft>) => onChange({ ...draft, ...next });
  return (
    <Card title={t("reports.builder.shapeTitle")} headingLevel={2}>
      <Grid columns="1/2/4" gap="md">
        <Choice
          label={t("reports.builder.measure")}
          value={draft.measure}
          options={source.measures.map((m) => ({
            id: m.id,
            label: t(m.label),
          }))}
          onChange={(measure) => set({ measure })}
        />
        <Choice
          label={t("reports.builder.groupBy")}
          value={draft.groupBy}
          options={dims
            .filter((d) => GROUPABLE[d.kind].groupBy)
            .map((d) => ({ id: d.id, label: t(d.label) }))}
          onChange={(groupBy) =>
            set({
              groupBy,
              splitBy: draft.splitBy === groupBy ? null : draft.splitBy,
              chart:
                dims.find((d) => d.id === groupBy)?.kind === "date" && draft.chart === "bar"
                  ? "line"
                  : draft.chart,
            })
          }
        />
        {group?.kind === "date" && (
          <Choice
            label={t("reports.builder.bucket")}
            value={draft.bucket}
            options={BUCKETS.map((b) => ({
              id: b,
              label: t(`reports.report.bucket.${b}`),
            }))}
            onChange={(b) => {
              const bucket = BUCKETS.find((x) => x === b);
              if (bucket) set({ bucket });
            }}
          />
        )}
        <Choice
          label={t("reports.builder.splitBy")}
          value={draft.splitBy ?? NONE}
          options={[
            { id: NONE, label: t("reports.builder.noSplit") },
            ...dims
              .filter((d) => GROUPABLE[d.kind].splitBy && d.id !== draft.groupBy)
              .map((d) => ({ id: d.id, label: t(d.label) })),
          ]}
          onChange={(id) => set({ splitBy: id === NONE ? null : id })}
        />
        {dates.length > 0 && (
          <Choice
            label={t("reports.builder.range")}
            value={draft.range}
            options={RANGE_PRESETS.map((r) => ({
              id: r,
              label: t(`reports.report.range.${r}`),
            }))}
            onChange={(r) => {
              const range = RANGE_PRESETS.find((x) => x === r);
              if (range)
                set({
                  range,
                  rangeOn: range === "all" ? null : (draft.rangeOn ?? dates[0]?.id ?? null),
                });
            }}
          />
        )}
        {draft.range !== "all" && dates.length > 1 && (
          <Choice
            label={t("reports.builder.rangeOn")}
            value={draft.rangeOn ?? dates[0]?.id ?? ""}
            options={dates.map((d) => ({ id: d.id, label: t(d.label) }))}
            onChange={(rangeOn) => set({ rangeOn })}
          />
        )}
        {group?.kind !== "date" && (
          <Choice
            label={t("reports.builder.sort")}
            value={draft.sort}
            options={SORT_ORDERS.map((s) => ({
              id: s,
              label: t(`reports.report.sort.${s}`),
            }))}
            onChange={(s) => {
              const sort = SORT_ORDERS.find((x) => x === s);
              if (sort) set({ sort });
            }}
          />
        )}
      </Grid>
    </Card>
  );
}

/**
 * The draft's filters, folded under one heading that names what is chosen, so the measure, the grouping and the
 * preview stay in view; opening it lists each filterable dimension's values.
 */
function FilterControls({
  source,
  draft,
  onChange,
}: {
  source: ReportSource;
  draft: ReportDraft;
  onChange(next: ReportDraft): void;
}) {
  const people = usePeople();
  const dims = source.dimensions;
  const set = (next: Partial<ReportDraft>) => onChange({ ...draft, ...next });
  if (!dims.some((d) => GROUPABLE[d.kind].filter)) return null;
  const chosen = dims.flatMap((d) => {
    const values = draft.filters.flatMap((f) => {
      const p = parseFilter(f);
      return p && p.dimension === d.id ? [p.value] : [];
    });
    if (!values.length) return [];
    const options = filterOptions(d, people);
    return [
      t("reports.builder.filterChosen", {
        dimension: t(d.label),
        values: values.map((v) => options.find((o) => o.id === v)?.label ?? v).join(", "),
      }),
    ];
  });
  return (
    <Card title={t("reports.builder.filtersTitle")} headingLevel={2}>
      <Disclosure
        headingLevel={3}
        title={chosen.length ? chosen.join("; ") : t("reports.builder.noFilters")}
      >
        <Stack gap="md">
          <Text tone="secondary">{t("reports.builder.filtersLead")}</Text>
          <Grid columns="1/2/3" gap="md">
            {dims
              .filter((d) => GROUPABLE[d.kind].filter)
              .map((d) => (
                <CheckboxGroup
                  key={d.id}
                  label={t(d.label)}
                  value={draft.filters.flatMap((f) => {
                    const p = parseFilter(f);
                    return p && p.dimension === d.id ? [p.value] : [];
                  })}
                  onChange={(values) => {
                    let filters = draft.filters.filter((f) => parseFilter(f)?.dimension !== d.id);
                    for (const v of values) filters = toggleFilter(filters, d.id, v, true);
                    set({ filters });
                  }}
                >
                  {filterOptions(d, people).map((o) => (
                    <Checkbox key={o.id} value={o.id}>
                      {o.label}
                    </Checkbox>
                  ))}
                </CheckboxGroup>
              ))}
          </Grid>
        </Stack>
      </Disclosure>
    </Card>
  );
}

/**
 * The report builder: the saved report with the URL's unsaved changes over it, run live as the choices change, with
 * the name and description beside. Save writes the draft and opens the report; Discard returns to the saved one.
 */
export function BuilderPage({
  params,
  search,
}: {
  params: { reportId: string };
  search: BuilderSearch;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canWrite = useApiAccess("reports.reports.update") === "ok";
  const report = useQuery(
    orpc.reports.reports.get.queryOptions({ input: { id: params.reportId } }),
  );
  const saved = report.data ? draftOf(report.data) : null;
  const draft = saved ? mergeDraft(saved, search) : null;
  const r = resolved(draft);
  const run = useRun(params.reportId, r ? draft : null);
  const [name, setName] = useState<string | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const save = useMutation(
    orpc.reports.reports.update.mutationOptions({
      onSuccess: async (row) => {
        await queryClient.invalidateQueries({ queryKey: orpc.reports.key() });
        showToast({
          tone: "success",
          title: t("reports.builder.saved", { name: row.name }),
        });
        await navigate({
          to: "/reports/$reportId",
          params: { reportId: row.id },
        });
      },
      onError: () => showToast({ tone: "danger", title: t("reports.builder.saveFailed") }),
    }),
  );
  if (report.isPending) return <PageSkeleton label={t("reports.builder.loading")} />;
  if (report.isError || !report.data || !saved || !draft)
    return (
      <Container width="app" spacing="section">
        <Stack gap="lg">
          <PageHeader
            title={t("reports.builder.title")}
            back={{ label: t("reports.back.list"), href: "/reports" }}
          />
          <ProblemState problem="invalid" />
        </Stack>
      </Container>
    );
  const row = report.data;
  const source = sourceById(draft.source);
  const shownName = name ?? row.name;
  const nameMissing = shownName.trim().length === 0;
  const dirty =
    isDirty(saved, draft) ||
    shownName !== row.name ||
    (description ?? row.description ?? "") !== (row.description ?? "");
  const setDraft = (next: ReportDraft) =>
    void navigate({
      to: "/reports/$reportId/edit",
      params: { reportId: row.id },
      search: builderSearch.parse(draftSearch(saved, next)),
      replace: true,
    });
  const reset = () => {
    setName(null);
    setDescription(null);
    void navigate({
      to: "/reports/$reportId/edit",
      params: { reportId: row.id },
      search: builderSearch.parse({}),
      replace: true,
    });
  };
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        <PageHeader
          title={t("reports.builder.title")}
          description={t("reports.builder.lead")}
          back={{
            label: t("reports.back.report", { name: row.name }),
            href: `/reports/${row.id}`,
          }}
          primary={
            canWrite
              ? {
                  label: t("reports.builder.save"),
                  onPress: () => {
                    if (nameMissing)
                      return showToast({
                        tone: "danger",
                        title: t("reports.builder.nameMissing"),
                      });
                    save.mutate({
                      id: row.id,
                      name: shownName.trim(),
                      description: (description ?? row.description ?? "").trim() || null,
                      measure: draft.measure,
                      groupBy: draft.groupBy,
                      bucket: draft.bucket,
                      splitBy: draft.splitBy,
                      filters: draft.filters,
                      range: draft.range,
                      rangeOn: draft.rangeOn,
                      chart: draft.chart,
                      sort: draft.sort,
                    });
                  },
                }
              : undefined
          }
          secondary={dirty ? { label: t("reports.builder.discard"), onPress: reset } : undefined}
        />
        {!canWrite && <InlineNotification tone="info" title={t("reports.builder.readOnly")} />}
        {source ? (
          <Controls source={source} draft={draft} onChange={setDraft} />
        ) : (
          <ProblemState problem="unknown-source" />
        )}
        <Card
          title={t("reports.builder.previewTitle")}
          headingLevel={2}
          footer={dirty ? t("reports.builder.unsaved") : undefined}
        >
          <Stack gap="md">
            <SegmentedControl
              aria-label={t("reports.builder.chart")}
              options={(["bar", "line", "table"] as const).map((c) => ({
                id: c,
                label: t(`reports.report.chart.${c}`),
              }))}
              value={draft.chart}
              onChange={(c) => {
                const chart = (["bar", "line", "table"] as const).find((x) => x === c);
                if (chart) setDraft({ ...draft, chart });
              }}
            />
            <ReportFigures
              report={r}
              outcome={r ? run.outcome : { status: "problem", problem: "invalid" }}
              state={r ? run.state : "ready"}
              name={shownName}
              onRetry={run.retry}
              onClearFilters={() => setDraft({ ...draft, filters: [] })}
            />
          </Stack>
        </Card>
        {source && <FilterControls source={source} draft={draft} onChange={setDraft} />}
        <Card title={t("reports.builder.aboutTitle")} headingLevel={2}>
          <Grid columns="1/2" gap="md">
            <TextField
              label={t("reports.column.name")}
              value={shownName}
              onChange={setName}
              maxLength={80}
              isRequired
              isInvalid={nameMissing}
              errorMessage={t("reports.builder.nameMissing")}
            />
            <TextField
              label={t("reports.field.description")}
              value={description ?? row.description ?? ""}
              onChange={setDescription}
              maxLength={280}
            />
          </Grid>
        </Card>
      </Stack>
    </Container>
  );
}
