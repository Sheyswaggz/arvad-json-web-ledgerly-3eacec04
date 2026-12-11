import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { BookmarkIcon, SearchIcon } from "../../../src/icons/index.js";
import { EmptyTemplate } from "../../../src/index.js";
import type { Example } from "../../types.js";

const art = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${svg}</svg>`)}`;
const SHELF = art(
  `<ellipse cx="120" cy="142" rx="90" ry="10" fill="#8a93a6" fill-opacity="0.28"/><rect x="40" y="112" width="160" height="8" rx="4" fill="#8a93a6"/><rect x="62" y="56" width="22" height="56" rx="3" fill="#eef0f5" stroke="#8a93a6" stroke-width="3"/><rect x="90" y="70" width="22" height="42" rx="3" fill="#eef0f5" stroke="#8a93a6" stroke-width="3" stroke-dasharray="5 5"/><rect x="118" y="62" width="22" height="50" rx="3" fill="#eef0f5" stroke="#8a93a6" stroke-width="3" stroke-dasharray="5 5"/><path d="M160 46 h18 v30 l-9 -7 l-9 7 z" fill="#f2b84b"/>`,
);

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "empty");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="empty" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Saved courses, empty",
    pageLevel: true,
    render: () => page(
      <EmptyTemplate
        title="Saved courses"
        description="Courses you bookmark appear here so you can come back to them."
        emptyTitle="No saved courses yet"
        body="Tap the bookmark on any course to save it for later. Saved courses sync across your devices."
        illustration={<img src={SHELF} alt="" width={240} height={160} />}
        icon={<BookmarkIcon />}
        action={{ label: "Explore courses", icon: <SearchIcon />, href: "#explore" }}
      />
    ),
  },
] satisfies Example[];
