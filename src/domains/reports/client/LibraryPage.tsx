import {
  Card,
  Container,
  EmptyState,
  Grid,
  Heading,
  SegmentedControl,
  showToast,
  Stack,
  Text,
} from "@app/ds";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { orpc, PageHeader, t, useApiAccess } from "../../../shell/api/client";
import { blankDraft, type ReportDraft } from "../shared/definition";
import { builderSearch, type LibrarySearch } from "../shared/search";
import type { ReportSource, ReportTemplate } from "../shared/source";
import { useReadableSources } from "./figures";

/** A template's choices as a draft of its source. */
function templateDraft(source: ReportSource, tpl: ReportTemplate): ReportDraft {
  return {
    source: source.id,
    measure: tpl.measure,
    groupBy: tpl.groupBy,
    bucket: tpl.bucket ?? "month",
    splitBy: tpl.splitBy ?? null,
    filters: [...(tpl.filters ?? [])],
    range: tpl.range ?? "all",
    rangeOn: tpl.rangeOn ?? null,
    chart: tpl.chart,
    sort: "natural",
  };
}

/**
 * Starting a report: every source the person may read, grouped by its module, each with the reports it suggests
 * and a blank report. Choosing one saves it and opens it: a suggestion to read, a blank one to build.
 */
export function LibraryPage({ search }: { search: LibrarySearch }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sources = useReadableSources();
  const canWrite = useApiAccess("reports.reports.create") === "ok";
  const create = useMutation(
    orpc.reports.reports.create.mutationOptions({
      onError: () => showToast({ tone: "danger", title: t("reports.new.failed") }),
    }),
  );
  const start = (
    name: string,
    description: string | null,
    draft: ReportDraft,
    then: "view" | "edit",
  ) =>
    create.mutate(
      { name, description, ...draft, pinned: false },
      {
        onSuccess: async (row) => {
          await queryClient.invalidateQueries({ queryKey: orpc.reports.key() });
          showToast({
            tone: "success",
            title: t("reports.new.created", { name: row.name }),
          });
          await navigate(
            then === "edit"
              ? {
                  to: "/reports/$reportId/edit",
                  params: { reportId: row.id },
                  search: builderSearch.parse({}),
                }
              : { to: "/reports/$reportId", params: { reportId: row.id } },
          );
        },
      },
    );
  const modules = [...new Set(sources.map((s) => s.module))];
  const shown = sources.filter((s) => search.module === "all" || s.module === search.module);
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        <PageHeader
          title={t("reports.new.title")}
          description={t("reports.new.lead")}
          back={{ label: t("reports.back.list"), href: "/reports" }}
        />
        {modules.length > 1 && (
          <Stack direction="row">
            <SegmentedControl
              aria-label={t("reports.new.moduleFilter")}
              options={[
                { id: "all", label: t("reports.new.allModules") },
                ...modules.slice(0, 4).map((m) => ({ id: m, label: t(m) })),
              ]}
              value={search.module}
              onChange={(module) =>
                void navigate({
                  to: "/reports/new",
                  search: { module },
                  replace: true,
                })
              }
            />
          </Stack>
        )}
        {!shown.length && (
          <EmptyState title={t("reports.new.noSources.title")} headingLevel={2}>
            {t("reports.new.noSources.body")}
          </EmptyState>
        )}
        {shown.map((source) => {
          const blank = blankDraft(source);
          return (
            <Stack key={source.id} gap="md" as="section">
              <Stack gap="xs">
                <Heading level={2} role="title.lg">
                  {t(source.label)}
                </Heading>
                <Text role="body.md" tone="secondary">
                  {t(source.description)}
                </Text>
              </Stack>
              <Grid columns="1/2/3" gap="md">
                {source.templates.map((tpl) => (
                  <Card
                    key={tpl.id}
                    title={t(tpl.name)}
                    description={t(tpl.description)}
                    footer={t(`reports.report.chart.${tpl.chart}`)}
                    isDisabled={!canWrite || create.isPending}
                    onPress={() =>
                      start(t(tpl.name), t(tpl.description), templateDraft(source, tpl), "view")
                    }
                  />
                ))}
                {blank && (
                  <Card
                    title={t("reports.new.blankTitle")}
                    description={t("reports.new.blankBody", {
                      source: t(source.label),
                    })}
                    footer={t("reports.new.blankFooter")}
                    isDisabled={!canWrite || create.isPending}
                    onPress={() =>
                      start(
                        t("reports.new.blankName", { source: t(source.label) }),
                        null,
                        blank,
                        "edit",
                      )
                    }
                  />
                )}
              </Grid>
            </Stack>
          );
        })}
      </Stack>
    </Container>
  );
}
