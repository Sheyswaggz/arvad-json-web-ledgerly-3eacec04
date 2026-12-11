import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { NotFoundTemplate } from "../../../src/index.js";
import type { Example } from "../../types.js";

const art = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${svg}</svg>`)}`;
const MAP = art(
  `<ellipse cx="120" cy="142" rx="90" ry="10" fill="#8a93a6" fill-opacity="0.28"/><path d="M50 40 l45 -12 l50 12 l45 -12 v96 l-45 12 l-50 -12 l-45 12 z" fill="#eef0f5" stroke="#8a93a6" stroke-width="3" stroke-linejoin="round"/><path d="M95 28 v96 M145 40 v96" stroke="#c5cad6" stroke-width="3"/><path d="M66 104 q20 -30 44 -18 t50 -26" fill="none" stroke="#8a93a6" stroke-width="3" stroke-dasharray="6 6"/><path d="M168 46 l10 10 M178 46 l-10 10" stroke="#e0565b" stroke-width="4" stroke-linecap="round"/>`,
);

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "not-found");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="not-found" currentPath={shellPath} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Not found with search",
    pageLevel: true,
    render: () => page(
      <NotFoundTemplate
        title="We can't find that page"
        body="The link may be out of date, or the course may have moved. Search the catalogue to find it."
        illustration={<img src={MAP} alt="" width={240} height={160} />}
        search={{ label: "Search courses and programs", placeholder: "Try “data analytics”", onSubmit: () => {} }}
        homeHref="#home"
        secondaryLink={{ label: "Browse all subjects", href: "#subjects" }}
      />
    ),
  },
] satisfies Example[];
