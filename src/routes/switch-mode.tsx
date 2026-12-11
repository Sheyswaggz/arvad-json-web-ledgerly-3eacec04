import { AuthTemplate, Button, Stack } from "@app/ds";
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { DEMO_ONLY_PATHS } from "../generated/registry";
import { t } from "../shell/client/i18n";
import { appPath, runtimeApi, type AppMode } from "../shell/client/runtime";

const COPY = {
  demo: {
    title: "shell.modeSwitch.toDemo.title",
    body: "shell.modeSwitch.toDemo.body",
    confirm: "shell.modeSwitch.toDemo.confirm",
    cancel: "shell.modeSwitch.toDemo.cancel",
  },
  production: {
    title: "shell.modeSwitch.toProduction.title",
    body: "shell.modeSwitch.toProduction.body",
    confirm: "shell.modeSwitch.toProduction.confirm",
    cancel: "shell.modeSwitch.toProduction.cancel",
  },
} as const;

/** A demo-only feature's pages do not exist in production, so a switch to it lands on the home instead. */
const existsIn = (mode: AppMode, path: string) =>
  mode !== "production" ||
  !DEMO_ONLY_PATHS.some((p) => path === p || path.startsWith(`${p}/`) || path.startsWith(`${p}?`));

/**
 * The page a `?mode=` link leads to when both modes are enabled: what switching does, then a confirm and a cancel.
 * Opened with one mode enabled, or for the mode the visitor is already in, it goes straight on to `next`.
 */
export const Route = createFileRoute("/switch-mode")({
  validateSearch: (search: Record<string, unknown>) => ({
    to: search.to === "demo" || search.to === "production" ? (search.to as AppMode) : null,
    next: appPath(search.next),
  }),
  beforeLoad: ({ context, search }) => {
    const { runtime } = context;
    if (
      !search.to ||
      runtime.modes.length < 2 ||
      !runtime.modes.includes(search.to) ||
      search.to === runtime.mode
    )
      throw redirect({ href: search.next, replace: true });
  },
  component: SwitchMode,
});

function SwitchMode() {
  const { to, next } = Route.useSearch();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");
  const mode = to ?? "production";
  const copy = COPY[mode];
  const confirm = async () => {
    setState("pending");
    try {
      const { landing } = await runtimeApi.setMode(mode, existsIn(mode, next) ? next : "/");
      // A full load: the new mode's document head, cache and push stream, with nothing kept from the old one.
      window.location.replace(landing);
    } catch {
      setState("failed");
    }
  };
  return (
    <AuthTemplate
      frame="page"
      mode="sign-in"
      modes={[]}
      title={t(copy.title)}
      description={t(copy.body)}
      serverError={state === "failed" ? { title: t("shell.modeSwitch.failed") } : undefined}
    >
      <Stack gap="sm">
        <Button size="lg" isPending={state === "pending"} onPress={() => void confirm()}>
          {t(copy.confirm)}
        </Button>
        <Button
          size="lg"
          emphasis="outlined"
          isDisabled={state === "pending"}
          onPress={() => void router.navigate({ href: next, replace: true })}
        >
          {t(copy.cancel)}
        </Button>
      </Stack>
    </AuthTemplate>
  );
}
