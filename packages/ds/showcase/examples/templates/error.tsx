import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { ErrorTemplate } from "../../../src/index.js";
import type { Example } from "../../types.js";

const art = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${svg}</svg>`)}`;
const BROKEN = art(
  `<ellipse cx="120" cy="140" rx="90" ry="10" fill="#8a93a6" fill-opacity="0.28"/><rect x="58" y="34" width="124" height="88" rx="10" fill="#eef0f5" stroke="#8a93a6" stroke-width="3"/><rect x="58" y="34" width="124" height="18" rx="9" fill="#c5cad6"/><circle cx="70" cy="43" r="3" fill="#8a93a6"/><circle cx="80" cy="43" r="3" fill="#8a93a6"/><path d="M96 74 l14 14 M110 74 l-14 14 M130 74 l14 14 M144 74 l-14 14" stroke="#e0565b" stroke-width="4" stroke-linecap="round"/><path d="M100 108 q20 -10 40 0" fill="none" stroke="#8a93a6" stroke-width="3" stroke-linecap="round"/>`,
);

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "error");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="error" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Grades failed to load",
    pageLevel: true,
    render: () => page(
      <ErrorTemplate
        title="We couldn't load your grades"
        body="Your submitted work is safe. Try again in a moment, or go back to your course."
        illustration={<img src={BROKEN} alt="" width={240} height={160} />}
        onRetry={() => {}}
        secondaryLink={{ label: "Back to the course", href: "#course" }}
      />
    ),
  },
] satisfies Example[];
