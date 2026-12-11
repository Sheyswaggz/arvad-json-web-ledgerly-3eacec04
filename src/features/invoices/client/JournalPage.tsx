import {
  Container,
  Button,
  Card,
  Cell,
  Column,
  Row,
  SearchField,
  SegmentedControl,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableHeader,
  Text,
} from "@app/ds";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ACCOUNTS } from "../../../domains/accounting/shared/accounts";
import { trialBalance } from "../../../domains/accounting/shared/ledger";
import { orpc, PageHeader, StatusPill, t } from "../../../shell/api/client";
import type { TextSearch } from "../shared/search";
import { day, label, money } from "./common";

const FIRST: string | undefined = undefined;
const PAGES = 20;

/**
 * The ledger every invoice, payment, late fee and credit posts to: the trial balance per currency, which must
 * balance, and the journal's lines newest first, searched by document or memo on the server.
 */
export function JournalPage({ search }: { search: TextSearch }) {
  const navigate = useNavigate();
  const page = (q: string) =>
    orpc.accounting.postings.list.infiniteOptions({
      input: (cursor: string | undefined) => ({
        ...(q ? { q } : {}),
        ...(cursor ? { cursor } : {}),
      }),
      initialPageParam: FIRST,
      getNextPageParam: (last) => last.next ?? undefined,
    });
  const all = useInfiniteQuery(page(""));
  const shown = useInfiniteQuery(page(search.q));
  const loaded = all.data?.pages.length ?? 0;
  useEffect(() => {
    if (all.hasNextPage && !all.isFetchingNextPage && loaded < PAGES) void all.fetchNextPage();
  }, [all, loaded]);
  const postings = all.data?.pages.flatMap((p) => p.rows) ?? [];
  const currencies = [...new Set(postings.map((p) => p.currency))].sort();
  const [picked, setPicked] = useState<string | null>(null);
  const currency = picked && currencies.includes(picked) ? picked : (currencies[0] ?? "USD");
  const tb = trialBalance(postings.filter((p) => p.currency === currency));
  const lines = shown.data?.pages.flatMap((p) => p.rows) ?? [];
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        <PageHeader title={t("invoices.journal.title")} description={t("invoices.journal.lead")} />
        <Card title={t("invoices.journal.trialBalance")} headingLevel={2}>
          <Stack gap="md">
            <Stack direction="row" justify="between" align="center" wrap="wrap" gap="sm">
              {all.isPending ? (
                <Skeleton role="body.md" lines={1} width="half" />
              ) : currencies.length > 1 ? (
                <SegmentedControl
                  aria-label={t("invoices.aging.currency")}
                  options={currencies.map((c) => ({ id: c, label: c }))}
                  value={currency}
                  onChange={setPicked}
                />
              ) : (
                <Text tone="secondary">{currency}</Text>
              )}
              {all.isPending ? null : tb.balanced ? (
                <Text role="body.sm" tone="secondary">
                  {t("invoices.journal.balanced")}
                </Text>
              ) : (
                <StatusPill label={t("invoices.journal.unbalanced")} tone="danger" />
              )}
            </Stack>
            <Table
              aria-label={t("invoices.journal.trialBalance")}
              overflow="scroll"
              state={all.isPending ? "loading" : "ready"}
              loadingRows={ACCOUNTS.length}
              loadingLabel={t("invoices.journal.loading")}
            >
              <TableHeader>
                <Column isRowHeader>{t("invoices.journal.account")}</Column>
                <Column numeric>{t("invoices.journal.debit")}</Column>
                <Column numeric>{t("invoices.journal.credit")}</Column>
                <Column numeric>{t("invoices.journal.balance")}</Column>
              </TableHeader>
              <TableBody>
                {tb.accounts.map((a) => (
                  <Row key={a.account} id={a.account}>
                    <Cell>{label(`accounting.posting.account.${a.account}`)}</Cell>
                    <Cell numeric label={t("invoices.journal.debit")} short>
                      {a.debit ? money(a.debit, currency) : "–"}
                    </Cell>
                    <Cell numeric label={t("invoices.journal.credit")} short>
                      {a.credit ? money(a.credit, currency) : "–"}
                    </Cell>
                    <Cell numeric label={t("invoices.journal.balance")} short>
                      {a.balance ? money(a.balance, currency) : "–"}
                    </Cell>
                  </Row>
                ))}
              </TableBody>
            </Table>
          </Stack>
        </Card>
        <Card title={t("invoices.journal.entries")} headingLevel={2}>
          <Stack gap="md">
            <SearchField
              label={t("invoices.journal.search")}
              value={search.q}
              onChange={(q) =>
                void navigate({ to: "/invoices/journal", search: { q }, replace: true })
              }
            />
            {shown.isSuccess && lines.length === 0 ? (
              <Text tone="secondary">
                {search.q ? t("invoices.list.noMatchBody") : t("invoices.journal.empty")}
              </Text>
            ) : (
              <Table
                aria-label={t("invoices.journal.entries")}
                overflow="scroll"
                state={shown.isPending ? "loading" : "ready"}
                loadingLabel={t("invoices.journal.loading")}
              >
                <TableHeader>
                  <Column isRowHeader>{t("invoices.journal.document")}</Column>
                  <Column>{t("invoices.journal.posted")}</Column>
                  <Column>{t("invoices.journal.account")}</Column>
                  <Column numeric>{t("invoices.journal.debit")}</Column>
                  <Column numeric>{t("invoices.journal.credit")}</Column>
                </TableHeader>
                <TableBody>
                  {lines.map((p) => (
                    <Row key={p.id} id={p.id}>
                      <Cell>{p.memo || p.document}</Cell>
                      <Cell label={t("invoices.journal.posted")} short>
                        {day(p.postedAt)}
                      </Cell>
                      <Cell label={t("invoices.journal.account")} short>
                        {label(`accounting.posting.account.${p.account}`)}
                      </Cell>
                      <Cell numeric label={t("invoices.journal.debit")} short>
                        {p.debit ? money(p.debit, p.currency) : ""}
                      </Cell>
                      <Cell numeric label={t("invoices.journal.credit")} short>
                        {p.credit ? money(p.credit, p.currency) : ""}
                      </Cell>
                    </Row>
                  ))}
                </TableBody>
              </Table>
            )}
            {shown.hasNextPage && (
              <Stack direction="row" justify="center">
                <Button
                  emphasis="outlined"
                  onPress={() => void shown.fetchNextPage()}
                  isPending={shown.isFetchingNextPage}
                >
                  {t("invoices.list.more")}
                </Button>
              </Stack>
            )}
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}
