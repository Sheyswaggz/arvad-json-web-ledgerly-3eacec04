import {
  Button,
  Container,
  DetailTemplate,
  ErrorState,
  LinkButton,
  type BreadcrumbItem,
} from "@app/ds";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { t } from "../client/i18n";

/** What a detail screen shows before its record arrives: everything on it that does not come from the record. */
export interface RecordSkeleton {
  /** The trail up to the record; the record's own item ends it, named by its title or by the wait. */
  breadcrumbs: BreadcrumbItem[];
  /** The main column's section titles, in order; null for a section drawn without a heading. */
  sections: readonly (string | null)[];
  /** The side panel's main action, disabled until the record arrives; none for a record that takes no action. */
  action?: string;
  /** The side panel's second action when the person may run it, so the panel keeps its height once the record lands. */
  secondary?: string;
  /** The side panel's fact labels, each value a placeholder. */
  facts: readonly string[];
  /** Whether the side panel leads with a price, and a line under it, each drawn as a placeholder until it loads. */
  price?: { note?: boolean };
  /** Whether the title carries a status badge. */
  badge?: boolean;
  /** Whether a summary follows the title, drawn as placeholder lines until it loads. */
  summary?: boolean;
  /**
   * The record's title when the screen knows it before the record loads (its row in a cached list): the page draws
   * it at once and ends the trail with it, so the title takes its own room instead of a short or long placeholder's.
   * Without it the rest of the skeleton waits for the title.
   */
  title?: string;
}

type ListAnswer<R> = R[] | { rows?: R[] };

const rowsOf = <R,>(answer: ListAnswer<R> | undefined): readonly R[] => {
  const rows = Array.isArray(answer) ? answer : answer?.rows;
  return Array.isArray(rows) ? rows : [];
};

/**
 * The record's row in any list answer cached under the key (an array of rows, an answer with `rows`, or a paged
 * list's pages of either), so a detail screen opened from a list knows what the list already showed of the record
 * before its own request answers.
 */
export function cachedRow<R extends { id: string }>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  id: string,
): R | undefined {
  for (const [, data] of queryClient.getQueriesData<ListAnswer<R> | { pages?: ListAnswer<R>[] }>({
    queryKey,
  })) {
    const pages =
      data && !Array.isArray(data) && "pages" in data
        ? data.pages
        : [data as ListAnswer<R> | undefined];
    for (const page of Array.isArray(pages) ? pages : []) {
      const row = rowsOf(page).find((r) => r?.id === id);
      if (row) return row;
    }
  }
  return undefined;
}

/**
 * A detail screen's states around its record (research/ui-quality.md §4): while it loads, the design system's detail
 * template in its loading state with the screen's own breadcrumbs and, once the record's title is known, the title
 * with the section titles, action and fact labels under it (before that, only the trail and the title's placeholder);
 * when it does not exist (or is in another workspace), a page that says so, with the way back to the list; when the
 * request failed, the error with Retry. Only a loaded record renders the screen.
 */
export function RecordState<T>({
  query,
  back,
  loading = t("shell.record.loading"),
  skeleton,
  children,
}: {
  query: {
    data: T | undefined;
    isPending: boolean;
    isError: boolean;
    error: unknown;
    refetch(): unknown;
  };
  back: { label: string; href: string };
  /** The screen reader's "Loading <what>" while the record loads. */
  loading?: string;
  skeleton: RecordSkeleton;
  children: (record: T) => ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isPending) {
    // Until the title is known its line count is not, so nothing is drawn below it that its wrapping could move.
    const known = skeleton.title !== undefined;
    return (
      <DetailTemplate
        state="loading"
        breadcrumbs={[...skeleton.breadcrumbs, { label: skeleton.title ?? "" }]}
        title={skeleton.title ?? ""}
        {...(known && skeleton.summary ? { summary: "" } : {})}
        badges={known && skeleton.badge ? [{ label: "" }] : []}
        sections={
          known
            ? skeleton.sections.map((title, i) => ({
                id: String(i),
                ...(title === null ? {} : { title }),
                content: null,
              }))
            : []
        }
        panel={
          known
            ? {
                ...(skeleton.price
                  ? {
                      price: "",
                      ...(skeleton.price.note ? { priceNote: "" } : {}),
                    }
                  : {}),
                ...(skeleton.action ? { primary: { label: skeleton.action } } : {}),
                ...(skeleton.secondary ? { secondary: { label: skeleton.secondary } } : {}),
                facts: skeleton.facts.map((label) => ({ label, value: null })),
              }
            : {}
        }
        labels={{ loading }}
      />
    );
  }
  const status = (query.error as { status?: number } | null)?.status;
  return (
    <Container width="content" spacing="section">
      {status === 404 || status === 403 ? (
        <ErrorState
          kind="notFound"
          headingLevel={1}
          title={t("shell.record.goneTitle")}
          actions={<LinkButton href={back.href}>{back.label}</LinkButton>}
        >
          {t("shell.record.goneBody")}
        </ErrorState>
      ) : (
        <ErrorState
          headingLevel={1}
          actions={<Button onPress={() => void query.refetch()}>{t("shell.record.retry")}</Button>}
        >
          {t("shell.error.retry")}
        </ErrorState>
      )}
    </Container>
  );
}
