import {
  Container,
  Card,
  Cell,
  Chart,
  Column,
  Grid,
  Link,
  Row,
  SegmentedControl,
  Stack,
  Stat,
  Table,
  TableBody,
  TableHeader,
  Text,
} from "@app/ds";
import { useState } from "react";
import { agingReport, BUCKETS, cashForecast } from "../../../domains/accounting/shared/aging";
import { exponentOf } from "../../../domains/accounting/shared/money";
import { appNow, Loading, PageHeader, SkeletonCard, t } from "../../../shell/api/client";
import { label, money, useCustomers, useOpenInvoices } from "./common";

/**
 * Receivables by age: what each client owes in total and in each lateness bucket, and the money expected in over the
 * next six weeks from due dates. Amounts are never added across currencies; a workspace that bills in several picks one.
 */
export function AgingPage() {
  const customers = useCustomers();
  const open = useOpenInvoices();
  // The currency most open invoices are in leads; the others are a tap away.
  const counts = new Map<string, number>();
  for (const r of open.rows) counts.set(r.currency, (counts.get(r.currency) ?? 0) + 1);
  const currencies = [...counts.keys()].sort(
    (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b),
  );
  const [picked, setPicked] = useState<string | null>(null);
  const currency = picked && currencies.includes(picked) ? picked : (currencies[0] ?? "USD");
  const items = open.rows
    .filter((r) => r.currency === currency)
    .map((r) => ({ customer: r.customer, balance: r.balance, dueAt: r.dueAt }));
  const now = appNow();
  const report = agingReport(items, now);
  const forecast = cashForecast(items, now);
  const scale = 10 ** exponentOf(currency);
  if (open.isPending || customers.query.isPending)
    return (
      <Container width="app" spacing="section">
        <Stack gap="lg">
          <PageHeader title={t("invoices.aging.title")} description={t("invoices.aging.lead")} />
          <Loading label={t("invoices.aging.loading")}>
            <Stack gap="lg">
              <SkeletonCard rows={2} />
              <SkeletonCard rows={6} />
            </Stack>
          </Loading>
        </Stack>
      </Container>
    );
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        <PageHeader title={t("invoices.aging.title")} description={t("invoices.aging.lead")} />
        {currencies.length > 1 && (
          <SegmentedControl
            aria-label={t("invoices.aging.currency")}
            options={currencies.map((c) => ({ id: c, label: c }))}
            value={currency}
            onChange={setPicked}
          />
        )}
        <Grid columns="1/2/4" gap="md">
          <Card>
            <Stat
              size="sm"
              label={t("invoices.aging.total")}
              value={money(report.total, currency)}
            />
          </Card>
          <Card>
            <Stat
              size="sm"
              label={label("invoices.invoice.aging.notDue")}
              value={money(report.totals.notDue, currency)}
            />
          </Card>
          <Card>
            <Stat
              size="sm"
              label={t("invoices.aging.late")}
              value={money(report.total - report.totals.notDue, currency)}
            />
          </Card>
          <Card>
            <Stat
              size="sm"
              label={label("invoices.invoice.aging.d90plus")}
              value={money(report.totals.d90plus, currency)}
            />
          </Card>
        </Grid>
        <Card title={t("invoices.aging.byClient")} headingLevel={2}>
          {report.rows.length ? (
            <Table aria-label={t("invoices.aging.byClient")} overflow="scroll">
              <TableHeader>
                <Column isRowHeader>{t("invoices.column.client")}</Column>
                <Column numeric>{t("invoices.aging.total")}</Column>
                {BUCKETS.map((b) => (
                  <Column key={b} numeric>
                    {label(`invoices.invoice.aging.${b}`)}
                  </Column>
                ))}
              </TableHeader>
              <TableBody>
                {report.rows.map((r) => (
                  <Row key={r.customer} id={r.customer}>
                    <Cell rowHeader short>
                      <Link href={`/invoices/clients/${r.customer}`}>
                        {customers.byId.get(r.customer)?.name ?? ""}
                      </Link>
                    </Cell>
                    <Cell numeric label={t("invoices.aging.total")} short>
                      {money(r.total, currency)}
                    </Cell>
                    {BUCKETS.map((b) => (
                      <Cell key={b} numeric label={label(`invoices.invoice.aging.${b}`)} short>
                        {r.buckets[b] ? money(r.buckets[b], currency) : "–"}
                      </Cell>
                    ))}
                  </Row>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Text tone="secondary">{t("invoices.aging.nothingOwed")}</Text>
          )}
        </Card>
        {report.total > 0 && (
          <Card
            title={t("invoices.aging.forecast")}
            description={t("invoices.aging.forecastLead")}
            headingLevel={2}
          >
            <Chart
              kind="bar"
              label={t("invoices.aging.forecast")}
              categories={forecast.map((w) =>
                new Date(`${w.start}T00:00:00.000Z`).toLocaleDateString("en-US", {
                  day: "numeric",
                  month: "short",
                  timeZone: "UTC",
                }),
              )}
              series={[
                {
                  id: "expected",
                  label: t("invoices.aging.expected"),
                  values: forecast.map((w) => w.expected / scale),
                },
              ]}
              formatValue={(v) => money(Math.round(v * scale), currency)}
            />
          </Card>
        )}
      </Stack>
    </Container>
  );
}
