import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { ServerErrorTemplate } from "../../../src/index.js";
import type { Example } from "../../types.js";

const art = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${svg}</svg>`)}`;
const SERVER = art(
  `<ellipse cx="120" cy="142" rx="90" ry="10" fill="#8a93a6" fill-opacity="0.28"/><rect x="72" y="28" width="96" height="30" rx="6" fill="#eef0f5" stroke="#8a93a6" stroke-width="3"/><rect x="72" y="64" width="96" height="30" rx="6" fill="#eef0f5" stroke="#8a93a6" stroke-width="3"/><rect x="72" y="100" width="96" height="30" rx="6" fill="#eef0f5" stroke="#8a93a6" stroke-width="3"/><circle cx="88" cy="43" r="4" fill="#4caf7a"/><circle cx="88" cy="79" r="4" fill="#e0565b"/><circle cx="88" cy="115" r="4" fill="#4caf7a"/><path d="M104 43 h48 M104 79 h48 M104 115 h48" stroke="#c5cad6" stroke-width="4" stroke-linecap="round"/><path d="M182 52 l10 -14 l-2 12 l10 -2 l-12 16" fill="#f2b84b"/>`,
);

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "server-error");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="server-error" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Server error",
    pageLevel: true,
    render: () => page(
      <ServerErrorTemplate
        title="Something went wrong on our side"
        body="We couldn't open this page. Your progress is saved. Try again in a few minutes."
        reference="7F3A-21C9"
        illustration={<img src={SERVER} alt="" width={240} height={160} />}
        onRetry={() => {}}
        secondaryLink={{ label: "Check the service status", href: "https://status.example.com", isExternal: true }}
      />
    ),
  },
] satisfies Example[];
