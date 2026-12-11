import {
  AppShell,
  Container,
  ErrorState,
  LinkButton,
  NotFoundTemplate,
  ServerErrorTemplate,
} from "@app/ds";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useMatch, useRouter, useRouterState } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { HOME, SHELL_FACETS } from "../../generated/config";
import { NAV } from "../../generated/registry";
import { PageSkeleton } from "../kit/Loading";
import { DemoBar } from "./DemoBar";
import { t } from "./i18n";
import { loadMe } from "./me";
import { loadingPlaces } from "./nav-sections";
import type { RuntimeInfo } from "./runtime";
import "./RouteStates.css";

const FRAME = "/_app";

// The frame's chunk loads only for a signed-in person on a page that does not exist; the entry does not carry it.
const AppFrame = lazy(() => import("./AppFrame").then((m) => ({ default: m.AppFrame })));

/** The person's access in the current mode: the signed-in layout loads it, and a not-found page reads the same entry. */
export const meQuery = (mode: string, userId: string) => ({
  queryKey: ["me", mode, userId],
  queryFn: loadMe,
});

/**
 * How many places the pending frame draws: the destinations the generated sidebar lists on a page no owner holds.
 * The person's own list needs their access, and the document's frame (compiler/boot.ts), which this frame matches,
 * is the same for everyone.
 */
const DESTINATIONS = loadingPlaces(NAV);

/** The frame drawn while the person's access loads: a place for each destination, a skeleton page in main. */
function FramePending({ runtime }: { runtime?: RuntimeInfo }) {
  const label = t("shell.loading.page");
  return (
    <AppShell
      template="table"
      sections={[]}
      user={{ name: "" }}
      navigationState="loading"
      loadingDestinations={DESTINATIONS}
      loadingSwitcher={SHELL_FACETS.workspaces}
    >
      {runtime && <DemoBar runtime={runtime} />}
      <PageSkeleton label={label} />
    </AppShell>
  );
}

/**
 * The router's pending state. A signed-in page waiting on its chunk or guard shows a skeleton page inside the
 * frame; while the frame itself waits (the session and the person's access load first), the frame is drawn
 * around it with its navigation loading. A signed-out page keeps an empty, busy main.
 */
export function RoutePending() {
  const routeId = String(useMatch({ strict: false, select: (m) => m.routeId as unknown }) ?? "");
  const framed = useRouterState({
    select: (s) => s.matches.some((m) => m.routeId === FRAME),
  });
  // Once the root has loaded the runtime, the demo notice takes its place above the page as the frame will draw it.
  const runtime = useRouterState({
    select: (s) => (s.matches[0]?.context as { runtime?: RuntimeInfo } | undefined)?.runtime,
  });
  const label = t("shell.loading.page");
  if (routeId.startsWith(`${FRAME}/`)) return <PageSkeleton label={label} />;
  if (!framed)
    return (
      <main id="main" tabIndex={-1} aria-busy="true">
        <span role="status" className="ds-visually-hidden">
          {label}
        </span>
      </main>
    );
  return <FramePending runtime={runtime} />;
}

/** Route errors and unknown paths keep the frame (skip link, header, main landmark, footer). */
export function RouteError() {
  const router = useRouter();
  return (
    <AppShell template="server-error">
      <ServerErrorTemplate
        title={t("shell.error.title")}
        onRetry={() => void router.invalidate()}
      />
    </AppShell>
  );
}

/**
 * A page that does not exist for this person (a permission they lack, a demo-only page in production), or a
 * visitor's unknown path. A page guard's not-found reaches the root, past the signed-in layout, so a signed-in
 * person gets their own frame drawn here with the state inside it; a visitor gets the public frame. A signed-in
 * person's unknown path never comes here: the layout's catch-all route shows it.
 */
export function RouteNotFound() {
  const { pathname } = useLocation();
  const root = useRouterState({
    select: (s) =>
      s.matches[0]?.context as
        { runtime?: RuntimeInfo; session?: { user: { id: string } } | null } | undefined,
  });
  if (root?.runtime && root.session)
    return <SignedInNotFound runtime={root.runtime} userId={root.session.user.id} />;
  return (
    <AppShell template="not-found" currentPath={pathname}>
      <NotFoundTemplate
        title={t("shell.notFound.title")}
        body={t("shell.notFound.body")}
        labels={{ home: t("shell.notFound.home") }}
        homeHref={HOME}
      />
    </AppShell>
  );
}

function SignedInNotFound({ runtime, userId }: { runtime: RuntimeInfo; userId: string }) {
  const { pathname } = useLocation();
  const me = useQuery(meQuery(runtime.mode, userId));
  if (me.data)
    return (
      <Suspense fallback={<FramePending runtime={runtime} />}>
        <AppFrame runtime={runtime} me={me.data}>
          <NotFoundState />
        </AppFrame>
      </Suspense>
    );
  if (me.isPending) return <FramePending runtime={runtime} />;
  // Without the person's access there is no frame to draw, so the state stands on its own page.
  return (
    <AppShell template="not-found" currentPath={pathname}>
      <NotFoundState />
    </AppShell>
  );
}

/** The not-found state in a page's main column, with the way back to the app's home. */
export function NotFoundState() {
  return (
    <Container width="content" spacing="section" className="shell-not-found">
      <ErrorState
        kind="notFound"
        size="page"
        headingLevel={1}
        title={t("shell.notFound.title")}
        actions={<LinkButton href={HOME}>{t("shell.notFound.home")}</LinkButton>}
      >
        {t("shell.notFound.body")}
      </ErrorState>
    </Container>
  );
}
