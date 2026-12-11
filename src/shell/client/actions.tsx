import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SHELL_FACETS } from "../../generated/config";
import { ACTIONS, DIALOGS, ONBOARDING } from "../../generated/registry";
import { toastError } from "./errors";
import { can } from "./guards";
import type { Me } from "./me";
import { useExists } from "./modes";
import { itemsDoneBy } from "./onboarding-marks";
import { callPath, familyKey, queryKeyOf, scopeKey } from "./rpc";

interface ActionsApi {
  /** Runs a declared action: navigates, calls its API, or opens its dialog. */
  run(id: string): void;
  /** The action exists for this person (their role holds its permission). */
  allowed(id: string): boolean;
}

const ActionsContext = createContext<ActionsApi | null>(null);

export function useActions(): ActionsApi {
  const api = useContext(ActionsContext);
  if (!api) throw new Error("useActions outside the app frame");
  return api;
}

const ONBOARDING_STATE = ["shell", "onboarding", "state"] as const;

/** The host every action runs through, and the one place dialogs open. */
export function ActionsHost({ me, children }: { me: Me; children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<{ dialog: string; action: string } | null>(null);
  // A dialog belongs to the page it opened on: leaving the page (an upgrade prompt's way to the plans) closes it.
  const pathname = useLocation({ select: (l) => l.pathname });
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(null);
  }
  const exists = useExists();
  const allowed = useCallback(
    (id: string) => {
      const a = ACTIONS[id];
      return !!a && can(me, a.permission) && (a.kind !== "navigate" || exists(a.to));
    },
    [me, exists],
  );
  // An onboarding item done by an action is recorded once that action succeeds; the server keeps each item once.
  const markDone = useCallback(
    (action: string) => {
      if (!SHELL_FACETS.onboarding) return;
      const done =
        queryClient.getQueryData<{ done: string[] }>(queryKeyOf(ONBOARDING_STATE))?.done ?? [];
      const items = itemsDoneBy(ONBOARDING, action).filter((item) => !done.includes(item));
      if (!items.length) return;
      void Promise.all(items.map((item) => callPath(["shell", "onboarding", "mark"], { item })))
        .then(() =>
          queryClient.invalidateQueries({
            queryKey: familyKey(["shell", "onboarding"]),
          }),
        )
        // Unrecorded, the item stays open on the checklist and the action's next success records it.
        .catch(() => undefined);
    },
    [queryClient],
  );
  const run = useCallback(
    (id: string) => {
      const a = ACTIONS[id];
      if (!a || !allowed(id)) return;
      if (a.kind === "navigate") void router.navigate({ to: a.to }).then(() => markDone(id));
      else if (a.kind === "dialog") setOpen({ dialog: a.dialog, action: id });
      else
        void callPath(a.api)
          .then(() => {
            markDone(id);
            return queryClient.invalidateQueries({ queryKey: [...scopeKey()] });
          })
          // The key names the refused API, so a refusal for want of a plan opens the prompt for what it lacked.
          .catch((error: unknown) =>
            toastError(error, undefined, undefined, { mutationKey: [a.api] }),
          );
    },
    [allowed, markDone, queryClient, router],
  );
  // A dialog's action succeeds when the dialog's own call does: an API call it makes (a keyed mutation) succeeding
  // while it is open. A file upload has no key, so attaching a file and then cancelling completes nothing.
  const openAction = open?.action;
  useEffect(() => {
    if (!openAction || !itemsDoneBy(ONBOARDING, openAction).length) return;
    return queryClient.getMutationCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "success" &&
        event.mutation.options.mutationKey
      )
        markDone(openAction);
    });
  }, [openAction, markDone, queryClient]);
  const api = useMemo(() => ({ run, allowed }), [run, allowed]);
  const Dialog = open ? DIALOGS[open.dialog]?.component : undefined;
  return (
    <ActionsContext.Provider value={api}>
      {children}
      {Dialog && (
        <Suspense fallback={null}>
          <Dialog onClose={() => setOpen(null)} />
        </Suspense>
      )}
    </ActionsContext.Provider>
  );
}
