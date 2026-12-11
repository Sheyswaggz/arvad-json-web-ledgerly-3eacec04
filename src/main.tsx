import "../packages/ds/styles.css";
import { setLoadingDelay } from "@app/ds";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { routeTree } from "./routeTree.gen";
import { toastError } from "./shell/client/errors";
import { RoutePending } from "./shell/client/RouteStates";
import { LOADING_DELAY_MS } from "./shell/kit/Loading";

/** A 4xx answer (oRPC errors carry the HTTP status): retrying cannot change it. */
function isClientError(error: Error): boolean {
  const status = "status" in error ? error.status : undefined;
  return typeof status === "number" && status >= 400 && status < 500;
}

/**
 * One quick retry, and none for a 4xx answer: TanStack Query's default (three retries with exponential
 * backoff) keeps a failed screen in its loading state for about seven seconds.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, error) => failures < 1 && !isClientError(error),
      retryDelay: 300,
    },
    // A failed action always says why; a screen can still handle its own errors first.
    mutations: { onError: toastError },
  },
});
// A route whose chunk or guard takes longer than the loading delay shows a skeleton page; once shown it stays a
// moment, so a load that ends just after the delay does not flicker.
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPendingComponent: RoutePending,
  defaultPendingMs: LOADING_DELAY_MS,
  defaultPendingMinMs: 2 * LOADING_DELAY_MS,
});
// On the first load the screen is blank until the root and the frame have their session and access, so their
// skeleton frame shows at once (no faster answer could flash it) and leaves as soon as they resolve.
for (const id of ["__root__", "/_app"] as const)
  router.routesById[id]?.update({ pendingMs: 0, pendingMinMs: 0 });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// The document draws the frame (index.html) until the app's first content replaces it. Its skeletons already show,
// so the first load's show at once instead of after the delay, and the hand-over leaves no gap; later loads wait.
const container = document.getElementById("root")!;
const bootFrame = document.querySelector("[data-shell-boot]");
if (bootFrame) {
  setLoadingDelay(0);
  const restore = router.subscribe("onRendered", () => {
    restore();
    setLoadingDelay(LOADING_DELAY_MS);
  });
  // Runs after React's first commit and before the next paint, so the two frames never show together or apart.
  new MutationObserver((_, observer) => {
    if (!container.firstChild) return;
    observer.disconnect();
    bootFrame.remove();
  }).observe(container, { childList: true });
}

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
