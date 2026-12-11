import { createFileRoute, notFound, redirect, rootRouteId } from "@tanstack/react-router";
import { AppFrame } from "../shell/client/AppFrame";
import { meQuery } from "../shell/client/RouteStates";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context, location, matches }) => {
    if (!context.session) {
      // A path no route claims does not exist for a visitor either; signing in would only lead back to it.
      if (matches.at(-1)?.routeId === "/_app/$") throw notFound({ routeId: rootRouteId });
      throw redirect({ to: "/sign-in", search: { next: location.href } });
    }
    const me = await context.queryClient.ensureQueryData(
      meQuery(context.runtime.mode, context.session.user.id),
    );
    return { user: context.session.user, me };
  },
  component: AppLayout,
});

function AppLayout() {
  const { runtime, me } = Route.useRouteContext();
  return <AppFrame runtime={runtime} me={me} />;
}
