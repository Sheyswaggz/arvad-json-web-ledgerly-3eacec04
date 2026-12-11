import {
  Button,
  Container,
  Menu,
  MenuItem,
  MenuTrigger,
  Stack,
  Surface,
  Text,
  ToggleButton,
} from "@app/ds";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { t } from "./i18n";
import { afterAuthChange } from "./auth-change";
import { appNow } from "./clock";
import { afterClockMove, DEMO_STATE_KEY, demoApi } from "./demo-api";
import { DEMO_MAIL_KEY, demoMailApi } from "./demo-mail-api";
import { DemoMailLink } from "./DemoMailLink";
import { QaPanel } from "./QaPanel";
import { runtimeApi, type RuntimeInfo } from "./runtime";

type ClockStep = "next-morning" | "next-day";

const clockText = (at: Date) =>
  at.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** How often the demo mail's count is read while the page is in view: a scripted step may send mail meanwhile. */
const MAIL_POLL_MS = 30_000;

/**
 * The demo notice with the clock, the demo mail and its unread count, Reset, the QA tools when they are on, and the
 * Demo/Live switch when both modes are enabled.
 */
export function DemoBar({ runtime }: { runtime: RuntimeInfo }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDemo = runtime.mode === "demo";
  // A reset, a clock move or a mode change reloads queries, which takes a moment; its control shows it is working.
  const [busy, setBusy] = useState<"reset" | "mode" | "clock" | null>(null);
  const [clock, setClock] = useState<{ text: string; failed: boolean } | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  // The server answers `tools: true` only with DEMO_TOOLS=1 and production off; otherwise the panel is not rendered.
  const tools =
    useQuery({ queryKey: DEMO_STATE_KEY, queryFn: demoApi.state, enabled: isDemo }).data?.tools ===
    true;
  const mail = useQuery({
    queryKey: DEMO_MAIL_KEY,
    queryFn: demoMailApi.list,
    enabled: isDemo,
    refetchInterval: MAIL_POLL_MS,
  });
  const unread = mail.data?.unread ?? 0;
  // A write may send mail (a notification, an invitation): each successful one reads the demo mail again.
  useEffect(() => {
    if (!isDemo) return;
    return queryClient.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "success")
        void queryClient.invalidateQueries({ queryKey: DEMO_MAIL_KEY });
    });
  }, [isDemo, queryClient]);
  const run = async (what: "reset" | "mode", change: () => Promise<unknown>) => {
    setBusy(what);
    try {
      await change();
      setClock(null);
      await afterAuthChange(queryClient, router);
    } finally {
      setBusy(null);
    }
  };
  const move = async (step: ClockStep) => {
    setBusy("clock");
    try {
      const moved = await demoApi.moveClock({ step });
      setClock({
        text: t("shell.demo.clock.moved", {
          time: clockText(new Date(moved.now)),
          count: String(moved.ran.length),
        }),
        failed: false,
      });
      await afterClockMove(moved, queryClient, router);
    } catch {
      setClock({ text: t("shell.demo.clock.failed"), failed: true });
    } finally {
      setBusy(null);
    }
  };
  return (
    <Stack gap="sm">
      {runtime.modes.length > 1 && (
        // A row keeps the toggle at its own width; a column would stretch it across the page.
        <Container width="app" spacing="inset">
          <Stack direction="row">
            <ToggleButton
              isSelected={isDemo}
              isDisabled={busy !== null}
              onChange={(selected) =>
                void run("mode", () => runtimeApi.setMode(selected ? "demo" : "production"))
              }
            >
              {isDemo ? t("shell.mode.demo") : t("shell.mode.production")}
            </ToggleButton>
          </Stack>
        </Container>
      )}
      {isDemo && (
        // A slim strip, not an alert: the demo notice stays visible without pushing the page down. The strip
        // spans the frame; its words sit on the page's margins. Small controls match its small text and keep it
        // to one line beside a sidebar on a laptop screen.
        <Surface surface="sunken" padding="none" corner="none">
          <Container width="app" spacing="inset">
            <Stack direction="row" justify="between" align="center" gap="md" wrap="wrap">
              <Text role="body.sm" tone="secondary">
                {t("shell.demo.banner")}
              </Text>
              <Stack direction="row" align="center" gap="xs" wrap="wrap">
                <Text
                  role="body.sm"
                  tone={clock?.failed ? "danger" : "secondary"}
                  aria-live="polite"
                >
                  {clock?.text ?? t("shell.demo.clock.now", { time: clockText(appNow()) })}
                </Text>
                <MenuTrigger>
                  <Button
                    emphasis="text"
                    size="sm"
                    isPending={busy === "clock"}
                    isDisabled={busy !== null && busy !== "clock"}
                  >
                    {t("shell.demo.clock.move")}
                  </Button>
                  <Menu
                    onAction={(key) => void move(key === "next-day" ? "next-day" : "next-morning")}
                  >
                    <MenuItem id="next-morning">{t("shell.demo.clock.nextMorning")}</MenuItem>
                    <MenuItem id="next-day">{t("shell.demo.clock.nextDay")}</MenuItem>
                  </Menu>
                </MenuTrigger>
                <DemoMailLink unread={unread} />
                <Button
                  emphasis="text"
                  size="sm"
                  isPending={busy === "reset"}
                  isDisabled={busy !== null && busy !== "reset"}
                  onPress={() => void run("reset", () => runtimeApi.demoReset())}
                >
                  {t("shell.demo.reset")}
                </Button>
                {tools && (
                  <Button
                    emphasis="text"
                    size="sm"
                    isDisabled={busy !== null}
                    onPress={() => setToolsOpen(true)}
                  >
                    {t("shell.demo.tools.open")}
                  </Button>
                )}
              </Stack>
            </Stack>
          </Container>
        </Surface>
      )}
      {isDemo && tools && <QaPanel isOpen={toolsOpen} onOpenChange={setToolsOpen} />}
    </Stack>
  );
}
