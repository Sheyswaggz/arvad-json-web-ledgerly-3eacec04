import { createFileRoute, redirect } from "@tanstack/react-router";
import { homeFor } from "../shell/client/home";
import { meQuery } from "../shell/client/RouteStates";

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    // Signed out, the sign-in page returns here, so the home is chosen once the person's role is known.
    if (!context.session) throw redirect({ to: "/sign-in", search: { next: "/" } });
    const me = await context.queryClient.ensureQueryData(
      meQuery(context.runtime.mode, context.session.user.id),
    );
    const home = homeFor(me.role);
    // The home's path and search come from the definition, so the router cannot type them.
    throw redirect({ to: home.to, search: home.search as never });
  },
});
