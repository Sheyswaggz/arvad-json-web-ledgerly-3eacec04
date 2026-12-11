import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import {
  AuthTemplate,
  Button,
  Link,
  type AuthTemplateProvider,
} from "../../../src/index.js";
import { SignInMark, signInLabel } from "../../../src/icons/social.js";
import type { Example } from "../../types.js";

const PROVIDERS: AuthTemplateProvider[] = (["google", "apple"] as const).map((provider) => ({
  id: provider,
  label: signInLabel(provider),
  icon: <SignInMark provider={provider} />,
}));

const HREFS = {
  "sign-in": "#sign-in",
  "sign-up": "#sign-up",
  "magic-link": "#magic-link",
  "one-time-code": "#code",
  "forgot-password": "#forgot",
};

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "auth");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="auth" currentPath={shellPath} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Sign in with social providers",
    pageLevel: true,
    render: () => page(
      <AuthTemplate
        mode="sign-in"
        description="Pick up where you left off."
        providers={PROVIDERS}
        modeHref={HREFS}
      />
    ),
  },
  {
    name: "Sign up with terms",
    pageLevel: true,
    render: () => page(
      <AuthTemplate
        mode="sign-up"
        description="Join 2 million learners. It's free to start."
        providers={PROVIDERS}
        modeHref={HREFS}
        legal={
          <>
            By continuing you agree to the{" "}
            <Link context="inline" href="#terms">Terms of Use</Link> and{" "}
            <Link context="inline" href="#privacy">Privacy Notice</Link>.
          </>
        }
      />
    ),
  },
  {
    name: "One-time code after a failed attempt",
    pageLevel: true,
    render: () => page(
      <AuthTemplate
        mode="one-time-code"
        codeDestination="amara.okafor@example.com"
        serverError={{
          title: "That code has expired.",
          body: "Codes last 10 minutes. Request a new one and try again.",
        }}
        onResendCode={() => {}}
        modeHref={HREFS}
      />
    ),
  },
  {
    name: "Forgot password",
    pageLevel: true,
    render: () => page(<AuthTemplate mode="forgot-password" modeHref={HREFS} />),
  },
  {
    name: "Sign in on a page of its own",
    pageLevel: true,
    render: () => <AuthTemplate mode="sign-in" frame="page" modeHref={HREFS} />,
  },
  {
    name: "An invitation in place of the form",
    pageLevel: true,
    render: () =>
      page(
        <AuthTemplate mode="sign-in" modes={["sign-in"]} title="Join Studio North" description="Maya Ortiz invited you to work together.">
          <Button size="lg">Accept invitation</Button>
        </AuthTemplate>,
      ),
  },
] satisfies Example[];
