import { AuthTemplate, Button, Stack } from "@app/ds";
import { SignInMark, type SignInProvider } from "@app/ds/social";
import { APP, AUTH } from "../../generated/config";
import { PersonCell } from "../kit";
import { roleLabel } from "./roles";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { t, type MessageKey } from "./i18n";
import { afterAuthChange } from "./auth-change";
import { DEMO_STATE_KEY, demoApi } from "./demo-api";
import { toastError } from "./errors";
import { authClient, runtimeApi, type RuntimeInfo } from "./runtime";

/**
 * Where a signed-out deep link resumes: an app path only, so the parameter cannot send anyone off-site. Without one
 * it is the app's root, which leads each role to its home.
 */
export function resumeTarget(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/sign-in")
    ? next
    : "/";
}

export function SignIn({ runtime, next }: { runtime: RuntimeInfo; next: string }) {
  if (runtime.mode !== "demo") return <EmailSignIn next={next} />;
  // The demo's way in sits in the same card as the email sign-in: the logo, title, then the demo's people.
  return (
    <AuthTemplate
      frame="page"
      mode="sign-in"
      modes={["sign-in"]}
      title={t("shell.demo.title")}
      description={APP.tagline ?? undefined}
    >
      <DemoSignIn next={next} />
    </AuthTemplate>
  );
}

function DemoSignIn({ next }: { next: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: DEMO_STATE_KEY, queryFn: demoApi.state });
  return (
    <Stack gap="md">
      {!state.data?.started ? (
        <Button
          size="lg"
          onPress={async () => {
            try {
              const result = await demoApi.start();
              // At a cap the busy page says why and when to try again.
              if (result.started) await state.refetch();
              else await router.navigate({ to: "/demo-busy", search: { next } });
            } catch (error) {
              toastError(error);
            }
          }}
        >
          {t("shell.demo.start")}
        </Button>
      ) : (
        state.data.people.map((p) => (
          <Stack key={p.id} direction="row" justify="between" align="center" gap="md">
            <PersonCell name={p.name} detail={roleLabel(p.role)} />
            <Button
              emphasis="outlined"
              aria-label={t("shell.demo.signInAs", { name: p.name })}
              onPress={async () => {
                await runtimeApi.demoSignIn(p.id);
                await afterAuthChange(queryClient, router);
                await router.navigate({ href: resumeTarget(next) });
              }}
            >
              {t("shell.demo.signIn")}
            </Button>
          </Stack>
        ))
      )}
    </Stack>
  );
}

/** Provider names are brands: never translated. */
const PROVIDER_NAMES: Record<string, string> = {
  google: "Google",
  github: "GitHub",
  microsoft: "Microsoft",
  apple: "Apple",
};
const MARKED: Record<string, true> = { google: true, apple: true };

type EmailMode = "sign-in" | "sign-up" | "forgot-password" | "magic-link";

function EmailSignIn({ next }: { next: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<EmailMode>("sign-in");
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const capabilities = useQuery({ queryKey: ["capabilities"], queryFn: runtimeApi.capabilities });
  const providers = useQuery({ queryKey: ["sign-in-providers"], queryFn: runtimeApi.providers });
  // Invite-only apps offer sign-up on the way to an invitation; the server accepts only the invited email.
  const canSignUp =
    AUTH.signUp === "public" || (AUTH.signUp === "invite" && next.startsWith("/invite/"));
  const emails = capabilities.data?.email === true;
  // Only the steps that work here: a link to a step that cannot finish would lead nowhere.
  const modes: EmailMode[] = [
    "sign-in",
    ...(canSignUp ? (["sign-up"] as const) : []),
    ...(emails ? (["forgot-password"] as const) : []),
    ...(emails && AUTH.methods.includes("magic-link") ? (["magic-link"] as const) : []),
  ];
  if (sentTo)
    return (
      <AuthTemplate
        frame="page"
        mode="sign-in"
        modes={["sign-in"]}
        title={t("shell.signIn.checkEmail")}
        description={t("shell.signIn.sentTo", { email: sentTo })}
      >
        <Button
          emphasis="outlined"
          onPress={() => {
            setSentTo(null);
            setMode("sign-in");
          }}
        >
          {t("shell.signIn.back")}
        </Button>
      </AuthTemplate>
    );
  const failure: Record<EmailMode, MessageKey> = {
    "sign-in": "shell.signIn.failed",
    "sign-up": "shell.signUp.failed",
    "forgot-password": "shell.signIn.sendFailed",
    "magic-link": "shell.signIn.sendFailed",
  };
  return (
    <AuthTemplate
      frame="page"
      mode={mode}
      modes={modes}

      description={APP.tagline ?? undefined}
      pending={pending}
      providers={(providers.data?.providers ?? []).map((id) => ({
        id,
        label: PROVIDER_NAMES[id] ?? id,
        // The design system draws the marks it has (Google, Apple); the others show their name alone.
        ...(id in MARKED ? { icon: <SignInMark provider={id as SignInProvider} /> } : {}),
      }))}
      onProvider={(id) =>
        void authClient.signIn.social({ provider: id, callbackURL: resumeTarget(next) })
      }
      serverError={failed ? { title: t(failure[mode]) } : undefined}
      onModeChange={(m) => {
        if (modes.includes(m as EmailMode)) {
          setFailed(false);
          setMode(m as EmailMode);
        }
      }}
      labels={{ passwordHelp: t("shell.signIn.passwordHelp") }}
      onSubmit={async (m, values) => {
        setPending(true);
        const email = values.email ?? "";
        const password = values.password ?? "";
        const result =
          m === "sign-up"
            ? await authClient.signUp.email({ email, password, name: values.name ?? "" })
            : m === "forgot-password"
              ? await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" })
              : m === "magic-link"
                ? await authClient.signIn.magicLink({ email, callbackURL: resumeTarget(next) })
                : await authClient.signIn.email({ email, password });
        setPending(false);
        setFailed(!!result.error);
        if (result.error) return;
        if (m === "forgot-password" || m === "magic-link") return setSentTo(email);
        await afterAuthChange(queryClient, router);
        await router.navigate({ href: resumeTarget(next) });
      }}
    />
  );
}
