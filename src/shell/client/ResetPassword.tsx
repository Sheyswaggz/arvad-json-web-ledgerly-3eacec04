import { AuthTemplate, Button, Form, InlineNotification, PasswordField, Stack } from "@app/ds";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { afterAuthChange } from "./auth-change";
import { t } from "./i18n";
import { authClient } from "./runtime";

/** The reset link's page: a new password for a good link, a way back for a used or expired one. */
export function ResetPassword({ token }: { token: string | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"form" | "pending" | "failed" | "done">("form");
  const toSignIn = () => void router.navigate({ to: "/sign-in", search: { next: "" } });
  if (!token)
    return (
      <AuthTemplate
        frame="page"
        mode="forgot-password"
        modes={["forgot-password"]}
        title={t("shell.reset.goneTitle")}
        description={t("shell.reset.goneBody")}
      >
        <Button size="lg" onPress={toSignIn}>
          {t("shell.reset.toSignIn")}
        </Button>
      </AuthTemplate>
    );
  if (state === "done")
    return (
      <AuthTemplate
        frame="page"
        mode="forgot-password"
        modes={["forgot-password"]}
        title={t("shell.reset.doneTitle")}
        description={t("shell.reset.doneBody")}
      >
        <Button size="lg" onPress={toSignIn}>
          {t("shell.reset.toSignIn")}
        </Button>
      </AuthTemplate>
    );
  return (
    <AuthTemplate
      frame="page"
      mode="forgot-password"
      modes={["forgot-password"]}
      title={t("shell.reset.title")}
      description={t("shell.reset.body")}
    >
      <Form
        onSubmit={async (e) => {
          e.preventDefault();
          setState("pending");
          const result = await authClient.resetPassword({
            newPassword: password,
            token,
          });
          setState(result.error ? "failed" : "done");
          // In the demo the reset signs its person in, so the cached session reloads.
          if (!result.error) await afterAuthChange(queryClient, router);
        }}
      >
        <Stack gap="md">
          {state === "failed" && (
            <InlineNotification tone="danger" title={t("shell.reset.failed")} />
          )}
          <PasswordField
            label={t("shell.reset.password")}
            autoComplete="new-password"
            isRequired
            minLength={10}
            value={password}
            onChange={setPassword}
          />
          <Button type="submit" size="lg" isPending={state === "pending"}>
            {t("shell.reset.save")}
          </Button>
        </Stack>
      </Form>
    </AuthTemplate>
  );
}
