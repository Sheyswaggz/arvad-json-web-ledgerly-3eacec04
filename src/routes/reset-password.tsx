import { createFileRoute } from "@tanstack/react-router";
import { ResetPassword } from "../shell/client/ResetPassword";

export const Route = createFileRoute("/reset-password")({
  // Better Auth lands here with ?token= for a good link and ?error= for a used or expired one.
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" && search.token.length <= 200 ? search.token : null,
  }),
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  const { token } = Route.useSearch();
  return <ResetPassword token={token} />;
}
