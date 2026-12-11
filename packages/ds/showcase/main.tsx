import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { setLoadingDelay } from "../src/lib/delay.js";
import type { Example } from "./types.js";

const params = new URLSearchParams(location.search);
const root = document.documentElement;
root.dataset.mode = params.get("mode") ?? "light";
root.dataset.contrast = params.get("contrast") ?? "standard";
if (params.get("motion")) root.dataset.motion = params.get("motion")!;
if (params.get("dir")) root.dir = params.get("dir")!;
// Screenshots and QA capture a page as soon as it loads, so loading states show their skeletons at once
// here; ?delay=150 shows the wait a product page has.
setLoadingDelay(Number(params.get("delay") ?? 0));
const only = params.get("only")?.split(",");
const surfaces = params.get("surfaces")?.split(",") ?? ["default", "inverse", "brand", "sunken"];

const modules = import.meta.glob<{ default: Example[] }>("./examples/**/*.tsx", { eager: true });
const groups = Object.entries(modules)
  .map(([path, mod]) => ({ id: path.split("/").pop()!.replace(".tsx", ""), kind: path.split("/")[2], examples: mod.default }))
  // Kind and id together: the table template and the table component are different sections.
  // "@components" (or "@compositions", "@templates") keeps every entry of that kind.
  .filter((g) => !only || only.includes(g.id) || only.includes("@" + g.kind))
  .sort((a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));

// Full-page examples (templates, shells, page headers) are pages: each renders alone in
// its own document (?page=<kind>/<id>/<index>), with its own single h1, so page-level
// checks (one h1, landmarks, skip link) see exactly what a product page would.
const pageParam = params.get("page");
const pages = groups.flatMap((g) => g.examples.flatMap((ex, i) => (ex.pageLevel ? [g.kind + "/" + g.id + "/" + i] : [])));
(window as unknown as { __showcasePages: string[] }).__showcasePages = pages;

function Page({ path }: { path: string }) {
  const [kind, id, index] = path.split("/");
  const group = groups.find((g) => g.kind === kind && g.id === id);
  const ex = group?.examples[Number(index)];
  return ex ? <div data-section={(kind === "components" ? "" : kind.replace(/s$/, "") + ":") + id} data-page={path}>{ex.render()}</div> : <p>Unknown page {path}</p>;
}

function Showcase() {
  return (
    <main id="main" className="showcase">
      <h1 className="ds-visually-hidden">Ledgerly design system showcase</h1>
      {groups.map((g) => (
        <section key={g.kind + "/" + g.id} data-showcase={g.id} data-section={g.kind === "components" ? g.id : g.kind.replace(/s$/, "") + ":" + g.id} className="showcase-group">
          <h2 className="ds-text-title-lg">{g.kind === "components" ? g.id : g.kind.replace(/s$/, "") + ": " + g.id}</h2>
          {g.examples.map((ex, i) =>
            ex.pageLevel ? (
              <p key={ex.name} className="ds-text-body-md">
                <a href={"?" + new URLSearchParams({ ...Object.fromEntries(params), page: g.kind + "/" + g.id + "/" + i }).toString()}>{ex.name}</a> (full page)
              </p>
            ) : (
              <div key={ex.name} className="showcase-example">
                <h3 className="ds-text-label-lg">{ex.name}</h3>
                <div className="showcase-surfaces">
                  {surfaces.map((s) => (
                    <div key={s} data-surface={s} data-example={ex.name} className="showcase-panel">
                      <span className="ds-text-overline showcase-tag">{s}</span>
                      {ex.render()}
                    </div>
                  ))}
                </div>
              </div>
            ),
          )}
        </section>
      ))}
    </main>
  );
}

const style = document.createElement("style");
style.textContent = `
  .showcase { padding: 24px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 40px; }
  .showcase-group { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .showcase-group > h2, .showcase-example > h3 { overflow-wrap: anywhere; }
  .showcase-example { display: grid; gap: 8px; }
  .showcase-surfaces { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .showcase-panel { padding: 16px; border-radius: 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .showcase-tag { opacity: 0.7; }
  .showcase-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .showcase-row > * { min-inline-size: 0; }
  .showcase-stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; max-inline-size: 420px; }
`;
document.head.append(style);
createRoot(document.getElementById("root")!).render(<StrictMode>{pageParam ? <Page path={pageParam} /> : <Showcase />}</StrictMode>);
