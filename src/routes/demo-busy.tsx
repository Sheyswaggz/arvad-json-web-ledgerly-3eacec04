import { createFileRoute, redirect } from "@tanstack/react-router";
import { DemoBusy } from "../shell/client/DemoBusy";
import { DEMO_STATE_KEY, demoApi } from "../shell/client/demo-api";
import { resumeTarget } from "../shell/client/SignIn";

/**
 * The demo's busy page: shown while it refuses this visitor a new copy. Outside the demo, with a session, or once a
 * copy may start, it goes on to the sign-in page, which offers the start again.
 */
export const Route = createFileRoute("/demo-busy")({
  validateSearch: (search: Record<string, unknown>) => ({
    next: typeof search.next === "string" ? search.next : "",
  }),
  beforeLoad: async ({ context, search }) => {
    if (context.session) throw redirect({ href: resumeTarget(search.next) });
    if (context.runtime.mode !== "demo")
      throw redirect({ to: "/sign-in", search: { next: search.next } });
    const state = await context.queryClient.fetchQuery({
      queryKey: DEMO_STATE_KEY,
      queryFn: demoApi.state,
    });
    if (state.started || state.admission.open)
      throw redirect({
        to: "/sign-in",
        search: { next: search.next },
        replace: true,
      });
    return { busy: state.admission };
  },
  component: DemoBusyRoute,
});

function DemoBusyRoute() {
  const { runtime, busy } = Route.useRouteContext();
  const { next } = Route.useSearch();
  return <DemoBusy runtime={runtime} busy={busy} next={next} />;
}
