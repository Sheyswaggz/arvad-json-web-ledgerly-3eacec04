import { AuthTemplate, Button, Stack, Text } from "@app/ds";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { DEMO_STATE_KEY, demoApi, retryMinutes, type DemoBusy as Busy } from "./demo-api";
import { t } from "./i18n";
import { runtimeApi, type RuntimeInfo } from "./runtime";

const COPY = {
  sessions: {
    title: "shell.demo.busy.sessions.title",
    body: "shell.demo.busy.sessions.body",
  },
  signups: {
    title: "shell.demo.busy.signups.title",
    body: "shell.demo.busy.signups.body",
  },
} as const;

const retryLine = (seconds: number) => {
  const minutes = retryMinutes(seconds);
  return minutes === 1
    ? t("shell.demo.busy.retryMinute")
    : t("shell.demo.busy.retryMinutes", { minutes: String(minutes) });
};

/**
 * The page a visitor lands on when the demo refuses a new copy: why in plain words, when to try again, a retry,
 * and, when production is on, the way to its sign-in. A retry's outcome is announced.
 */
export function DemoBusy({
  runtime,
  busy,
  next,
}: {
  runtime: RuntimeInfo;
  busy: Busy;
  next: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState(busy);
  const [pending, setPending] = useState<"retry" | "production" | null>(null);
  const [status, setStatus] = useState<string>(() => retryLine(busy.retryAfterSeconds));
  const copy = COPY[current.reason];

  const retry = async () => {
    setPending("retry");
    // Emptied while the retry runs (a no-break space keeps the line's height), so a repeated answer is announced again.
    setStatus("\u00a0");
    try {
      const result = await demoApi.start();
      if (result.started) {
        await queryClient.invalidateQueries({ queryKey: DEMO_STATE_KEY });
        await router.navigate({
          to: "/sign-in",
          search: { next },
          replace: true,
        });
        return;
      }
      setCurrent(result.busy);
      setStatus(`${t("shell.demo.busy.still")} ${retryLine(result.busy.retryAfterSeconds)}`);
    } catch {
      setStatus(t("shell.demo.busy.failed"));
    } finally {
      setPending(null);
    }
  };

  const toProduction = async () => {
    setPending("production");
    try {
      const { landing } = await runtimeApi.setMode("production", "/sign-in");
      // A full load: production's document, cache and session, with nothing kept from the demo.
      window.location.replace(landing);
    } catch {
      setStatus(t("shell.demo.busy.failed"));
      setPending(null);
    }
  };

  return (
    <AuthTemplate
      frame="page"
      mode="sign-in"
      modes={[]}
      title={t(copy.title)}
      description={t(copy.body)}
    >
      <Stack gap="md">
        <Text role="body.md" aria-live="polite">
          {status}
        </Text>
        <Stack gap="sm">
          <Button
            size="lg"
            // No pending state: a start that succeeds unmounts the button, and its pending announcement would outlive it.
            isDisabled={pending !== null}
            onPress={() => void retry()}
          >
            {t("shell.demo.busy.retry")}
          </Button>
          {runtime.modes.includes("production") && (
            <Button
              size="lg"
              emphasis="outlined"
              isPending={pending === "production"}
              isDisabled={pending === "retry"}
              onPress={() => void toProduction()}
            >
              {t("shell.demo.busy.production")}
            </Button>
          )}
        </Stack>
      </Stack>
    </AuthTemplate>
  );
}
