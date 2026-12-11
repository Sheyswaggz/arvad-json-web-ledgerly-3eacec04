import { sourceProblem, type ReportSource } from "./source";

// Every present module's, facet's and integration's `shared/report-sources.ts`, found by path when the app is
// built: a module that is absent from the app has no file here, so its sources are absent too.
const files = import.meta.glob<readonly ReportSource[]>(
  [
    "../../../features/*/shared/report-sources.ts",
    "../../../features/*/facets/*/shared/report-sources.ts",
    "../../../integrations/*/shared/report-sources.ts",
  ],
  { eager: true, import: "reportSources" },
);

/**
 * Every source, ordered by file path and then as each file lists them. A source with a problem is left out, and an
 * id a later file declares again keeps its first declaration, so no file can replace another module's source.
 */
export const REPORT_SOURCES: readonly ReportSource[] = Object.keys(files)
  .sort()
  .flatMap((path) => files[path] ?? [])
  .filter((s) => sourceProblem(s) === null)
  .filter((s, i, all) => all.findIndex((x) => x.id === s.id) === i);

const byId = new Map(REPORT_SOURCES.map((s) => [s.id, s]));

/** A source by id; undefined when no present module offers it. */
export const sourceById = (id: string): ReportSource | undefined => byId.get(id);
