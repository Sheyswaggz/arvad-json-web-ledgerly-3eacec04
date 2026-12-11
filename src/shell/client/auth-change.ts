import type { QueryClient } from "@tanstack/react-query";
import type { AnyRouter } from "@tanstack/react-router";

/**
 * After anything that changes who is signed in or which mode the visitor sees (sign-in, sign-up, demo sign-in,
 * sign-out, the Demo/Live switch): drop every cached query (the session, the visitor, the data of the previous
 * person or mode) and re-run the routes' loaders, so the next screen is decided by the new session.
 */
export async function afterAuthChange(queryClient: QueryClient, router: AnyRouter) {
  queryClient.clear();
  await router.invalidate();
}
