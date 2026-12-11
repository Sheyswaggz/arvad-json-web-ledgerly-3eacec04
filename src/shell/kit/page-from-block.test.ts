import { Linter, type ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

// The app's ESLint config, read where the app keeps it; the rule ships in it as the `ui` plugin.
const configUrl = new URL("../../../eslint.config.js", import.meta.url).href;
const { ui } = (await import(configUrl)) as { ui: ESLint.Plugin };

const FILE = "/app/src/features/m/client/Screens.tsx";
const ROUTE = "/app/src/custom/routes/_app.reports.tsx";
const IMPORTS = `import { Container, DetailTemplate, Heading, Stack, TableTemplate } from "@app/ds";
import { Suspense } from "react";
import { Loading, PageHeader, RecordState } from "../../../shell/api/client";
`;

function lint(code: string, filename = FILE, screens: string[] = ["Page"]) {
  return new Linter({ cwd: "/app" }).verify(
    code,
    [
      {
        files: ["**/*.tsx"],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { ui },
        rules: {
          "ui/page-from-block": ["error", { screens: { [FILE]: screens } }],
        },
      },
    ],
    { filename },
  );
}

describe("ui/page-from-block", () => {
  it("refuses a page that starts from a bare heading", () => {
    const messages = lint(`${IMPORTS}
export function Page() {
  return (
    <Container width="app" spacing="section">
      <Stack gap="md">
        <Heading level={1}>Items</Heading>
      </Stack>
    </Container>
  );
}`);
    expect(messages.map((m) => m.ruleId)).toEqual(["ui/page-from-block"]);
    expect(messages[0]!.message).toContain("<Heading>");
  });

  it("refuses a branch that renders bare primitives while the others are blocks", () => {
    const messages = lint(`${IMPORTS}
export function Page({ ready }: { ready: boolean }) {
  if (!ready) return <Loading label="x"><Stack /></Loading>;
  return ready ? <TableTemplate title="x" /> : <Stack><Heading level={1}>x</Heading></Stack>;
}`);
    expect(messages).toHaveLength(1);
  });

  it("refuses a look-alike that is not the shell's block", () => {
    const messages = lint(`import { Container } from "@app/ds";
function PageHeader() { return null; }
export function Page() {
  return <Container><PageHeader /></Container>;
}`);
    expect(messages).toHaveLength(1);
  });

  it("accepts templates and shell blocks, reached through the page container, stacks and holders", () => {
    const messages = lint(`${IMPORTS}
export function Page({ id }: { id: string }) {
  if (id === "a") return <TableTemplate title="x" />;
  if (id === "b") return <RecordState query={undefined as never}>{() => <DetailTemplate title="x" />}</RecordState>;
  if (id === "c") return <Suspense fallback={null}><DetailTemplate title="x" /></Suspense>;
  if (id === "d") return null;
  return (
    <Container width="app" spacing="section">
      <Stack gap="lg">
        {/* the page's header */}
        <PageHeader title="x" />
        <Heading level={2}>below the header, anything</Heading>
      </Stack>
    </Container>
  );
}`);
    expect(messages).toEqual([]);
  });

  it("checks only the screens, not the file's dialogs and widgets", () => {
    expect(
      lint(`${IMPORTS}
export function NewItemDialog() { return <Stack><Heading level={2}>x</Heading></Stack>; }`),
    ).toEqual([]);
  });

  it("checks an operator route's component", () => {
    const messages = lint(
      `${IMPORTS}
import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_app/reports")({ component: ReportsPage });
function ReportsPage() {
  return <Stack><Heading level={1}>Reports</Heading></Stack>;
}`,
      ROUTE,
      [],
    );
    expect(messages.map((m) => m.ruleId)).toEqual(["ui/page-from-block"]);
  });
});
