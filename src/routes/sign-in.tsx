import { createFileRoute, redirect } from "@tanstack/react-router";
import { resumeTarget } from "../shell/client/SignIn";
import { SignIn } from "../shell/client/SignIn";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (search: Record<string, unknown>) => ({
    next: typeof search.next === "string" ? search.next : "",
  }),
  beforeLoad: ({ context, search }) => {
    if (context.session) throw redirect({ href: resumeTarget(search.next) });
  },
  component: SignInRoute,
});

function SignInRoute() {
  const { runtime } = Route.useRouteContext();
  const { next } = Route.useSearch();
  return <SignIn runtime={runtime} next={next} />;
}
