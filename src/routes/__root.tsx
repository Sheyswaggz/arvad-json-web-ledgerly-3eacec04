import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet, useRouter } from "@tanstack/react-router";
import { RouterProvider } from "react-aria-components";
import { syncAppClock } from "../shell/client/clock";
import { RouteError, RouteNotFound } from "../shell/client/RouteStates";
import { useDocumentTitle } from "../shell/client/title";
import { authClient, runtimeApi } from "../shell/client/runtime";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ context }) => {
    const runtime = await context.queryClient.ensureQueryData({
      queryKey: ["runtime"],
      queryFn: async () => {
        const info = await runtimeApi.info();
        syncAppClock(info.now);
        return info;
      },
    });
    const session = await context.queryClient.ensureQueryData({
      queryKey: ["session", runtime.mode],
      queryFn: async () => (await authClient.getSession()).data ?? null,
    });
    return { runtime, session };
  },
  component: Root,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

/** An app path the router owns: "/tasks", never "//host" or "https://…" or "#main". */
const isAppPath = (href: string) => href.startsWith("/") && !href.startsWith("//");

/**
 * Bridges kit links to the router: app paths navigate client-side; a same-page fragment (the skip
 * link) moves focus to its target; any other href is left to the browser untouched.
 */
function Root() {
  const router = useRouter();
  useDocumentTitle();
  return (
    <RouterProvider
      navigate={(href) => {
        if (isAppPath(href)) return void router.navigate({ to: href });
        if (href.startsWith("#")) {
          const target = document.getElementById(decodeURIComponent(href.slice(1)));
          target?.focus();
          target?.scrollIntoView();
          return void history.replaceState(history.state, "", href);
        }
        window.location.assign(href);
      }}
      useHref={(href) => (isAppPath(href) ? router.buildLocation({ to: href }).href : href)}
    >
      <Outlet />
    </RouterProvider>
  );
}
